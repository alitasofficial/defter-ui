import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'

export default defineConfig(({ command }) => ({
  plugins: [
    tanstackStart(),
    nitro({
      preset: 'node',
      compressPublicAssets: true,
      routeRules: { '/docs': { redirect: '/docs/' } },
      devProxy: {
        '/docs': { target: 'http://127.0.0.1:4174/docs/', ignorePath: true },
        '/docs/**': { target: 'http://127.0.0.1:4174', ws: true },
      },
      publicAssets:
        command === 'build'
          ? [{ dir: resolve(import.meta.dirname, '../docs/dist'), baseURL: '/docs' }]
          : [],
    }),
    react(),
  ],
  server: { port: 3000 },
  resolve: { dedupe: ['react', 'react-dom'] },
  ssr: { noExternal: ['@defter/ui'] },
}))
