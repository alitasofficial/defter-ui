import { defineConfig } from 'vite'
import { documentation } from './api.js'

export default defineConfig({
  base: './',
  plugins: [documentation()],
  server: { port: 4174 },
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
