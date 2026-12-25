import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Sends /api/... to the backend, without the /api.
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        rewrite: (path) => path.replace('/api', ''),
        // When the backend stops, close the live streams too, so pages reconnect.
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes, _request, response) => {
            proxyRes.on('close', () => {
              if (!proxyRes.complete) response.destroy();
            });
          });
        },
      },
    },
  },
});
