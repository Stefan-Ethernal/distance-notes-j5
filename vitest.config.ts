import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          // Tests in src/web start with `// @vitest-environment jsdom`.
          include: ['src/**/*.test.{ts,tsx}'],
          setupFiles: ['src/web/test-setup.ts'],
          restoreMocks: true,
        },
      },
      {
        test: {
          name: 'integration',
          include: ['test/**/*.test.ts'],
          globalSetup: ['test/global-setup.ts'],
          // The files share one database.
          fileParallelism: false,
          // A reset runs the Prisma CLI twice.
          testTimeout: 60_000,
          restoreMocks: true,
        },
      },
    ],
  },
});
