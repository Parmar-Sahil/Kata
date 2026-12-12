import { createApp } from './app';
import { env } from './config/env';
import { connectToDatabase } from './lib/db';

async function main(): Promise<void> {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to start the server');
  }

  await connectToDatabase(env.MONGODB_URI);
  createApp().listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}`);
  });
}

main().catch((error: unknown) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
