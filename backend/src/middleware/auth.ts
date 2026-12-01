import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './errorHandler';

export interface AdminJwtPayload {
  sub: string;
  email: string;
  name: string;
  role: 'admin';
}

export interface AuthenticatedAdminRequest extends Request {
  admin?: AdminJwtPayload;
}

export function requireAdminAuth(
  req: AuthenticatedAdminRequest,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as AdminJwtPayload;
    if (decoded.role !== 'admin') {
      throw new AppError('Insufficient permissions', 403, 'FORBIDDEN');
    }
    req.admin = decoded;
    next();
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('Invalid or expired token', 401, 'INVALID_TOKEN');
  }
}
