import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth-service': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/booking-service': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/service-record': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/billing-service': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
