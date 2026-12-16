import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';

const router = Router();
const cookieName = 'epicframe_customer';
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const sessions = new Map();
const googleClient = new OAuth2Client();

router.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});

router.get('/config', (_request, response) => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return response.status(503).json({ message: 'Google sign-in is not configured on the server.' });
  }
  response.json({ clientId });
});

function getSessionToken(request) {
  const match = (request.headers.cookie || '').match(/(?:^|;\s*)epicframe_customer=([a-f0-9]{64})(?:;|$)/);
  return match ? match[1] : '';
}

function setSessionCookie(response, token, maxAge) {
  const attributes = [
    `${cookieName}=${token}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/api/auth',
    `Max-Age=${maxAge}`,
  ];
  if (process.env.NODE_ENV === 'production') attributes.push('Secure');
  response.setHeader('Set-Cookie', attributes.join('; '));
}

router.get('/session', (request, response) => {
  const token = getSessionToken(request);
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (token) sessions.delete(token);
    setSessionCookie(response, '', 0);
    return response.json({ authenticated: false });
  }
  response.json({ authenticated: true, user: session.user });
});

router.post('/google', async (request, response, next) => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return response.status(503).json({ message: 'Google sign-in is not configured on the server.' });
  }

  const credential = typeof request.body?.credential === 'string' ? request.body.credential : '';
  if (!credential || credential.length > 8192) {
    return response.status(400).json({ message: 'A valid Google sign-in credential is required.' });
  }

  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
  } catch (error) {
    console.warn('Google sign-in credential verification failed:', error.message);
    return response.status(401).json({ message: 'Google sign-in could not be verified. Please try again.' });
  }

  const profile = ticket.getPayload();
  if (!profile?.sub || !profile.email || profile.email_verified !== true) {
    return response.status(401).json({ message: 'Use a Google account with a verified email address.' });
  }

  for (const [token, session] of sessions) {
    if (session.expiresAt <= Date.now()) sessions.delete(token);
  }

  const token = randomBytes(32).toString('hex');
  const user = {
    name: profile.name || profile.email,
    email: profile.email,
    picture: profile.picture || '',
  };
  sessions.set(token, { user, expiresAt: Date.now() + sessionLifetimeMs });
  setSessionCookie(response, token, sessionLifetimeMs / 1000);
  response.json({ authenticated: true, user });
});

router.post('/logout', (request, response) => {
  const token = getSessionToken(request);
  if (token) sessions.delete(token);
  setSessionCookie(response, '', 0);
  response.status(204).end();
});

export default router;
