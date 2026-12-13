'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  limit,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  githubAuthProvider,
  googleAuthProvider,
  handleFirestoreError,
  testConnection,
} from '@/lib/firebase';
import {
  SEED_DISCUSSIONS,
  SEED_PROBLEMS,
  SEED_TRACKS,
  SEED_WORKSHOPS,
} from '@/lib/seed-data';
import type {
  DiscussionComment,
  Difficulty,
  Language,
  Problem,
  ProblemSolution,
  PublicProfile,
  Submission,
  SubmissionStatus,
  Track,
  UserPrivate,
  Workshop,
  WorkshopRsvp,
  WorkshopTopicFeedback,
} from '@/lib/types';
import { getIsoWeekKey, isCurrentWeek } from '@/lib/week';
import { BADGE_CATALOG } from '@/lib/badges';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  publicProfile: PublicProfile | null;
  userPrivate: UserPrivate | null;
  tracks: Track[];
  problems: Problem[];
  workshops: Workshop[];
  leaderboard: PublicProfile[];
  submissions: Submission[];
  firestoreProblemIds: Set<string>;
  firestoreWorkshopIds: Set<string>;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithGithub: () => Promise<void>;
  signOut: () => Promise<void>;
  updateProfileDetails: (data: {
    nickname: string;
    githubHandle: string;
    telegramHandle: string;
    stack: string[];
    tags: string[];
  }) => Promise<void>;
  completeModule: (moduleId: string, xpReward: number) => Promise<void>;
  markThinkPassed: (problemId: string) => Promise<void>;
  awardMember: (payload: {
    uid: string;
    xpDelta: number;
    badgeIds: string[];
  }) => Promise<void>;
  recordSubmission: (payload: {
    problem: Problem;
    language: Language;
    code: string;
    status: SubmissionStatus;
    runtimeMs: number;
    passedCount: number;
    totalCount: number;
    thinkPassed: boolean;
  }) => Promise<{ xpAwarded: number; syncedToCloud: boolean }>;
  subscribeDiscussions: (
    problemId: string,
    onChange: (items: DiscussionComment[]) => void
  ) => () => void;
  postDiscussion: (payload: {
    problemId: string;
    body: string;
    codeSnippet: string;
    language: Language | 'none';
    parentId?: string;
  }) => Promise<void>;
  toggleMentorAnnotation: (
    problemId: string,
    comment: DiscussionComment,
    field: 'isMentorAnswer' | 'isPinned'
  ) => Promise<void>;
  subscribeWorkshopRsvps: (
    workshopId: string,
    onChange: (items: WorkshopRsvp[]) => void
  ) => () => void;
  toggleWorkshopRsvp: (workshopId: string, currentlyRsvped: boolean) => Promise<void>;
  subscribeWorkshopTopicFeedback: (
    workshopId: string,
    onChange: (items: WorkshopTopicFeedback[]) => void
  ) => () => void;
  submitWorkshopTopicFeedback: (
    workshopId: string,
    works: boolean,
    suggestion: string
  ) => Promise<void>;
  saveAdminProblem: (
    problem: Omit<Problem, 'createdAt' | 'updatedAt' | 'createdByUid'>,
    solutionCode?: Record<Language, string>
  ) => Promise<void>;
  saveAdminWorkshop: (workshop: Omit<Workshop, 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteAdminWorkshop: (workshopId: string) => Promise<void>;
  syncStarterCurriculum: () => Promise<void>;
  getProblemSolution: (problemId: string) => Promise<Record<Language, string> | null>;
  unlockAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function todayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayUtcDate(): string {
  const d = new Date(Date.now() - 86400000);
  return d.toISOString().slice(0, 10);
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/[\s_.-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase().slice(0, 2);
  }
  return name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'TC';
}

function sanitizeNickname(raw: string | null | undefined, email: string | null | undefined): string {
  const base = (raw || email?.split('@')[0] || 'member').trim().slice(0, 36);
  return base.length >= 2 ? base : `${base}_dev`;
}

function cleanStringList(values: string[] | undefined, maxItems = 5): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values || []) {
    const clean = value.trim().replace(/\s+/g, ' ').slice(0, 32);
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= maxItems) break;
  }
  return result;
}

/**
 * Map Firebase auth failures to stable UI strings. The English strings double
 * as translation keys, so the sign-in dialog can localize them and never shows
 * a raw provider message.
 */
