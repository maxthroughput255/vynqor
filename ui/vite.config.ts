import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  css: {
    preprocessorOptions: {
      scss: {
        loadPaths: [
          path.resolve(__dirname, 'node_modules'),
          path.resolve(__dirname, '../node_modules'),
        ],
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5022',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:5022',
        changeOrigin: true,
      },
      '/hubs': {
        target: 'http://localhost:5022',
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
