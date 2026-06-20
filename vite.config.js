import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 100% client-side. No backend, no proxy — tes données ne quittent jamais le navigateur.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
  },
});
