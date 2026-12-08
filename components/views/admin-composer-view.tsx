'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Database, Pencil, Plus, Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useFirebase } from '../providers/firebase-provider';
import { useI18n } from '@/lib/i18n';
import { BADGE_CATALOG } from '@/lib/badges';
import type { Difficulty, Language, TestCase, Workshop } from '@/lib/types';

function formatWorkshopDate(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function AdminComposerView() {
  const {
    isAdmin,
    tracks,
    workshops,
    leaderboard,
    saveAdminProblem,
    saveAdminWorkshop,
    deleteAdminWorkshop,
    awardMember,
    syncStarterCurriculum,
  } = useFirebase();
  const { t, language, locale } = useI18n();

  const [tab, setTab] = useState<'problem' | 'workshop' | 'award'>('problem');
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Problem Composer State
  const [probTitle, setProbTitle] = useState('');
  const [probSlug, setProbSlug] = useState('');
  const [probDifficulty, setProbDifficulty] = useState<Difficulty>('easy');
  const [probTrack, setProbTrack] = useState(tracks[0]?.slug || 'algorithmic-thinking');
  const [probXp, setProbXp] = useState(60);
  const [probIsDaily, setProbIsDaily] = useState(false);
  const [probDescription, setProbDescription] = useState('');
  const [probConstraints, setProbConstraints] = useState('1 <= n <= 10^5');
  const [probEditorial, setProbEditorial] = useState('');
  const [probPyStarter, setProbPyStarter] = useState(
    'import sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    print(data)\n\nif __name__ == "__main__":\n    solve()\n'
  );
  const [probJsStarter, setProbJsStarter] = useState(
    "const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim();\nconsole.log(data);\n"
  );
  const [probCppStarter, setProbCppStarter] = useState(
    '#include <iostream>\nusing namespace std;\nint main() {\n    return 0;\n}\n'
  );
  const [probPySolution, setProbPySolution] = useState('');
  const [probJsSolution, setProbJsSolution] = useState('');
  const [probCppSolution, setProbCppSolution] = useState('');

  // Think-Before-You-Run State
  const [thinkQuestion, setThinkQuestion] = useState('');
  const [thinkSnippet, setThinkSnippet] = useState('');
  const [thinkLang, setThinkLang] = useState<Language>('python');
  const [thinkOptions, setThinkOptions] = useState(['Option A', 'Option B', 'Option C', 'Option D']);
  const [thinkCorrectIndex, setThinkCorrectIndex] = useState(0);
  const [thinkExplanation, setThinkExplanation] = useState('');

  // Dynamic Test Cases
  const [testCases, setTestCases] = useState<TestCase[]>([
    { id: 'tc-1', input: '', expectedOutput: '', isHidden: false },
    { id: 'tc-2', input: '', expectedOutput: '', isHidden: true },
  ]);

  // Workshop Composer State
  const [wsIssue, setWsIssue] = useState('09');
  const [wsTitle, setWsTitle] = useState('');
  const [wsSummary, setWsSummary] = useState('');
  const [wsTrack, setWsTrack] = useState(tracks[0]?.slug || 'algorithmic-thinking');
  const [wsStartsAt, setWsStartsAt] = useState('2026-12-06T16:00:00.000Z');
  const [wsTimezone, setWsTimezone] = useState('21:00 UTC+5');
  const [wsPrereq, setWsPrereq] = useState('');
  const [wsLocation, setWsLocation] = useState('');
  const [wsUpcoming, setWsUpcoming] = useState(true);
  const [wsSlides, setWsSlides] = useState('');
  const [wsRepo, setWsRepo] = useState('');
  const [wsNotebook, setWsNotebook] = useState('');
  const [wsProblemSet, setWsProblemSet] = useState('');
  const [wsReplay, setWsReplay] = useState('');
  const [wsAgenda, setWsAgenda] = useState('');
  const [editingWorkshopId, setEditingWorkshopId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deletingWorkshopId, setDeletingWorkshopId] = useState<string | null>(null);

  // Member Awards State
  const [awardUid, setAwardUid] = useState('');
  const [awardXp, setAwardXp] = useState(50);
  const [awardBadgeIds, setAwardBadgeIds] = useState<string[]>([]);
  const [awardBusy, setAwardBusy] = useState(false);

  const [saving, setSaving] = useState(false);

  if (!isAdmin) {
    return (
      <div className="p-6 lg:p-8">
        <div className="max-w-lg rounded-xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-6 space-y-2">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">{t('Admin Composer')}</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {t('Mentor or Admin permissions are required to publish problems or workshops.')}
          </p>
        </div>
      </div>
    );
  }

  const handleSyncStarter = async () => {
    setSyncing(true);
    setNotice(null);
    try {
      await syncStarterCurriculum();
      setNotice({
        ok: true,
        text: t('Starter syllabus tracks, challenges, and workshops synced to Firestore.'),
      });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? t(err.message) : t('Sync failed.') });
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = (probSlug || probTitle)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64);

    if (!cleanSlug || cleanSlug.length < 2) {
      setNotice({ ok: false, text: t('Provide a valid problem title or slug.') });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      await saveAdminProblem({
        id: cleanSlug,
        slug: cleanSlug,
        title: probTitle.trim(),
        difficulty: probDifficulty,
        trackSlug: probTrack,
        isDaily: probIsDaily,
        dailyDate: probIsDaily ? new Date().toISOString().slice(0, 10) : '',
        xpReward: Number(probXp) || 50,
        description: probDescription.trim(),
        constraints: probConstraints.trim(),
        editorial: probEditorial.trim() || 'Official editorial coming after workshop review.',
        examples: testCases
          .filter((tc) => !tc.isHidden)
          .slice(0, 2)
          .map((tc) => ({ input: tc.input, output: tc.expectedOutput })),
        starterCode: {
          python: probPyStarter,
          javascript: probJsStarter,
          cpp: probCppStarter,
        },
        thinkPrompt: {
          question: thinkQuestion.trim() || 'Trace the time complexity before coding.',
          codeSnippet: thinkSnippet.trim() || '# Trace carefully',
          language: thinkLang,
          options: thinkOptions,
          correctIndex: thinkCorrectIndex,
          explanation: thinkExplanation.trim() || 'Verify invariants before implementing.',
        },
        testCases: testCases.map((tc, idx) => ({ ...tc, id: `tc-${idx + 1}` })),
      }, {
        python: probPySolution.trim(),
        javascript: probJsSolution.trim(),
        cpp: probCppSolution.trim(),
      });
      setNotice({
        ok: true,
        text: t('Published challenge "{title}" ({slug}).', {
          title: probTitle,
          slug: cleanSlug,
        }),
      });
      setProbTitle('');
      setProbSlug('');
      setProbDescription('');
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? t(err.message) : t('Unable to save problem.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const resetWorkshopForm = () => {
    setWsIssue('09');
    setWsTitle('');
    setWsSummary('');
    setWsTrack(tracks[0]?.slug || 'algorithmic-thinking');
    setWsStartsAt('2026-12-06T16:00:00.000Z');
    setWsTimezone('21:00 UTC+5');
    setWsPrereq('');
    setWsLocation('');
    setWsUpcoming(true);
    setWsSlides('');
    setWsRepo('');
    setWsNotebook('');
    setWsProblemSet('');
    setWsReplay('');
    setWsAgenda('');
    setEditingWorkshopId(null);
    setPendingDeleteId(null);
  };

  const loadWorkshopForEdit = (ws: Workshop) => {
    setEditingWorkshopId(ws.id);
    setPendingDeleteId(null);
    setWsIssue(ws.issueNumber);
    setWsTitle(ws.title);
    setWsSummary(ws.summary);
    setWsTrack(ws.trackSlug);
    setWsStartsAt(ws.startsAtIso);
    setWsTimezone(ws.academyTimezone);
    setWsPrereq(ws.prerequisites);
    setWsLocation(ws.locationUrl);
    setWsUpcoming(ws.isUpcoming);
    setWsSlides(ws.resources.slidesUrl || '');
    setWsRepo(ws.resources.repoUrl || '');
    setWsNotebook(ws.resources.notebookUrl || '');
    setWsProblemSet(ws.resources.problemSetUrl || '');
    setWsReplay(ws.resources.replayUrl || '');
    setWsAgenda((ws.agenda || []).join('\n'));
    setNotice(null);
  };

  const handleDeleteWorkshop = async (ws: Workshop) => {
    if (pendingDeleteId !== ws.id) {
      setPendingDeleteId(ws.id);
      return;
    }
    setPendingDeleteId(null);
    setDeletingWorkshopId(ws.id);
    setNotice(null);
    try {
      await deleteAdminWorkshop(ws.id);
      if (editingWorkshopId === ws.id) resetWorkshopForm();
      setNotice({
        ok: true,
        text: t('Deleted workshop {issue}: "{title}".', {
          issue: ws.issueNumber,
          title: ws.title,
        }),
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? t(err.message) : t('Unable to delete workshop.'),
      });
    } finally {
      setDeletingWorkshopId(null);
    }
  };

  const handleCreateWorkshop = async (e: React.FormEvent) => {
    e.preventDefault();
    const issueNumber = wsIssue.trim();
    const id =
      editingWorkshopId ||
      `workshop-${issueNumber.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    if (!editingWorkshopId && workshops.some((ws) => ws.id === id)) {
      setNotice({
        ok: false,
        text: t(
          'Workshop issue {issue} already exists. Load it from Manage workshops to edit it.',
          { issue: issueNumber }
        ),
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      await saveAdminWorkshop({
        id,
        issueNumber,
        title: wsTitle.trim(),
        summary: wsSummary.trim(),
        trackSlug: wsTrack,
        startsAtIso: wsStartsAt.trim(),
        academyTimezone: wsTimezone.trim(),
        prerequisites: wsPrereq.trim(),
        locationUrl: wsLocation.trim(),
        isUpcoming: wsUpcoming,
        resources: {
          ...(wsSlides.trim() ? { slidesUrl: wsSlides.trim() } : {}),
          ...(wsRepo.trim() ? { repoUrl: wsRepo.trim() } : {}),
          ...(wsNotebook.trim() ? { notebookUrl: wsNotebook.trim() } : {}),
          ...(wsProblemSet.trim() ? { problemSetUrl: wsProblemSet.trim() } : {}),
          ...(wsReplay.trim() ? { replayUrl: wsReplay.trim() } : {}),
        },
        agenda: wsAgenda
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean),
      });
      setNotice({
        ok: true,
        text: editingWorkshopId
          ? t('Updated workshop {issue}: "{title}".', {
              issue: issueNumber,
              title: wsTitle,
            })
          : t('Published Workshop {issue}: "{title}".', {
              issue: issueNumber,
              title: wsTitle,
            }),
      });
      resetWorkshopForm();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? t(err.message) : t('Unable to publish workshop.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAwardMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!awardUid) {
      setNotice({ ok: false, text: t('Select a member first.') });
      return;
    }
    setAwardBusy(true);
    setNotice(null);
    try {
      const member = leaderboard.find((entry) => entry.uid === awardUid);
      await awardMember({ uid: awardUid, xpDelta: awardXp, badgeIds: awardBadgeIds });
      setNotice({
        ok: true,
        text: t('Awarded {xp} XP and updated badges for {name}.', {
          xp: awardXp,
          name: member?.nickname || awardUid,
        }),
      });
      setAwardBadgeIds([]);
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? t(err.message) : t('Unable to award member.'),
      });
    } finally {
      setAwardBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="p-4 sm:p-6 lg:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t('Admin Composer')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {t('Publish challenges and live workshops.')}
          </p>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={() => void handleSyncStarter()}
          className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-raised)] text-[var(--text-primary)] hover:border-[var(--text-tertiary)] whitespace-nowrap shrink-0"
        >
          <Database className="w-4 h-4 text-[var(--brand-primary)]" />
          <span>{syncing ? t('Syncing...') : t('Sync Starter Curriculum')}</span>
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-raised)] w-fit max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab('problem')}
          className={`min-h-[34px] px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            tab === 'problem'
              ? 'bg-[var(--brand-primary)] text-[var(--brand-ink)] font-semibold'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {t('Problem Composer')}
        </button>
        <button
          type="button"
          onClick={() => setTab('workshop')}
          className={`min-h-[34px] px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            tab === 'workshop'
              ? 'bg-[var(--brand-primary)] text-[var(--brand-ink)] font-semibold'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {t('Workshop Publisher')}
        </button>
        <button
          type="button"
          onClick={() => setTab('award')}
          className={`min-h-[34px] px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            tab === 'award'
              ? 'bg-[var(--brand-primary)] text-[var(--brand-ink)] font-semibold'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {t('Member Awards')}
        </button>
      </div>

      {notice && (
        <div
          role={notice.ok ? 'status' : 'alert'}
          className={`flex items-center gap-2 rounded-lg border bg-[var(--surface-raised)] px-4 py-3 text-sm ${
            notice.ok
              ? 'border-[var(--brand-primary)]/40 text-[var(--brand-primary)]'
              : 'border-[var(--status-error)]/40 text-[var(--status-error)]'
          }`}
        >
          {notice.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {tab === 'problem' ? (
        <form
          onSubmit={(e) => void handleCreateProblem(e)}
          className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-6 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="p-title" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Challenge title')}
              </label>
              <input
                id="p-title"
                required
                minLength={2}
                value={probTitle}
                onChange={(e) => setProbTitle(e.target.value)}
                placeholder="Prefix Sum Range Queries"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="p-slug" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('URL slug (auto-generated if blank)')}
              </label>
              <input
                id="p-slug"
                value={probSlug}
                onChange={(e) => setProbSlug(e.target.value)}
                placeholder="prefix-sum-range"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm font-mono text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="p-diff" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Difficulty')}
              </label>
              <select
                id="p-diff"
                value={probDifficulty}
                onChange={(e) => setProbDifficulty(e.target.value as Difficulty)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              >
                <option value="easy">{t('Easy')}</option>
                <option value="medium">{t('Medium')}</option>
                <option value="hard">{t('Hard')}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="p-track" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Syllabus Track')}
              </label>
              <select
                id="p-track"
                value={probTrack}
                onChange={(e) => setProbTrack(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              >
                {tracks.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="p-xp" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('XP Reward (10 - 500)')}
              </label>
              <input
                id="p-xp"
                type="number"
                min={10}
                max={500}
                value={probXp}
                onChange={(e) => setProbXp(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm font-mono text-[var(--text-primary)]"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={probIsDaily}
                  onChange={(e) => setProbIsDaily(e.target.checked)}
                  className="w-4 h-4 accent-[var(--brand-primary)]"
                />
                <span>{t('Feature as Daily Challenge')}</span>
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="p-desc" className="block text-xs font-medium text-[var(--text-secondary)]">
              {t('Problem statement (Markdown supported)')}
            </label>
            <textarea
              id="p-desc"
              required
              minLength={10}
              rows={4}
              value={probDescription}
              onChange={(e) => setProbDescription(e.target.value)}
              placeholder={t('Describe the problem, stdin format, and expected stdout format...')}
              className="w-full p-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="p-constraints" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Constraints')}
              </label>
              <textarea
                id="p-constraints"
                rows={2}
                value={probConstraints}
                onChange={(e) => setProbConstraints(e.target.value)}
                className="w-full p-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="p-editorial" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Official Mentor Editorial')}
              </label>
              <textarea
                id="p-editorial"
                rows={2}
                value={probEditorial}
                onChange={(e) => setProbEditorial(e.target.value)}
                placeholder={t('Explain the key invariant and time/space complexity...')}
                className="w-full p-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          {/* Think-Before-You-Run Builder */}
          <div className="pt-4 border-t border-[var(--surface-border)] space-y-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('Think Before You Run Check')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={thinkQuestion}
                onChange={(e) => setThinkQuestion(e.target.value)}
                placeholder={t('Prediction question (e.g., What does this print?)')}
                className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              />
              <select
                value={thinkLang}
                onChange={(e) => setThinkLang(e.target.value as Language)}
                className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              >
                <option value="python">{t('Python snippet')}</option>
                <option value="javascript">{t('JavaScript snippet')}</option>
                <option value="cpp">{t('C++ snippet')}</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={thinkSnippet}
              onChange={(e) => setThinkSnippet(e.target.value)}
              placeholder={t('Short trace snippet...')}
              className="w-full p-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {thinkOptions.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctThinkOpt"
                    checked={thinkCorrectIndex === idx}
                    onChange={() => setThinkCorrectIndex(idx)}
                    aria-label={t('Mark option {index} as correct', { index: idx + 1 })}
                  />
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const next = [...thinkOptions];
                      next[idx] = e.target.value;
                      setThinkOptions(next);
                    }}
                    className="flex-1 min-h-[36px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
                  />
                </div>
              ))}
            </div>
            <input
              type="text"
              value={thinkExplanation}
              onChange={(e) => setThinkExplanation(e.target.value)}
              placeholder={t('Explanation shown when verified...')}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
          </div>

          {/* Dynamic Test Cases */}
          <div className="pt-4 border-t border-[var(--surface-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('Test Cases (Sample & Hidden)')}
              </h2>
              <button
                type="button"
                onClick={() =>
                  setTestCases((prev) => [
                    ...prev,
                    { id: `tc-${prev.length + 1}`, input: '', expectedOutput: '', isHidden: true },
                  ])
                }
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-overlay)] text-[var(--text-primary)]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t('Add test case')}</span>
              </button>
            </div>

            <div className="space-y-3">
              {testCases.map((tc, idx) => (
                <div
                  key={tc.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] items-center"
                >
                  <textarea
                    rows={2}
                    placeholder={t('Stdin input')}
                    value={tc.input}
                    onChange={(e) => {
                      const next = [...testCases];
                      next[idx] = { ...tc, input: e.target.value };
                      setTestCases(next);
                    }}
                    className="md:col-span-5 p-2 rounded border border-[var(--surface-border)] bg-[var(--surface-raised)] text-xs font-mono text-[var(--text-primary)]"
                  />
                  <textarea
                    rows={2}
                    placeholder={t('Expected stdout')}
                    value={tc.expectedOutput}
                    onChange={(e) => {
                      const next = [...testCases];
                      next[idx] = { ...tc, expectedOutput: e.target.value };
                      setTestCases(next);
                    }}
                    className="md:col-span-4 p-2 rounded border border-[var(--surface-border)] bg-[var(--surface-raised)] text-xs font-mono text-[var(--text-primary)]"
                  />
                  <label className="md:col-span-2 inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={tc.isHidden}
                      onChange={(e) => {
                        const next = [...testCases];
                        next[idx] = { ...tc, isHidden: e.target.checked };
                        setTestCases(next);
                      }}
                    />
                    <span>{t('Hidden')}</span>
                  </label>
                  <button
                    type="button"
                    disabled={testCases.length <= 1}
                    onClick={() => setTestCases((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={t('Remove test case')}
                    className="md:col-span-1 min-h-[32px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--status-error)] disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--surface-border)] space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('Member starter templates')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {t('Members see these skeletons only. Keep the algorithm out of the starter code.')}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-mono text-[var(--text-tertiary)]">{t('Python starter')}</label>
                <textarea
                  rows={4}
                  value={probPyStarter}
                  onChange={(e) => setProbPyStarter(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono text-[var(--text-tertiary)]">{t('JavaScript starter')}</label>
                <textarea
                  rows={4}
                  value={probJsStarter}
                  onChange={(e) => setProbJsStarter(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono text-[var(--text-tertiary)]">{t('C++ starter')}</label>
                <textarea
                  rows={4}
                  value={probCppStarter}
                  onChange={(e) => setProbCppStarter(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--surface-border)] space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t('Admin solution reveal')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {t('Stored separately from the starter. Only admins can reveal it in the workspace.')}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-mono text-[var(--text-tertiary)]">{t('Python solution')}</label>
                <textarea
                  rows={5}
                  value={probPySolution}
                  onChange={(e) => setProbPySolution(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono text-[var(--text-tertiary)]">{t('JavaScript solution')}</label>
                <textarea
                  rows={5}
                  value={probJsSolution}
                  onChange={(e) => setProbJsSolution(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-mono text-[var(--text-tertiary)]">{t('C++ solution')}</label>
                <textarea
                  rows={5}
                  value={probCppSolution}
                  onChange={(e) => setProbCppSolution(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-xs font-mono text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold bg-[var(--brand-primary)] text-[var(--brand-ink)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 transition-colors"
          >
            {saving ? t('Publishing...') : t('Publish challenge')}
          </button>
        </form>
      ) : tab === 'workshop' ? (
        <div className="space-y-5">
          <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t('Manage workshops')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t('Load a session into the form to edit it, or delete it permanently.')}
                </p>
              </div>
              <span className="font-mono text-xs text-[var(--text-tertiary)]">
                {t('{count} total', { count: workshops.length })}
              </span>
            </div>
            {workshops.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">{t('No workshops yet.')}</p>
            ) : (
              <ul className="divide-y divide-[var(--surface-border)]">
                {workshops.map((ws) => {
                  const busy = deletingWorkshopId === ws.id;
                  const confirming = pendingDeleteId === ws.id;
                  return (
                    <li
                      key={ws.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          <span className="font-mono text-[var(--accent-cyan)]">
                            #{ws.issueNumber}
                          </span>{' '}
                          {ws.title}
                        </p>
                        <p className="text-xs text-[var(--text-tertiary)]">
                          {formatWorkshopDate(ws.startsAtIso, locale)} ·{' '}
                          {ws.isUpcoming ? t('Upcoming') : t('Archived')} · {ws.id}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {confirming && (
                          <span className="text-xs text-[var(--status-error)]">
                            {t('Delete permanently?')}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => loadWorkshopForEdit(ws)}
                          className="min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-overlay)] text-[var(--text-primary)] hover:border-[var(--text-tertiary)] transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>{t('Edit')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteWorkshop(ws)}
                          aria-label={t('Delete workshop {issue}', { issue: ws.issueNumber })}
                          className={`min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                            confirming
                              ? 'border-[var(--status-error)]/60 bg-[var(--status-error)]/10 text-[var(--status-error)]'
                              : 'border-[var(--surface-border)] bg-[var(--surface-overlay)] text-[var(--text-secondary)] hover:text-[var(--status-error)]'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>
                            {busy
                              ? t('Deleting...')
                              : confirming
                                ? t('Confirm delete')
                                : t('Delete')}
                          </span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <form
            onSubmit={(e) => void handleCreateWorkshop(e)}
            className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-6 space-y-5"
          >
            {editingWorkshopId && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 px-4 py-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  {t(
                    'Editing "{title}". Saving keeps the document ID {id} even if the issue number changes.',
                    { title: wsTitle || editingWorkshopId, id: editingWorkshopId }
                  )}
                </p>
                <button
                  type="button"
                  onClick={resetWorkshopForm}
                  className="min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border border-[var(--surface-border)] bg-[var(--surface-overlay)] text-[var(--text-primary)] hover:border-[var(--text-tertiary)] transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t('Cancel editing')}</span>
                </button>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="w-issue" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Issue number')}
              </label>
              <input
                id="w-issue"
                required
                value={wsIssue}
                onChange={(e) => setWsIssue(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="w-title" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Workshop title')}
              </label>
              <input
                id="w-title"
                required
                minLength={2}
                value={wsTitle}
                onChange={(e) => setWsTitle(e.target.value)}
                placeholder="Graph Traversals & Shortest Paths"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="w-summary" className="block text-xs font-medium text-[var(--text-secondary)]">
              {t('Summary')}
            </label>
            <textarea
              id="w-summary"
              required
              minLength={10}
              rows={3}
              value={wsSummary}
              onChange={(e) => setWsSummary(e.target.value)}
              className="w-full p-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="w-track" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Track')}
              </label>
              <select
                id="w-track"
                value={wsTrack}
                onChange={(e) => setWsTrack(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              >
                {tracks.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="w-iso" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Start time (ISO UTC)')}
              </label>
              <input
                id="w-iso"
                required
                value={wsStartsAt}
                onChange={(e) => setWsStartsAt(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="w-tz" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Academy timezone label')}
              </label>
              <input
                id="w-tz"
                required
                value={wsTimezone}
                onChange={(e) => setWsTimezone(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={wsPrereq}
              onChange={(e) => setWsPrereq(e.target.value)}
              placeholder={t('Prerequisites...')}
              className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
            <input
              type="url"
              value={wsLocation}
              onChange={(e) => setWsLocation(e.target.value)}
              placeholder={t('Discord / Google Meet URL')}
              className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="url"
              value={wsSlides}
              onChange={(e) => setWsSlides(e.target.value)}
              placeholder={t('Slides URL (optional)')}
              className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
            <input
              type="url"
              value={wsRepo}
              onChange={(e) => setWsRepo(e.target.value)}
              placeholder={t('Repository URL (optional)')}
              className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
            <input
              type="url"
              value={wsNotebook}
              onChange={(e) => setWsNotebook(e.target.value)}
              placeholder={t('Colab Notebook URL (optional)')}
              className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="url"
              value={wsProblemSet}
              onChange={(e) => setWsProblemSet(e.target.value)}
              placeholder={t('Problem set URL (optional)')}
              className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
            <input
              type="url"
              value={wsReplay}
              onChange={(e) => setWsReplay(e.target.value)}
              placeholder={t('Replay / video URL (optional)')}
              className="min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="w-agenda" className="block text-xs font-medium text-[var(--text-secondary)]">
              {t('Agenda (one item per line)')}
            </label>
            <textarea
              id="w-agenda"
              rows={3}
              value={wsAgenda}
              onChange={(e) => setWsAgenda(e.target.value)}
              className="w-full p-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={wsUpcoming}
              onChange={(e) => setWsUpcoming(e.target.checked)}
              className="w-4 h-4 accent-[var(--brand-primary)]"
            />
            <span>{t('Feature as the upcoming live session')}</span>
          </label>

          <div>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold bg-[var(--brand-primary)] text-[var(--brand-ink)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 transition-colors"
            >
              {saving
                ? t('Saving...')
                : editingWorkshopId
                  ? t('Save workshop changes')
                  : t('Publish workshop')}
            </button>
          </div>
        </form>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleAwardMember(e)}
          className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-6 space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t('Member Awards')}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {t('Award XP and badges to an individual member.')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="a-member" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('Find a member...')}
              </label>
              <select
                id="a-member"
                required
                value={awardUid}
                onChange={(e) => setAwardUid(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm text-[var(--text-primary)]"
              >
                <option value="">{t('Find a member...')}</option>
                {leaderboard.map((member) => (
                  <option key={member.uid} value={member.uid}>
                    {member.nickname} · {member.xp} XP
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="a-xp" className="block text-xs font-medium text-[var(--text-secondary)]">
                {t('XP to award')}
              </label>
              <input
                id="a-xp"
                type="number"
                min={0}
                max={500}
                value={awardXp}
                onChange={(e) => setAwardXp(Number(e.target.value))}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-deep)] text-sm font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-medium text-[var(--text-secondary)]">{t('Badges')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BADGE_CATALOG.map((badge) => {
                const checked = awardBadgeIds.includes(badge.id);
                return (
                  <label
                    key={badge.id}
                    className={`inline-flex items-start gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-[var(--brand-primary)]/60 bg-[var(--brand-primary)]/10 text-[var(--text-primary)]'
                        : 'border-[var(--surface-border)] bg-[var(--surface-deep)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setAwardBadgeIds((prev) =>
                          e.target.checked
                            ? [...prev, badge.id]
                            : prev.filter((id) => id !== badge.id)
                        );
                      }}
                      className="mt-0.5 w-4 h-4 accent-[var(--brand-primary)]"
                    />
                    <span>
                      <span className="block font-medium text-[var(--text-primary)]">
                        {language === 'ru' ? badge.labelRu : badge.label}
                      </span>
                      <span className="block text-[11px] text-[var(--text-tertiary)]">
                        {language === 'ru' ? badge.descriptionRu : badge.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="text-[11px] text-[var(--text-tertiary)]">
              {t('Award XP and badges to members.')}
            </p>
          </div>

          <button
            type="submit"
            disabled={awardBusy}
            className="min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-semibold bg-[var(--brand-primary)] text-[var(--brand-ink)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 transition-colors"
          >
            {awardBusy ? t('Updating...') : t('Award XP and badges')}
          </button>
        </form>
      )}
    </motion.div>
  );
}
