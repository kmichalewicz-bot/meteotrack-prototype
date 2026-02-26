import { onRequest } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { getFirestore, getAuth } from '../persistence/FirebaseInit';
import { FirestoreUserRepository } from '../persistence/FirestoreUserRepository';
import { FirestoreAuditLogger } from '../persistence/FirestoreAuditLogger';
import { WorkOSAuthProvider } from '../external/WorkOSAuthProvider';
import { AuthenticateUserHandler } from '../../application/commands/AuthenticateUserHandler';
import { LogoutHandler } from '../../application/commands/LogoutHandler';
import { AuthError } from '../../domain/errors/AuthError';

const workosApiKey = defineString('WORKOS_API_KEY');
const workosClientId = defineString('WORKOS_CLIENT_ID');
const appBaseUrl = defineString('APP_BASE_URL', { default: 'https://meteotrack-master.web.app' });

export const authCallback = onRequest(
  { cors: true, region: 'europe-west1' },
  async (req, res) => {
    if (req.method !== 'GET') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const code = req.query.code as string | undefined;
    if (!code) {
      res.status(400).json({ error: 'Missing authorization code' });
      return;
    }

    const db = getFirestore();
    const auth = getAuth();
    const ipAddress = (req.headers['x-forwarded-for'] as string) || req.ip || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';

    const userRepository = new FirestoreUserRepository(db);
    const authProvider = new WorkOSAuthProvider(workosApiKey.value(), auth);
    const auditLogger = new FirestoreAuditLogger(db);

    const handler = new AuthenticateUserHandler(
      userRepository,
      authProvider,
      auditLogger,
      workosClientId.value(),
    );

    try {
      const result = await handler.execute({
        code,
        ipAddress,
        userAgent,
      });

      const redirectUrl = new URL('/auth/callback', appBaseUrl.value());
      redirectUrl.searchParams.set('token', result.token);
      if (result.isNewUser) {
        redirectUrl.searchParams.set('new', '1');
      }

      res.redirect(302, redirectUrl.toString());
    } catch (error) {
      if (error instanceof AuthError) {
        const redirectUrl = new URL('/auth/error', appBaseUrl.value());
        redirectUrl.searchParams.set('code', error.code);
        redirectUrl.searchParams.set('message', error.message);
        res.redirect(302, redirectUrl.toString());
      } else {
        console.error('Auth callback error:', error);
        const redirectUrl = new URL('/auth/error', appBaseUrl.value());
        redirectUrl.searchParams.set('code', 'INTERNAL_ERROR');
        res.redirect(302, redirectUrl.toString());
      }
    }
  },
);

export const authLogout = onRequest(
  { cors: true, region: 'europe-west1' },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid authorization header' });
      return;
    }

    const token = authHeader.slice(7);
    const auth = getAuth();
    const db = getFirestore();
    const ipAddress = (req.headers['x-forwarded-for'] as string) || req.ip || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';

    try {
      const decodedToken = await auth.verifyIdToken(token);
      const uid = decodedToken.uid;

      const auditLogger = new FirestoreAuditLogger(db);
      const handler = new LogoutHandler(auditLogger);

      await handler.execute({ uid, ipAddress, userAgent });

      await auth.revokeRefreshTokens(uid);

      res.status(200).json({ success: true });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(401).json({ error: 'Invalid token' });
    }
  },
);
