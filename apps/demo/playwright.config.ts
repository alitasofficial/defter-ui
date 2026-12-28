import { defineConfig } from '@playwright/test'

const remote = process.env.BASE_URL
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  reporter: 'list',
  use: {
    baseURL: remote || 'http://127.0.0.1:4180',
    trace: 'retain-on-failure',
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: remote
    ? undefined
    : {
        command: 'node .output/server/index.mjs',
        env: { HOST: '127.0.0.1', PORT: '4180' },
        url: 'http://127.0.0.1:4180/healthz',
        reuseExistingServer: !process.env.CI,
      },
})
