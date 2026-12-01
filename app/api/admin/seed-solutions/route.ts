import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  verifyAdminSessionCookie,
  verifyBearerFirebaseUser,
} from '@/lib/admin-auth';
import { SEED_SOLUTIONS } from '@/lib/seed-solutions';

/**
 * Returns the canonical seed solutions to an authenticated admin browser.
 *
 * The solutions are kept in a server-only module so they are never included in
 * the member-facing JavaScript bundle. The admin client uses this response to
 * seed the admin-only `problemSolutions` collection after the passcode has been
 * verified.
 */
export async function GET(req: NextRequest) {
  const decodedUser = await verifyBearerFirebaseUser(req);
  if (!decodedUser) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionCookie(cookieVal, decodedUser.uid)) {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  return NextResponse.json(
    { solutions: SEED_SOLUTIONS },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
