import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { AuthUser, UserRole } from '../src/types.ts';

const JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function signJwt(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      studentId: user.studentId,
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

export function verifyJwt(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload;
    if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.email !== 'string') {
      return null;
    }
    const role: UserRole = decoded.role === 'faculty' ? 'faculty' : 'student';
    return {
      id: decoded.sub,
      name: typeof decoded.name === 'string' ? decoded.name : 'User',
      email: decoded.email,
      role,
      department: typeof decoded.department === 'string' ? decoded.department : undefined,
      studentId: typeof decoded.studentId === 'string' ? decoded.studentId : undefined,
    };
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer JWT token.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const user = verifyJwt(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired JWT token.' });
    return;
  }
  req.user = user;
  next();
}

export function requireFaculty(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'faculty') {
    res.status(403).json({ error: 'Faculty authorization required for this operation.' });
    return;
  }
  next();
}
