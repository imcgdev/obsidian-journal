import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [preact()],
  build: {
    lib: {
      entry: resolve(__dirname, 'lib/Tasks.tsx'),
      formats: ['es'],
    },
    rollupOptions: {
      external: ['obsidian'],
      output: {
        entryFileNames: '[name].js',
      },
    },
  },
});
