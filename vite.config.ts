import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Locally the frontend calls /api/... just like in prod, and Vite forwards it to Django.
    proxy: {
      '/api': 'http://localhost:8000',
      // Locally uploaded avatars; in prod they are links straight to S3.
      '/media': 'http://localhost:8000',
    },
  },
})