function describeAuthError(err: unknown, provider: 'Google' | 'GitHub'): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: string }).code ?? '')
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already linked to another sign-in method.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'GitHub OAuth is not yet enabled in Firebase Console -> Authentication -> Sign-in method. Use Google Sign-In now or enable GitHub in your project console.';
    default:
      return provider === 'GitHub' ? 'GitHub sign-in failed.' : 'Google sign-in failed.';
  }
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivate | null>(null);
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  const [cloudTracks, setCloudTracks] = useState<Track[]>([]);
  const [cloudProblems, setCloudProblems] = useState<Problem[]>([]);
  const [cloudWorkshops, setCloudWorkshops] = useState<Workshop[]>([]);
  const [deletedWorkshopIds, setDeletedWorkshopIds] = useState<Set<string>>(new Set());
  const [cloudProfiles, setCloudProfiles] = useState<PublicProfile[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const seededOnceRef = useRef(false);
  const weekMaintenanceRef = useRef<string>('');

  useEffect(() => {
    void testConnection();
  }, []);

  const isAdmin = Boolean(user && adminUnlocked);

  const ensureUserRecords = useCallback(async (u: User) => {
    const pubRef = doc(db, 'publicProfiles', u.uid);
    const privRef = doc(db, 'usersPrivate', u.uid);
    const nickname = sanitizeNickname(u.displayName, u.email);

    try {
      const pubSnap = await getDoc(pubRef);
      if (!pubSnap.exists()) {
        await setDoc(pubRef, {
          uid: u.uid,
          nickname,
          role: 'learner',
          avatarInitials: computeInitials(nickname),
          githubHandle: '',
          telegramHandle: '',
          stack: [],
          tags: [],
          badges: [],
          completedTrackSlugs: [],
          weeklyXpWeek: getIsoWeekKey(),
          xp: 0,
          weeklyXp: 0,
          currentStreak: 0,
          longestStreak: 0,
          solvedEasy: 0,
          solvedMedium: 0,
          solvedHard: 0,
          completedModulesCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `publicProfiles/${u.uid}`);
    }

    try {
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists()) {
        await setDoc(privRef, {
          uid: u.uid,
          email: u.email || `${u.uid}@thinkcode.local`,
          lastSolvedDate: '',
          solvedProblemIds: [],
          completedModuleIds: [],
          thinkPassedProblemIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `usersPrivate/${u.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void ensureUserRecords(nextUser);
      } else {
        setPublicProfile(null);
        setUserPrivate(null);
        setSubmissions([]);
        setAdminUnlocked(false);
      }
    });
    return () => unsub();
  }, [ensureUserRecords]);

  // Public collections (tracks, problems, workshops, leaderboard)
  useEffect(() => {
    const unsubTracks = onSnapshot(
      query(collection(db, 'tracks'), orderBy('order', 'asc')),
      (snap) => {
        setCloudTracks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Track, 'id'>) })));
      },
      (err) => {
        console.warn('Tracks read fallback:', err.message);
      }
    );

    const unsubProblems = onSnapshot(
      collection(db, 'problems'),
      (snap) => {
        setCloudProblems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Problem, 'id'>) })));
      },
      (err) => {
        console.warn('Problems read fallback:', err.message);
      }
    );

    const unsubWorkshops = onSnapshot(
      collection(db, 'workshops'),
      (snap) => {
        const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Workshop, 'id'>) }));
        items.sort((a, b) => Number(b.issueNumber) - Number(a.issueNumber));
        setCloudWorkshops(items);
      },
      (err) => {
        console.warn('Workshops read fallback:', err.message);
      }
    );

    const unsubLeaderboard = onSnapshot(
      query(collection(db, 'publicProfiles'), orderBy('xp', 'desc'), limit(50)),
      (snap) => {
        setCloudProfiles(snap.docs.map((d) => d.data() as PublicProfile));
      },
      (err) => {
        console.warn('Leaderboard read fallback:', err.message);
      }
    );

    const unsubWorkshopTombstones = onSnapshot(
      collection(db, 'workshopTombstones'),
      (snap) => {
        setDeletedWorkshopIds(new Set(snap.docs.map((d) => d.id)));
      },
      (err) => {
        console.warn('Workshop tombstones read fallback:', err.message);
      }
    );

    return () => {
      unsubTracks();
      unsubProblems();
      unsubWorkshops();
      unsubLeaderboard();
      unsubWorkshopTombstones();
    };
  }, []);

  // Authenticated user's live profile, private state, admin check & submissions
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubPub = onSnapshot(
      doc(db, 'publicProfiles', user.uid),
      (snap) => {
        if (snap.exists()) {
          setPublicProfile(snap.data() as PublicProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `publicProfiles/${user.uid}`)
    );

    const unsubPriv = onSnapshot(
      doc(db, 'usersPrivate', user.uid),
      (snap) => {
        if (snap.exists()) {
          setUserPrivate(snap.data() as UserPrivate);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `usersPrivate/${user.uid}`)
    );

    // Verify whether the signed-in user has an active passcode-unlocked admin session
    let cancelled = false;
    void (async () => {
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/admin/session', {
          method: 'GET',
          headers: { Authorization: `Bearer ${idToken}` },
          credentials: 'include',
        });
        if (!res.ok) {
          if (!cancelled) setAdminUnlocked(false);
          return;
        }
        const rawBody = await res.text();
        let data: { isAdmin?: boolean } | null = null;
        try {
          data = rawBody ? (JSON.parse(rawBody) as { isAdmin?: boolean }) : null;
        } catch {
          data = null;
        }
        if (!data) {
          console.warn(
            `Admin session check: /api/admin/session returned a non-JSON response (HTTP ${res.status}). Restart the dev server or redeploy so the API route is served.`
          );
        }
        if (!cancelled) {
          setAdminUnlocked(Boolean(data?.isAdmin));
        }
      } catch {
        if (!cancelled) setAdminUnlocked(false);
      }
    })();

    const unsubSubs = onSnapshot(
      query(
        collection(db, 'usersPrivate', user.uid, 'submissions'),
        orderBy('createdAt', 'desc'),
        limit(30)
      ),
      (snap) => {
        setSubmissions(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Submission, 'id'>) }))
        );
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `usersPrivate/${user.uid}/submissions`)
    );

    return () => {
      cancelled = true;
      unsubPub();
      unsubPriv();
      unsubSubs();
    };
  }, [authReady, user]);

  // Migrate the weekly XP window without touching all-time XP. Existing
  // profiles receive a current week key; stale windows reset to zero.
  useEffect(() => {
    if (!user || !publicProfile) return;
    const currentWeek = getIsoWeekKey();
    if (publicProfile.weeklyXpWeek === currentWeek) return;

    const maintenanceKey = `${user.uid}:${currentWeek}`;
    if (weekMaintenanceRef.current === maintenanceKey) return;
    weekMaintenanceRef.current = maintenanceKey;

    const payload = {
      weeklyXpWeek: currentWeek,
      updatedAt: serverTimestamp(),
      ...(publicProfile.weeklyXpWeek ? { weeklyXp: 0 } : {}),
    };

    void updateDoc(doc(db, 'publicProfiles', user.uid), payload).catch((err) => {
      console.warn('Weekly XP migration skipped:', err instanceof Error ? err.message : err);
    });
  }, [user, publicProfile]);

  const syncStarterCurriculum = useCallback(async () => {
    if (!user || !isAdmin) return;
    try {
      for (const track of SEED_TRACKS) {
        await setDoc(doc(db, 'tracks', track.id), {
          slug: track.slug,
          title: track.title,
          subtitle: track.subtitle,
          order: track.order,
          modules: track.modules,
          updatedAt: serverTimestamp(),
        });
      }
      // Solutions never ship in the member bundle. Fetch the canonical seed
      // solutions from the admin-only route and persist them separately.
      let seedSolutions: Record<string, Record<Language, string>> = {};
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/admin/seed-solutions', {
          headers: { Authorization: `Bearer ${idToken}` },
          credentials: 'include',
        });
        if (res.ok) {
          const payload = (await res.json()) as {
            solutions?: Record<string, Record<Language, string>>;
          };
          seedSolutions = payload.solutions ?? {};
        }
      } catch {
        // A stale passcode session only skips solution seeding; problems still sync.
      }

      for (const prob of SEED_PROBLEMS) {
        const probRef = doc(db, 'problems', prob.id);
        const existing = await getDoc(probRef);
        if (!existing.exists()) {
          await setDoc(probRef, {
            slug: prob.slug,
            title: prob.title,
            difficulty: prob.difficulty,
            trackSlug: prob.trackSlug,
            isDaily: prob.isDaily,
            dailyDate: prob.dailyDate || '',
            xpReward: prob.xpReward,
            description: prob.description,
            constraints: prob.constraints,
            editorial: prob.editorial,
            examples: prob.examples,
            starterCode: prob.starterCode,
            starterCodeVersion: 2,
            thinkPrompt: prob.thinkPrompt,
            testCases: prob.testCases,
            createdByUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (existing.data().starterCodeVersion !== 2) {
          // Legacy documents stored the full working solution as the starter.
          // Replace it once with the member-facing skeleton.
          await updateDoc(probRef, {
            starterCode: prob.starterCode,
            starterCodeVersion: 2,
            updatedAt: serverTimestamp(),
          });
        }

        const solutionCode = seedSolutions[prob.id];
        if (solutionCode) {
          const solutionRef = doc(db, 'problemSolutions', prob.id);
          const solutionSnap = await getDoc(solutionRef);
          if (!solutionSnap.exists()) {
            await setDoc(solutionRef, {
              problemId: prob.id,
              solutionCode,
              updatedByUid: user.uid,
              updatedAt: serverTimestamp(),
            });
          }
        }

        const seedComments = SEED_DISCUSSIONS[prob.id] || [];
        for (const comment of seedComments) {
          const cRef = doc(db, 'problems', prob.id, 'discussions', comment.id);
          const cSnap = await getDoc(cRef);
          if (!cSnap.exists()) {
            await setDoc(cRef, {
              problemId: prob.id,
              authorUid: user.uid,
              authorNickname: comment.authorNickname,
              authorRole: 'admin',
              body: comment.body,
              codeSnippet: comment.codeSnippet,
              language: comment.language,
              parentId: '',
              isMentorAnswer: comment.isMentorAnswer,
              isPinned: comment.isPinned,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
      let deletedWorkshopIds = new Set<string>();
      try {
        const tombstoneSnap = await getDocs(collection(db, 'workshopTombstones'));
        deletedWorkshopIds = new Set(tombstoneSnap.docs.map((d) => d.id));
      } catch (tombstoneErr) {
        // Without marker access, sync still seeds missing workshops.
        console.warn('Workshop tombstone lookup skipped:', tombstoneErr);
      }
      for (const ws of SEED_WORKSHOPS) {
        if (deletedWorkshopIds.has(ws.id)) continue;
        const wsRef = doc(db, 'workshops', ws.id);
        const existing = await getDoc(wsRef);
        if (!existing.exists()) {
          await setDoc(wsRef, {
            issueNumber: ws.issueNumber,
            title: ws.title,
            summary: ws.summary,
            trackSlug: ws.trackSlug,
            startsAtIso: ws.startsAtIso,
            academyTimezone: ws.academyTimezone,
            prerequisites: ws.prerequisites,
            locationUrl: ws.locationUrl,
            isUpcoming: ws.isUpcoming,
            agenda: ws.agenda || [],
            resources: ws.resources,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      // Remove legacy past starter workshops from Firestore if they were previously seeded
      for (const legacyId of ['workshop-05', 'workshop-06', 'workshop-07']) {
        const legacyRef = doc(db, 'workshops', legacyId);
        const legacySnap = await getDoc(legacyRef);
        if (legacySnap.exists()) {
          await deleteDoc(legacyRef);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'curriculum-seed');
    }
  }, [user, isAdmin]);

  // Auto-sync starter curriculum into Firestore once when verified Admin unlocks admin mode
  useEffect(() => {
    if (!authReady || !user || !isAdmin || seededOnceRef.current) return;
    seededOnceRef.current = true;
    void (async () => {
      try {
        const [probSnap, wsSnap, solutionSnap] = await Promise.all([
          getDocs(collection(db, 'problems')),
          getDocs(collection(db, 'workshops')),
          getDocs(collection(db, 'problemSolutions')),
        ]);
        const existingProbIds = new Set(probSnap.docs.map((d) => d.id));
        const existingSolutionIds = new Set(solutionSnap.docs.map((d) => d.id));
        const hasMissingSeed = SEED_PROBLEMS.some((p) => !existingProbIds.has(p.id));
        const hasLegacyStarter = probSnap.docs.some((docSnap) => {
          const seed = SEED_PROBLEMS.find((p) => p.id === docSnap.id);
          return Boolean(seed) && docSnap.data().starterCodeVersion !== 2;
        });
        const hasMissingSolution = SEED_PROBLEMS.some((p) => !existingSolutionIds.has(p.id));
        const hasLegacyPastWorkshop = wsSnap.docs.some((d) =>
          ['workshop-05', 'workshop-06', 'workshop-07'].includes(d.id)
        );
        if (
          probSnap.empty ||
          hasMissingSeed ||
          hasLegacyStarter ||
          hasMissingSolution ||
          hasLegacyPastWorkshop
        ) {
          await syncStarterCurriculum();
        }
      } catch {
        // Ignore silent auto-seed check
      }
    })();
  }, [authReady, user, isAdmin, syncStarterCurriculum]);

  const firestoreProblemIds = useMemo(
    () => new Set(cloudProblems.map((p) => p.id)),
    [cloudProblems]
  );

  const firestoreWorkshopIds = useMemo(
    () => new Set(cloudWorkshops.map((w) => w.id)),
    [cloudWorkshops]
  );

  // Merge Firestore documents with canonical starter curriculum so first-visit experience is always rich
  const tracks = useMemo(() => {
    if (cloudTracks.length === 0) return SEED_TRACKS;
    const map = new Map<string, Track>();
    for (const t of SEED_TRACKS) map.set(t.id, t);
    for (const t of cloudTracks) map.set(t.id, t);
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [cloudTracks]);

  const problems = useMemo(() => {
    if (cloudProblems.length === 0) return SEED_PROBLEMS;
    const seedById = new Map(SEED_PROBLEMS.map((p) => [p.id, p]));
    const map = new Map<string, Problem>();
    for (const p of SEED_PROBLEMS) map.set(p.id, p);
    for (const p of cloudProblems) {
      const seed = seedById.get(p.id);
      // Legacy seeded documents still carry the full solution in `starterCode`.
      // Keep members on the local skeleton until the admin sync migrates the doc.
      if (seed && p.starterCodeVersion !== 2) {
        map.set(p.id, { ...p, starterCode: seed.starterCode, starterCodeVersion: 2 });
      } else {
        map.set(p.id, p);
      }
    }
    return Array.from(map.values());
  }, [cloudProblems]);

  const workshops = useMemo(() => {
    const map = new Map<string, Workshop>();
    for (const w of SEED_WORKSHOPS) {
      if (w.isUpcoming && !deletedWorkshopIds.has(w.id)) map.set(w.id, w);
    }
    // Include archived workshops too; the workshop view separates upcoming
    // sessions from the archive instead of hiding past sessions entirely.
    const visibleCloudWorkshops = cloudWorkshops.filter((w) => !deletedWorkshopIds.has(w.id));
    for (const w of visibleCloudWorkshops) {
      map.set(w.id, w);
    }
    // If an admin has published a newer upcoming session, keep the seeded
    // session in the archive instead of showing two "upcoming" cards.
    const cloudIds = new Set(visibleCloudWorkshops.map((w) => w.id));
    const hasCloudUpcoming = visibleCloudWorkshops.some((w) => w.isUpcoming);
    if (hasCloudUpcoming) {
      for (const [id, w] of map) {
        if (!cloudIds.has(id) && w.isUpcoming) {
          map.set(id, { ...w, isUpcoming: false });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      const aTime = new Date(a.startsAtIso).getTime();
      const bTime = new Date(b.startsAtIso).getTime();
      if (Number.isFinite(aTime) && Number.isFinite(bTime) && aTime !== bTime) {
        return bTime - aTime;
      }
      return Number(b.issueNumber) - Number(a.issueNumber);
    });
  }, [cloudWorkshops, deletedWorkshopIds]);

  const leaderboard = useMemo(() => {
    return cloudProfiles
      .filter((entry) => !entry.uid.startsWith('seed-'))
      .sort((a, b) => b.xp - a.xp);
  }, [cloudProfiles]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      setAuthError(describeAuthError(err, 'Google'));
    }
  };

  const signInWithGithub = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, githubAuthProvider);
    } catch (err) {
      console.error('GitHub sign-in failed:', err);
      setAuthError(describeAuthError(err, 'GitHub'));
    }
  };

  const signOut = async () => {
    // Clear the in-memory flag, but keep the signed admin cookie so the
    // account stays an admin the next time it signs in on this browser.
    setAdminUnlocked(false);
    await firebaseSignOut(auth);
  };

  const unlockAdmin = async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
    if (!user) {
      return { ok: false, error: 'Sign in before entering the admin passcode.' };
    }

    // A token refresh can fail when the browser is offline or the Firebase token
    // endpoint is blocked. That rejects with the browser's raw JSON.parse
    // message, so keep it separate and show something actionable.
    let idToken: string;
    try {
      idToken = await user.getIdToken();
    } catch (err) {
      console.error('Admin unlock: could not refresh the Firebase session token', err);
      return {
        ok: false,
        error:
          'Your sign-in session could not be refreshed. Sign out, sign in again, and retry the passcode.',
      };
    }

    let res: Response;
    try {
      res = await fetch('/api/admin/verify-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'include',
        body: JSON.stringify({ passcode }),
      });
    } catch (err) {
      console.error('Admin unlock: verification request failed', err);
      return {
        ok: false,
        error: 'Could not reach the admin verification service. Check your connection and try again.',
      };
    }

    // Read the body as text before parsing. When the API route is not being
    // served (stale dev server, static hosting, proxy error page) the response
    // is HTML, and calling res.json() directly throws the browser's opaque
    // "JSON.parse: unexpected character..." message instead of the real cause.
    let rawBody = '';
    try {
      rawBody = await res.text();
    } catch {
      rawBody = '';
    }

    let data: { ok?: boolean; error?: string } | null = null;
    try {
      const parsed = rawBody ? JSON.parse(rawBody) : null;
      data = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
      data = null;
    }

    if (!data) {
      console.error(
        `Admin unlock: /api/admin/verify-passcode returned a non-JSON response (HTTP ${res.status}, ${
          res.headers.get('content-type') || 'unknown content type'
        })`,
        rawBody.slice(0, 300)
      );
      return {
        ok: false,
        error:
          'Admin verification is unavailable. Restart the dev server or redeploy, then try again.',
      };
    }

    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Invalid admin passcode.' };
    }

    setAdminUnlocked(true);

    // Best-effort Firestore admin record sync when permitted by security rules
    try {
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        email: user.email || `${user.uid}@thinkcode.local`,
        role: 'admin',
        grantedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        role: 'admin',
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-bootstrap accounts keep session-verified UI elevation
    }

    return { ok: true };
  };

  const updateProfileDetails = async (data: {
    nickname: string;
    githubHandle: string;
    telegramHandle: string;
    stack: string[];
    tags: string[];
  }) => {
    if (!user || !publicProfile) return;
    const cleanNick = data.nickname.trim().slice(0, 40);
    if (cleanNick.length < 2) {
      throw new Error('Nickname must be at least 2 characters.');
    }
    try {
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        nickname: cleanNick,
        avatarInitials: computeInitials(cleanNick),
        githubHandle: data.githubHandle.trim().replace(/^@/, '').slice(0, 40),
        telegramHandle: data.telegramHandle.trim().replace(/^@/, '').slice(0, 40),
        stack: cleanStringList(data.stack, 5),
        tags: cleanStringList(data.tags, 5),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${user.uid}`);
    }
  };

  const completeModule = async (moduleId: string, xpReward: number) => {
    if (!user || !publicProfile || !userPrivate) return;
    if (userPrivate.completedModuleIds.includes(moduleId)) return;

    const cappedXp = Math.min(Math.max(0, Math.round(xpReward)), 200);
    const nextCompletedModuleIds = [...userPrivate.completedModuleIds, moduleId];
    const completedTrackSlugs = tracks
      .filter((track) =>
        track.modules.length > 0 &&
        track.modules.every((module) => nextCompletedModuleIds.includes(module.id))
      )
      .map((track) => track.slug);
    const currentWeek = getIsoWeekKey();
    const nextWeeklyXp = isCurrentWeek(publicProfile.weeklyXpWeek)
      ? publicProfile.weeklyXp + cappedXp
      : cappedXp;

    try {
      await updateDoc(doc(db, 'usersPrivate', user.uid), {
        completedModuleIds: nextCompletedModuleIds,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        xp: publicProfile.xp + cappedXp,
        weeklyXp: nextWeeklyXp,
        weeklyXpWeek: currentWeek,
        completedModulesCount: nextCompletedModuleIds.length,
        completedTrackSlugs,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `usersPrivate/${user.uid}`);
    }
  };

  const markThinkPassed = async (problemId: string) => {
    if (!user || !publicProfile || !userPrivate) return;
    if (userPrivate.thinkPassedProblemIds.includes(problemId)) return;

    const currentWeek = getIsoWeekKey();
    const nextWeeklyXp = isCurrentWeek(publicProfile.weeklyXpWeek)
      ? publicProfile.weeklyXp + 15
      : 15;

    try {
      await updateDoc(doc(db, 'usersPrivate', user.uid), {
        thinkPassedProblemIds: [...userPrivate.thinkPassedProblemIds, problemId],
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'publicProfiles', user.uid), {
        xp: publicProfile.xp + 15,
        weeklyXp: nextWeeklyXp,
        weeklyXpWeek: currentWeek,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `usersPrivate/${user.uid}`);
    }
  };

  const recordSubmission = async ({
    problem,
    language,
    code,
    status,
    runtimeMs,
    passedCount,
    totalCount,
    thinkPassed,
  }: {
    problem: Problem;
    language: Language;
    code: string;
    status: SubmissionStatus;
    runtimeMs: number;
    passedCount: number;
    totalCount: number;
    thinkPassed: boolean;
  }): Promise<{ xpAwarded: number; syncedToCloud: boolean }> => {
    if (!user || !publicProfile || !userPrivate) {
      return { xpAwarded: 0, syncedToCloud: false };
    }

    // If Firestore doesn't yet have this problem doc (e.g. before admin first sync), skip cloud submission doc cleanly
    if (!firestoreProblemIds.has(problem.id)) {
      return { xpAwarded: 0, syncedToCloud: false };
    }

    const alreadySolved = userPrivate.solvedProblemIds.includes(problem.id);
    const isAccepted = status === 'Accepted';
    const xpAwarded = isAccepted && !alreadySolved ? Math.min(problem.xpReward, 500) : 0;

    const subId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      await setDoc(doc(db, 'usersPrivate', user.uid, 'submissions', subId), {
        userUid: user.uid,
        problemId: problem.id,
        problemTitle: problem.title.slice(0, 120),
        language,
        code: code.slice(0, 25000),
        status,
        runtimeMs: Math.min(Math.max(0, Math.round(runtimeMs)), 60000),
        passedCount: Math.max(0, passedCount),
        totalCount: Math.max(1, totalCount),
        thinkPassed,
        xpAwarded,
        createdAt: serverTimestamp(),
      });

      if (isAccepted) {
        const today = todayUtcDate();
        const yesterday = yesterdayUtcDate();
        let nextStreak = publicProfile.currentStreak;
        if (userPrivate.lastSolvedDate !== today) {
          nextStreak =
            userPrivate.lastSolvedDate === yesterday ? publicProfile.currentStreak + 1 : 1;
        }
        const nextLongest = Math.max(publicProfile.longestStreak, nextStreak);

        const nextSolvedIds = alreadySolved
          ? userPrivate.solvedProblemIds
          : [...userPrivate.solvedProblemIds, problem.id];

        await updateDoc(doc(db, 'usersPrivate', user.uid), {
          lastSolvedDate: today,
          solvedProblemIds: nextSolvedIds,
          updatedAt: serverTimestamp(),
        });

        const diffField: Record<Difficulty, 'solvedEasy' | 'solvedMedium' | 'solvedHard'> = {
          easy: 'solvedEasy',
          medium: 'solvedMedium',
          hard: 'solvedHard',
        };
        const targetDiffField = diffField[problem.difficulty];
        const currentWeek = getIsoWeekKey();
        const nextWeeklyXp = isCurrentWeek(publicProfile.weeklyXpWeek)
          ? publicProfile.weeklyXp + xpAwarded
          : xpAwarded;

        await updateDoc(doc(db, 'publicProfiles', user.uid), {
          xp: publicProfile.xp + xpAwarded,
          weeklyXp: nextWeeklyXp,
          weeklyXpWeek: currentWeek,
          currentStreak: nextStreak,
          longestStreak: nextLongest,
          [targetDiffField]: alreadySolved
            ? publicProfile[targetDiffField]
            : publicProfile[targetDiffField] + 1,
          updatedAt: serverTimestamp(),
        });
      }
      return { xpAwarded, syncedToCloud: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `usersPrivate/${user.uid}/submissions`);
    }
  };

  const awardMember = async ({
    uid,
    xpDelta,
    badgeIds,
  }: {
    uid: string;
    xpDelta: number;
    badgeIds: string[];
  }) => {
    if (!user || !isAdmin) {
      throw new Error('Admin permissions required.');
    }
    if (!uid) {
      throw new Error('Select a member first.');
    }
    const memberRef = doc(db, 'publicProfiles', uid);
    const memberSnap = await getDoc(memberRef);
    if (!memberSnap.exists()) {
      throw new Error('Member profile not found.');
    }
    const member = memberSnap.data() as PublicProfile;
    const delta = Math.min(500, Math.max(0, Math.round(xpDelta)));
    const allowedBadgeIds = new Set(BADGE_CATALOG.map((badge) => badge.id));
    const nextBadges = Array.from(
      new Set((badgeIds || []).filter((id) => allowedBadgeIds.has(id)))
    ).slice(0, 10);
    const currentWeek = getIsoWeekKey();
    const nextWeeklyXp = isCurrentWeek(member.weeklyXpWeek)
      ? member.weeklyXp + delta
      : delta;

    try {
      await updateDoc(memberRef, {
        xp: Math.min(1000000, member.xp + delta),
        weeklyXp: nextWeeklyXp,
        weeklyXpWeek: currentWeek,
        badges: nextBadges,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${uid}`);
    }
  };

  const subscribeDiscussions = useCallback(
    (problemId: string, onChange: (items: DiscussionComment[]) => void) => {
      const q = query(
        collection(db, 'problems', problemId, 'discussions'),
        orderBy('createdAt', 'desc')
      );
      return onSnapshot(
        q,
        (snap) => {
          const live = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DiscussionComment, 'id'>),
          }));
          if (live.length > 0) {
            live.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
            onChange(live);
          } else {
            onChange(SEED_DISCUSSIONS[problemId] || []);
          }
        },
        () => {
          onChange(SEED_DISCUSSIONS[problemId] || []);
        }
      );
    },
    []
  );

  const postDiscussion = async ({
    problemId,
    body,
    codeSnippet,
    language,
    parentId = '',
  }: {
    problemId: string;
    body: string;
    codeSnippet: string;
    language: Language | 'none';
    parentId?: string;
  }) => {
    if (!user || !publicProfile) {
      throw new Error('Sign in to post in the mentor discussion.');
    }
    if (!firestoreProblemIds.has(problemId)) {
      throw new Error(
        'This starter problem has not been synced to Firestore yet. Ask an admin to run Sync Starter Curriculum in Compose.'
      );
    }
    const commentId = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const authorRole = isAdmin ? (publicProfile.role === 'admin' ? 'admin' : 'mentor') : 'learner';
    try {
      await setDoc(doc(db, 'problems', problemId, 'discussions', commentId), {
        problemId,
        authorUid: user.uid,
        authorNickname: publicProfile.nickname,
        authorRole,
        body: body.trim().slice(0, 4000),
        codeSnippet: codeSnippet.trim().slice(0, 4000),
        language,
        parentId,
        isMentorAnswer: isAdmin,
        isPinned: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `problems/${problemId}/discussions/${commentId}`);
    }
  };

  const toggleMentorAnnotation = async (
    problemId: string,
    comment: DiscussionComment,
    field: 'isMentorAnswer' | 'isPinned'
  ) => {
    if (!user || !isAdmin) return;
    try {
      await updateDoc(doc(db, 'problems', problemId, 'discussions', comment.id), {
        [field]: !comment[field],
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `problems/${problemId}/discussions/${comment.id}`);
    }
  };

  const subscribeWorkshopRsvps = useCallback(
    (workshopId: string, onChange: (items: WorkshopRsvp[]) => void) => {
      return onSnapshot(
        collection(db, 'workshops', workshopId, 'rsvps'),
        (snap) => {
          onChange(snap.docs.map((d) => d.data() as WorkshopRsvp));
        },
        () => {
          onChange([]);
        }
      );
    },
    []
  );

  const toggleWorkshopRsvp = async (workshopId: string, currentlyRsvped: boolean) => {
    if (!user || !publicProfile) {
      throw new Error('Sign in to RSVP for live workshops.');
    }
    if (!firestoreWorkshopIds.has(workshopId)) {
      throw new Error(
        'This starter workshop has not been synced to Firestore yet. Ask an admin to run Sync Starter Curriculum in Compose.'
      );
    }
    const rsvpRef = doc(db, 'workshops', workshopId, 'rsvps', user.uid);
    try {
      if (currentlyRsvped) {
        await deleteDoc(rsvpRef);
      } else {
        await setDoc(rsvpRef, {
          uid: user.uid,
          nickname: publicProfile.nickname,
          rsvpedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workshops/${workshopId}/rsvps/${user.uid}`);
    }
  };

  const subscribeWorkshopTopicFeedback = useCallback(
    (workshopId: string, onChange: (items: WorkshopTopicFeedback[]) => void) => {
      return onSnapshot(
        collection(db, 'workshops', workshopId, 'topicFeedback'),
        (snap) => {
          const items = snap.docs.map((d) => d.data() as WorkshopTopicFeedback);
          items.sort((a, b) => Number(Boolean(b.works)) - Number(Boolean(a.works)));
          onChange(items);
        },
        () => {
          onChange([]);
        }
      );
    },
    []
  );

  const submitWorkshopTopicFeedback = async (
    workshopId: string,
    works: boolean,
    suggestion: string
  ) => {
    if (!user || !publicProfile) {
      throw new Error('Sign in to share topic feedback.');
    }
    if (!firestoreWorkshopIds.has(workshopId)) {
      throw new Error(
        'This starter workshop has not been synced to Firestore yet. Ask an admin to run Sync Starter Curriculum in Compose.'
      );
    }
    const cleanSuggestion = suggestion.trim().slice(0, 400);
    if (!works && cleanSuggestion.length < 2) {
      throw new Error(
        'Suggested topic is required when the current topic does not work for you.'
      );
    }
    try {
      await setDoc(doc(db, 'workshops', workshopId, 'topicFeedback', user.uid), {
        uid: user.uid,
        nickname: publicProfile.nickname,
        works,
        suggestion: works ? '' : cleanSuggestion,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `workshops/${workshopId}/topicFeedback/${user.uid}`
      );
    }
  };

  const saveAdminProblem = async (
    problem: Omit<Problem, 'createdAt' | 'updatedAt' | 'createdByUid'>,
    solutionCode?: Record<Language, string>
  ) => {
    if (!user || !isAdmin) {
      throw new Error('Admin permissions required.');
    }
    const probRef = doc(db, 'problems', problem.id);
    const payload = {
      slug: problem.slug,
      title: problem.title,
      difficulty: problem.difficulty,
      trackSlug: problem.trackSlug,
      isDaily: problem.isDaily,
      dailyDate: problem.dailyDate || '',
      xpReward: problem.xpReward,
      description: problem.description,
      constraints: problem.constraints,
      editorial: problem.editorial,
      examples: problem.examples,
      starterCode: problem.starterCode,
      starterCodeVersion: 2,
      thinkPrompt: problem.thinkPrompt,
      testCases: problem.testCases,
    };
    try {
      const snap = await getDoc(probRef);
      if (snap.exists()) {
        await updateDoc(probRef, { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(probRef, {
          ...payload,
          createdByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const hasSolution = Boolean(
        solutionCode &&
          (['python', 'javascript', 'cpp'] as Language[]).some(
            (lang) => solutionCode[lang]?.trim().length
          )
      );
      if (hasSolution && solutionCode) {
        await setDoc(doc(db, 'problemSolutions', problem.id), {
          problemId: problem.id,
          solutionCode,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `problems/${problem.id}`);
    }
  };

  const getProblemSolution = useCallback(
    async (problemId: string): Promise<Record<Language, string> | null> => {
      if (!isAdmin) return null;
      try {
        const snap = await getDoc(doc(db, 'problemSolutions', problemId));
        if (!snap.exists()) return null;
        const data = snap.data() as ProblemSolution;
        return data.solutionCode ?? null;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `problemSolutions/${problemId}`);
        return null;
      }
    },
    [isAdmin]
  );

  const saveAdminWorkshop = async (
    workshop: Omit<Workshop, 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) {
      throw new Error('Admin permissions required.');
    }
    const wsRef = doc(db, 'workshops', workshop.id);
    const payload = {
      issueNumber: workshop.issueNumber,
      title: workshop.title,
      summary: workshop.summary,
      trackSlug: workshop.trackSlug,
      startsAtIso: workshop.startsAtIso,
      academyTimezone: workshop.academyTimezone,
      prerequisites: workshop.prerequisites,
      locationUrl: workshop.locationUrl,
      isUpcoming: workshop.isUpcoming,
      agenda: workshop.agenda || [],
      resources: workshop.resources,
    };
    try {
      // Re-creating a workshop that was previously deleted clears its marker.
      // Cleanup is best effort so saving still works before the marker rules
      // are deployed or if the marker was removed elsewhere.
      try {
        await deleteDoc(doc(db, 'workshopTombstones', workshop.id));
      } catch (cleanupErr) {
        console.warn('Workshop tombstone cleanup skipped:', cleanupErr);
      }
      const snap = await getDoc(wsRef);
      if (snap.exists()) {
        await updateDoc(wsRef, { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(wsRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Keep a single featured upcoming session.
      if (workshop.isUpcoming) {
        const upcomingSnap = await getDocs(
          query(collection(db, 'workshops'), where('isUpcoming', '==', true))
        );
        await Promise.all(
          upcomingSnap.docs
            .filter((docSnap) => docSnap.id !== workshop.id)
            .map((docSnap) =>
              updateDoc(docSnap.ref, { isUpcoming: false, updatedAt: serverTimestamp() })
            )
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workshops/${workshop.id}`);
    }
  };

  const deleteAdminWorkshop = async (workshopId: string) => {
    if (!user || !isAdmin) {
      throw new Error('Admin permissions required.');
    }
    const isSeededWorkshop = SEED_WORKSHOPS.some((w) => w.id === workshopId);

    // Firestore does not cascade deletes, so clear attendee data explicitly.
    for (const subcollection of ['rsvps', 'topicFeedback'] as const) {
      let snap;
      try {
        snap = await getDocs(collection(db, 'workshops', workshopId, subcollection));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `workshops/${workshopId}/${subcollection}`);
      }
      await Promise.all(
        snap.docs.map(async (docSnap) => {
          try {
            await deleteDoc(docSnap.ref);
          } catch (err) {
            handleFirestoreError(
              err,
              OperationType.DELETE,
              `workshops/${workshopId}/${subcollection}/${docSnap.id}`
            );
          }
        })
      );
    }

    try {
      await deleteDoc(doc(db, 'workshops', workshopId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workshops/${workshopId}`);
    }

    const tombstoneRef = doc(db, 'workshopTombstones', workshopId);
    let tombstoneSnap;
    try {
      tombstoneSnap = await getDoc(tombstoneRef);
    } catch (err) {
      if (!isSeededWorkshop) {
        console.warn('Workshop tombstone lookup skipped:', err);
        return;
      }
      handleFirestoreError(err, OperationType.GET, `workshopTombstones/${workshopId}`);
    }
    if (!tombstoneSnap.exists()) {
      try {
        await setDoc(tombstoneRef, { deletedAt: serverTimestamp() });
      } catch (err) {
        if (!isSeededWorkshop) {
          console.warn('Workshop tombstone write skipped:', err);
          return;
        }
        handleFirestoreError(err, OperationType.CREATE, `workshopTombstones/${workshopId}`);
      }
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        publicProfile,
        userPrivate,
        tracks,
        problems,
        workshops,
        leaderboard,
        submissions,
        firestoreProblemIds,
        firestoreWorkshopIds,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signInWithGithub,
        signOut,
        updateProfileDetails,
        completeModule,
        markThinkPassed,
        awardMember,
        recordSubmission,
        subscribeDiscussions,
        postDiscussion,
        toggleMentorAnnotation,
        subscribeWorkshopRsvps,
        toggleWorkshopRsvp,
        subscribeWorkshopTopicFeedback,
        submitWorkshopTopicFeedback,
        saveAdminProblem,
        saveAdminWorkshop,
        deleteAdminWorkshop,
        syncStarterCurriculum,
        getProblemSolution,
        unlockAdmin,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
