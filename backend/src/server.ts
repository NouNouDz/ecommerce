import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';

async function bootstrap() {
  await connectDatabase(env.MONGODB_URI);
  console.log('[DB] Connected to MongoDB');

  const app = createApp();
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[API] Store server listening on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Bootstrap Error]', err);
  process.exit(1);
});
