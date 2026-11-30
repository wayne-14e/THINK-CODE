import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  buildAdminCookieHeader,
  createAdminSessionCookieValue,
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
    const refreshed = createAdminSessionCookieValue(decodedUser.uid);
    res.headers.set('Set-Cookie', buildAdminCookieHeader(req, refreshed));
  }

  return res;
}
