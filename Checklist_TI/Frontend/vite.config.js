import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Same port as PORTAL_URL in Backend/.env (used in the password recovery email link).
    port: 5173,
    strictPort: true,
    // In development the browser only talks to Vite; /api is forwarded to the backend.
    // Same origin means the session cookie works without CORS.
    proxy: {
      '/api': 'http://localhost:3333',
    },
  },
})
