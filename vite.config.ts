import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { resolve } from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [preact()],
  build: {
    lib: {
      entry: ['lib/task-manager/TaskManager.tsx'].map((path) =>
        resolve(__dirname, path),
      ),
      formats: ['cjs'],
    },
    rollupOptions: {
      external: ['obsidian'],
      output: {
        entryFileNames: '[name].js',
        format: 'cjs',
        // inlineDynamicImports: true,
      },
      plugins: [
        {
          name: 'custom-output',
          generateBundle(options, bundle) {
            for (const fileName in bundle) {
              if (bundle[fileName].type === 'chunk') {
                const code = bundle[fileName].code;
                bundle[fileName].code =
                  `if (typeof exports === "undefined") exports={};${code.trim()}return exports;`;
              }
            }
          },
        },
      ],
    },
  },
});
