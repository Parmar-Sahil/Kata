import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Starts one real mongod (replica set, so transactions work) for the whole run.
    globalSetup: ['tests/helpers/globalSetup.ts'],
    // Gives every test file its own database and wipes it between tests.
    setupFiles: ['tests/helpers/setup.ts'],
    hookTimeout: 60_000,
    testTimeout: 20_000,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-secret-that-is-long-enough',
      JWT_EXPIRES_IN: '1h',
      // Rate limits are off by default in tests; rateLimit.test.ts turns them on with low caps.
      RATE_LIMIT_LOGIN: '0',
      RATE_LIMIT_REGISTER: '0',
      RATE_LIMIT_BOOKING: '0',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // Startup wiring and scripts are exercised by running the app, not by unit tests.
      exclude: ['src/server.ts', 'src/scripts/**', 'src/lib/db.ts', 'src/**/*.d.ts'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
