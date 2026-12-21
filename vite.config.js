import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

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
    host: true
  },
  preview: {
    port: 5173,
    host: true,
    // Domínio público (No-IP) servido pelo Raspberry Pi; sem isto o Vite
    // responde 403 «Blocked request» a quem visita pelo nome.
    allowedHosts: ['brunocarreira.ddns.net']
  },
  build: {
    outDir: 'dist',
    // Sem sourcemaps em produção: o dist fica muito mais leve (importante no Pi).
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          firebase: ['firebase/app'],
          'firebase-admin': ['firebase/auth', 'firebase/firestore', 'firebase/storage'],
        },
      },
    },
  }
})
