import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync, mkdirSync } from 'fs';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Disable code splitting warnings and ensure CSP-compliant output
    rollupOptions: {
      input: {
        background: resolve(__dirname, 'src/background/background.ts'),
        content: resolve(__dirname, 'src/content/content.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        format: 'es',
        // Ensure no eval-like code is generated
        generatedCode: {
          constBindings: true,
        },
      },
      // Externalize nothing - bundle everything
      external: [],
    },
  },
  plugins: [
    {
      name: 'copy-manifest',
      closeBundle() {
        // Copy manifest.json to dist
        copyFileSync('src/manifest.json', 'dist/manifest.json');
        // Copy demo HTML
        mkdirSync('dist/demo', { recursive: true });
        copyFileSync('src/demo/demo.html', 'dist/demo/demo.html');
      },
    },
  ],
});
