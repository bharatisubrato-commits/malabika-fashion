import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

// Ephemeral in-memory fallback when JWT_SECRET is not injected via process.env
const runtimeJwtSecret = process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
  ? process.env.JWT_SECRET.trim()
  : crypto.randomBytes(32).toString('hex');

export interface AuthPayload {
  userId: number;
  email: string;
  name: string;
  role: 'customer' | 'admin' | 'manager';
}

export interface AuthedRequest extends Request {
  auth?: AuthPayload;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, runtimeJwtSecret, { expiresIn: '7d' });
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, runtimeJwtSecret) as AuthPayload;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      req.auth = decoded;
    }
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }
  if (decoded.userId > 0) {
    const user = db.prepare('SELECT id, email, name, role, status FROM users WHERE id = ?').get(decoded.userId) as
      | { id: number; email: string; name: string; role: 'customer' | 'admin' | 'manager'; status: string }
      | undefined;
    if (!user || user.status !== 'active') {
      res.status(403).json({ error: 'Account unavailable' });
      return;
    }
    req.auth = { userId: user.id, email: user.email, name: user.name, role: user.role };
  } else {
    req.auth = decoded;
  }
  next();
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.auth || (req.auth.role !== 'admin' && req.auth.role !== 'manager')) {
      res.status(403).json({ error: 'Administrator privileges required' });
      return;
    }
    next();
  });
}

// Verify X-Requested-With or same-origin header on state-changing API requests
export function csrfHeaderGuard(req: Request, res: Response, next: NextFunction): void {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const requestedWith = req.headers['x-requested-with'];
    const contentType = req.headers['content-type'] || '';
    if (requestedWith !== 'XMLHttpRequest' && !contentType.includes('application/json')) {
      res.status(403).json({ error: 'Invalid request origin or header' });
      return;
    }
  }
  next();
}

export function verifyEnvAdminPasscode(passcode: string): boolean {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured) return false;
  const a = Buffer.from(passcode);
  const b = Buffer.from(configured);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
