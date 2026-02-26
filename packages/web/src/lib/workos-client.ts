/**
 * Client-side WorkOS authorization URL builder.
 * Used by login page to redirect to WorkOS AuthKit without a server-side API route.
 */

const WORKOS_CLIENT_ID = process.env.NEXT_PUBLIC_WORKOS_CLIENT_ID || '';
const WORKOS_REDIRECT_URI = process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI || '';

interface AuthUrlOptions {
  isRegister?: boolean;
  email?: string;
}

function generateNonce(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function buildAuthorizationUrl(options: AuthUrlOptions = {}): string {
  if (!WORKOS_CLIENT_ID || !WORKOS_REDIRECT_URI) {
    throw new Error('WorkOS configuration missing: NEXT_PUBLIC_WORKOS_CLIENT_ID and NEXT_PUBLIC_WORKOS_REDIRECT_URI are required');
  }

  const nonce = generateNonce();
  const state = btoa(JSON.stringify({ isRegister: options.isRegister ?? false, nonce }));

  // Store nonce in sessionStorage for CSRF verification on callback
  try {
    sessionStorage.setItem('workos_auth_nonce', nonce);
  } catch {
    // sessionStorage may not be available (SSR, incognito)
  }

  const params = new URLSearchParams({
    client_id: WORKOS_CLIENT_ID,
    redirect_uri: WORKOS_REDIRECT_URI,
    provider: 'authkit',
    response_type: 'code',
    state,
    screen_hint: options.isRegister ? 'sign-up' : 'sign-in',
  });

  // Pre-fill email so user doesn't have to type it again
  if (options.email) {
    params.set('login_hint', options.email);
  }

  return `https://api.workos.com/user_management/authorize?${params.toString()}`;
}
