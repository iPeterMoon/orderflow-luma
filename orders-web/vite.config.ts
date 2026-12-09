import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// La API no tiene CORS: el dev server reenvía /api y /actuator al backend.
const API_TARGET = process.env.API_TARGET ?? 'http://localhost:8080';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    // Permite abrir el dev server desde un túnel de VS Code (Ports → Public).
    allowedHosts: ['.devtunnels.ms'],
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/actuator': { target: API_TARGET, changeOrigin: true },
    },
  },
  preview: {
    port: 3000,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/actuator': { target: API_TARGET, changeOrigin: true },
    },
  },
});
