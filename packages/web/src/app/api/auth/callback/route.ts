/**
 * Next.js API Route: /api/auth/callback
 *
 * DEV-ONLY route. In production, Firebase Hosting rewrites
 * /api/auth/callback -> Cloud Function authCallback.
 *
 * In dev (npm run dev), this route handles the WorkOS OAuth callback locally.
 */

import { NextRequest, NextResponse } from 'next/server';

// Static export: this route is unused — Firebase rewrite handles it in prod.
// We still need a valid export so Next.js static build doesn't complain.
export const dynamic = 'force-static';

const isStaticExport = process.env.STATIC_EXPORT === '1';

let _workos: import('@workos-inc/node').WorkOS | null = null;

function getWorkOS() {
  if (!_workos) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { WorkOS } = require('@workos-inc/node') as typeof import('@workos-inc/node');
    _workos = new WorkOS(process.env.WORKOS_API_KEY!);
  }
  return _workos;
}

export async function GET(request: NextRequest) {
  // In static export mode, return a simple redirect (this route won't be hit in prod)
  if (isStaticExport) {
    return NextResponse.json({ error: 'This route is handled by Firebase Cloud Function in production' }, { status: 404 });
  }

  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  if (!code) {
    return NextResponse.json({ error: 'Missing authorization code' }, { status: 400 });
  }

  try {
    const workos = getWorkOS();
    const clientId = process.env.WORKOS_CLIENT_ID || process.env.NEXT_PUBLIC_WORKOS_CLIENT_ID || '';

    // Exchange authorization code for user profile
    const { user } = await workos.userManagement.authenticateWithCode({
      code,
      clientId,
    });

    const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;

    // Parse state to check if this is a new registration
    let isRegister = false;
    if (state) {
      try {
        const decoded = JSON.parse(Buffer.from(state, 'base64').toString());
        isRegister = decoded.isRegister === true;
      } catch { /* ignore parse errors */ }
    }

    // Redirect to client-side callback with user info
    // Client-side will handle Firebase auth
    const callbackUrl = new URL('/auth/callback', request.nextUrl.origin);
    callbackUrl.searchParams.set('workos_id', user.id);
    callbackUrl.searchParams.set('email', user.email);
    callbackUrl.searchParams.set('name', displayName);
    if (user.profilePictureUrl) {
      callbackUrl.searchParams.set('photo', user.profilePictureUrl);
    }
    if (isRegister) {
      callbackUrl.searchParams.set('new', '1');
    }

    return NextResponse.redirect(callbackUrl.toString(), 303);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Auth callback failed:', message);

    // Redirect to login with error
    const loginUrl = new URL('/login', request.nextUrl.origin);
    loginUrl.searchParams.set('error', 'auth_failed');
    return NextResponse.redirect(loginUrl.toString(), 303);
  }
}
