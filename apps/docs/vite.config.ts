import { defineConfig } from 'vite'
import { documentation } from './api.js'

export default defineConfig({
  base: process.env.DEFTER_SITE === '1' ? '/docs/' : './',
  plugins: [documentation()],
  server: { host: '127.0.0.1', port: 4174, strictPort: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
})
