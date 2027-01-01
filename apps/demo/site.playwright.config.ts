import { defineConfig } from '@playwright/test'
import demo from './playwright.config'

const baseURL = process.env.SITE_URL || 'http://127.0.0.1:4181'

export default defineConfig({
  testDir: './tests',
  testMatch: 'site.pw.ts',
  use: { ...demo.use, baseURL },
  webServer: process.env.SITE_URL
    ? undefined
    : {
        command: 'node .output/server/index.mjs',
        env: { DEFTER_SITE: '1', HOST: '127.0.0.1', PORT: '4181' },
        url: baseURL + '/healthz',
      },
})
