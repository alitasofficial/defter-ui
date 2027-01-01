import { defineConfig } from '@playwright/test'
export default defineConfig({
  testMatch: '**/*.spec.ts',
  use: { baseURL: 'http://127.0.0.1:4349', locale: 'tr-TR', reducedMotion: 'reduce' },
  webServer: {
    command: 'pnpm exec vite preview --host 127.0.0.1 --port 4349 --strictPort',
    port: 4349,
    reuseExistingServer: false,
    cwd: import.meta.dirname + '/..',
  },
})
