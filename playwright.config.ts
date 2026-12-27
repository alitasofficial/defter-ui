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
        command: 'npm run preview -- --host 127.0.0.1 --port 4180 --strictPort',
        url: 'http://127.0.0.1:4180',
        reuseExistingServer: !process.env.CI,
      },
})
