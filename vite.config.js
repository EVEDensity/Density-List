import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        index: fileURLToPath(new URL('./index.html', import.meta.url)),
        scene: fileURLToPath(new URL('./scene.html', import.meta.url)),
        challengeRules: fileURLToPath(new URL('./challenge-rules.html', import.meta.url)),
        challengeRulesEn: fileURLToPath(new URL('./challenge-rules.en.html', import.meta.url)),
      },
    },
  },
});
