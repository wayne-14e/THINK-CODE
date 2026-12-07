import { NextRequest, NextResponse } from 'next/server';
import {
  buildAdminCookieHeader,
  createAdminSessionCookieValue,
  grantFirestoreAdmin,
  isTrustedMutationRequest,
  verifyBearerFirebaseUser,
  verifyConfiguredPasscode,
} from '@/lib/admin-auth';

// firebase-admin and node:crypto require the Node.js runtime, not Edge.
export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    if (!isTrustedMutationRequest(req)) {
      return NextResponse.json({ ok: false, error: 'Untrusted request origin.' }, { status: 403 });
    }

    const decodedUser = await verifyBearerFirebaseUser(req);
    if (!decodedUser) {
      return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
    }

    let body: { passcode?: unknown };
    try {
      body = (await req.json()) as { passcode?: unknown };
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
    }

    if (typeof body.passcode !== 'string' || body.passcode.trim().length === 0) {
      return NextResponse.json({ ok: false, error: 'Enter the admin passcode.' }, { status: 400 });
    }

    const check = verifyConfiguredPasscode(body.passcode);
    if (!check.configured) {
      return NextResponse.json(
        {
          ok: false,
          needsSecretConfig: true,
          error: 'ADMIN_PASSCODE is not configured in environment secrets yet.',
        },
        { status: 503 }
      );
    }

    if (!check.valid) {
      return NextResponse.json({ ok: false, error: 'Invalid admin passcode.' }, { status: 403 });
    }

    // The browser cookie elevates the UI, but Firestore rules check the
    // `admins/{uid}` document. Persist that record server-side so a newly
    // elevated admin can actually write content instead of only seeing the UI.
    try {
      await grantFirestoreAdmin(decodedUser.uid, decodedUser.email);
    } catch (err) {
      console.error('Admin passcode verified but the admin record could not be saved:', err);
      return NextResponse.json(
        { ok: false, error: 'Admin access could not be saved. Check the server logs and try again.' },
        { status: 500 }
      );
    }

    const cookieVal = createAdminSessionCookieValue(decodedUser.uid);
    const res = NextResponse.json({ ok: true, uid: decodedUser.uid });
    res.headers.set('Set-Cookie', buildAdminCookieHeader(req, cookieVal));
    return res;
  } catch (err) {
    // Always answer in JSON. An uncaught throw makes Next return an HTML error
    // page, which clients cannot parse and which hides the real failure.
    console.error('Admin passcode verification failed:', err);
    return NextResponse.json(
      { ok: false, error: 'Admin verification failed on the server. Check the server logs.' },
      { status: 500 }
    );
  }
}
