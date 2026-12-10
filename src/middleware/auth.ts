import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken } from '../lib/auth-crypto.ts';
import { getOrCreateFirebaseUser, getUserById } from '../db/queries.ts';

export const INITIAL_ADMIN_EMAIL = 'divyaprakashrai47@gmail.com';

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: 'student' | 'admin';
  authProvider: 'firebase' | 'local';
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

async function resolveAuthFromHeader(
  authHeader: string | undefined,
): Promise<AuthenticatedUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  // 1. Check CODEXA HMAC session token (used for email/password student & admin accounts)
  if (token.startsWith('cdx.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    if (payload.userId === 0 && payload.role === 'admin') {
      return {
        id: 0,
        uid: payload.uid,
        email: payload.email,
        fullName: 'CODEXA Admin',
        role: 'admin',
        authProvider: 'local',
      };
    }
    const dbUser = await getUserById(payload.userId);
    if (!dbUser) return null;
    return {
      id: dbUser.id,
      uid: dbUser.uid,
      email: dbUser.email,
      fullName: dbUser.fullName,
      role: dbUser.role === 'admin' ? 'admin' : 'student',
      authProvider: 'local',
    };
  }

  // 2. Verify Firebase ID Token (Google Sign-In)
  const decoded = await adminAuth.verifyIdToken(token);
  const email = decoded.email ?? '';
  const name = decoded.name ?? (email.split('@')[0] || 'Student');
  const isInitialAdmin =
    email.toLowerCase() === INITIAL_ADMIN_EMAIL.toLowerCase();

  const dbUser = await getOrCreateFirebaseUser(
    decoded.uid,
    email,
    name,
    isInitialAdmin ? 'admin' : 'student',
  );

  return {
    id: dbUser.id,
    uid: dbUser.uid,
    email: dbUser.email,
    fullName: dbUser.fullName,
    role: dbUser.role === 'admin' ? 'admin' : 'student',
    authProvider: 'firebase',
  };
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await resolveAuthFromHeader(req.headers.authorization);
    if (user) req.authUser = user;
  } catch {
    // Ignore invalid optional tokens on public routes
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await resolveAuthFromHeader(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized: Please sign in to continue.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (error) {
    console.error('Authentication verification failed:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session.' });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({
      error: 'Forbidden: Administrator privileges are required for this action.',
    });
    return;
  }
  next();
};
