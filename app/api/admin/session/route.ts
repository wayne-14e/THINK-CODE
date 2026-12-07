import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  buildAdminCookieHeader,
  createAdminSessionCookieValue,
  grantFirestoreAdmin,
  verifyAdminSessionCookie,
  verifyBearerFirebaseUser,
} from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const decodedUser = await verifyBearerFirebaseUser(req);
  if (!decodedUser) {
    return NextResponse.json({ isAdmin: false }, { status: 401 });
  }

  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const valid = verifyAdminSessionCookie(cookieVal, decodedUser.uid);
  const res = NextResponse.json({ isAdmin: valid });

  // Rolling refresh keeps the admin grant durable across sign-outs and long
  // gaps between visits, up to the browser's cookie lifetime cap.
  if (valid) {
    // Existing admin cookies predate the server-side `admins/{uid}` sync, so
    // reconcile the Firestore record here as well. Without it the account can
    // see admin UI but every admin write is rejected by the security rules.
    try {
      await grantFirestoreAdmin(decodedUser.uid, decodedUser.email);
    } catch (err) {
      console.error('Admin session is valid but the admin record could not be synced:', err);
    }

    const refreshed = createAdminSessionCookieValue(decodedUser.uid);
    res.headers.set('Set-Cookie', buildAdminCookieHeader(req, refreshed));
  }

  return res;
}
