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
    ],
  },
});
