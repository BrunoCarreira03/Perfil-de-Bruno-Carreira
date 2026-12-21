import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// API do Raspberry Pi (server/upload-api.mjs): autenticação, dados e
// ficheiros. O proxy same-origin evita abrir outra porta no router —
// quem visita pelo domínio público (ddns:5173) chega à API pelo Vite.
const apiProxy = {
  '/api': 'http://127.0.0.1:8080',
  '/files': 'http://127.0.0.1:8080',
  '/projects': 'http://127.0.0.1:8080',
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 3000,
    host: true,
    proxy: apiProxy
  },
  preview: {
    port: 5173,
    host: true,
    // Domínio público (No-IP) servido pelo Raspberry Pi; sem isto o Vite
    // responde 403 «Blocked request» a quem visita pelo nome.
    allowedHosts: ['brunocarreira.ddns.net'],
    proxy: apiProxy
  },
  build: {
    outDir: 'dist',
    // Sem sourcemaps em produção: o dist fica muito mais leve (importante no Pi).
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
        },
      },
    },
  }
})
