import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base 用相對路徑，GitHub Pages（/repo-name/）與 Vercel（/）都能直接用
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
});
