import { defineConfig } from 'vitest/config';
import { serviceWorker } from './scripts/sw-plugin.ts';

export default defineConfig({
  base: './',
  build: { outDir: 'docs', emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0, rolldownOptions: { output: { entryFileNames: 'a/[name]-[hash].js', chunkFileNames: 'a/[name]-[hash].js', assetFileNames: 'a/[name]-[hash][extname]' } } },
  worker: { format: 'es', rolldownOptions: { output: { entryFileNames: 'a/[name]-[hash].js', assetFileNames: 'a/[name]-[hash][extname]' } } },
  plugins: [serviceWorker()],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
