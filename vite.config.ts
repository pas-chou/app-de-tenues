import { defineConfig } from 'vitest/config';
import { serviceWorker } from './scripts/sw-plugin.ts';

export default defineConfig({
  base: './',
  build: { outDir: 'docs', emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0 },
  worker: { format: 'es' },
  plugins: [serviceWorker()],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
