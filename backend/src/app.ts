import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { UPLOADS_ROOT } from './middleware/upload';
import { adminRouter } from './routes/adminRoutes';
import { publicRouter } from './routes/publicRoutes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      hsts: env.NODE_ENV === 'production',
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow native mobile apps (no Origin header) and explicitly listed web origins
        if (!origin || env.NODE_ENV !== 'production' || env.CORS_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: false,
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use(
    '/uploads',
    express.static(UPLOADS_ROOT, {
      maxAge: env.NODE_ENV === 'production' ? '7d' : 0,
      etag: true,
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', publicRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
