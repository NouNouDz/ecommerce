import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireString(name: string, fallback?: string): string {
  const value = process.env[name]?.trim() || fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  PORT: Number(process.env.PORT || 4000),
  NODE_ENV: (process.env.NODE_ENV || 'development') as 'development' | 'production' | 'test',
  MONGODB_URI: requireString('MONGODB_URI', 'mongodb://127.0.0.1:27017/dz_electronics_store'),
  JWT_SECRET: requireString('JWT_SECRET', 'dev-local-jwt-secret-change-in-production-7f9a2b4c8d1e'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '12h',
  CORS_ORIGINS: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@store.dz',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'ChangeMeNow123!',
  ADMIN_NAME: process.env.ADMIN_NAME || 'Store Manager',
  SATIM_ENABLED: process.env.SATIM_ENABLED === 'true',
  SATIM_API_URL: process.env.SATIM_API_URL?.trim() || '',
  SATIM_USERNAME: process.env.SATIM_USERNAME?.trim() || '',
  SATIM_PASSWORD: process.env.SATIM_PASSWORD?.trim() || '',
  SATIM_TERMINAL_ID: process.env.SATIM_TERMINAL_ID?.trim() || '',
  SATIM_RETURN_URL: process.env.SATIM_RETURN_URL?.trim() || '',
  SATIM_FAIL_URL: process.env.SATIM_FAIL_URL?.trim() || '',
  SMTP_HOST: process.env.SMTP_HOST?.trim() || '',
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_SECURE: process.env.SMTP_SECURE === 'true',
  SMTP_USER: process.env.SMTP_USER?.trim() || '',
  SMTP_PASS: process.env.SMTP_PASS?.trim() || '',
  SMTP_FROM: process.env.SMTP_FROM?.trim() || 'contact@xflexy.com',
};
