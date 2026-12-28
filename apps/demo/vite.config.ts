import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'

export default defineConfig({
  plugins: [tanstackStart(), nitro({ preset: 'node', compressPublicAssets: true }), react()],
  server: { port: 3000 },
  resolve: { dedupe: ['react', 'react-dom'] },
  ssr: { noExternal: ['@defter/ui'] },
})
