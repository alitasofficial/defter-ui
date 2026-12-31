import { defineConfig } from '@playwright/test'

export default defineConfig({
  testMatch: '**/*.pw.ts',
  use: { locale: 'tr-TR', timezoneId: 'Europe/Istanbul', reducedMotion: 'reduce' },
})
