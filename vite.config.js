import { relative } from 'node:path';
import { mediaInfo, videoPattern } from './scripts/media-info.js';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: process.env.ARCHIVE_MEDIA === 'release' ? [{
    name: 'archive-release-media',
    apply: 'build',
    enforce: 'pre',
    async load(id) {
      if (!/\.(mp4|webm)(?:\?|$)/i.test(id)) return;
      const file = relative(process.cwd(), id.split('?')[0]).replaceAll('\\', '/');
      if (!videoPattern.test(file)) return;
      const { tag, name } = await mediaInfo(file);
      const repo = process.env.GITHUB_REPOSITORY;
      const revision = process.env.GITHUB_SHA;
      if (!repo || !revision) throw Error('Missing release repository or revision');
      const sources = {
        src: 'https://github.com/' + repo + '/releases/download/' + tag + '/' + name + '?download=1',
        backup: 'https://raw.githubusercontent.com/' + repo + '/' + revision + '/' + file,
      };
      return 'export default ' + JSON.stringify(sources);
    },
    generateBundle(_, bundle) {
      if (Object.keys(bundle).some(path => /\.(mp4|webm)$/i.test(path))) {
        throw Error('Video unexpectedly included in Pages build');
      }
    },
  }] : [],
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
        challengeRulesZh: fileURLToPath(new URL('./challenge-rules.zh.html', import.meta.url)),
        challengeRulesEn: fileURLToPath(new URL('./challenge-rules.en.html', import.meta.url)),
      },
    },
  },
});
