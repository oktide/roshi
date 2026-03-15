import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:3001',
      '/oauth': 'http://localhost:3001',
      '/.well-known': 'http://localhost:3001',
      '/oauth-client-metadata.json': 'http://localhost:3001',
    },
  },
})
