import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Dev only: forward API calls to the Express server on :3000
    proxy: Object.fromEntries(
      ['/users', '/posts', '/login', '/logout', '/profile'].map((p) => [p, 'http://localhost:3000'])
    ),
  },
  build: {
    outDir: 'dist',
    sourcemap: false, // don't publish source maps of the app to every visitor
  },
});
