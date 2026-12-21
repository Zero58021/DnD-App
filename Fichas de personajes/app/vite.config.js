import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react()
  ],
  server: {
    allowedHosts: true,

    watch: {
      ignored: ['**/mapData.json']
    },
    host: '0.0.0.0',
    port: 5174,
    strictPort: true,
    cors: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        xfwd: true
      },
      '/tienda': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        xfwd: true
      },
      '/music': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        xfwd: true
      },
      '/socket.io': {
        target: 'http://localhost:3002',
        ws: true,
        changeOrigin: true
      }
    }
  }
})