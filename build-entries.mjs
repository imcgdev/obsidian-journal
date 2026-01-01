#!/usr/bin/env node
import { build } from 'vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { cpSync, existsSync, mkdirSync } from 'fs';
import preact from '@preact/preset-vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Define your entry points here
const entryPoints = [
  'lib/task-manager/TaskManager.tsx',
  'lib/task-manager/TaskManagerMini.tsx',
  'lib/task-manager/ProcessingTaskManager.tsx',
  'lib/daily-habits/DailyHabits.tsx',
];

// Custom plugin to wrap exports
const customOutputPlugin = {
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
};

// Build each entry point individually
async function buildAll() {
  console.log('📁 Copying utility folder to dist...\n');

  // Copy the utility folder to dist first
  const utilitySource = resolve(__dirname, 'utility');
  const utilityDest = resolve(__dirname, 'dist');

  try {
    if (!existsSync(utilityDest)) {
      mkdirSync(utilityDest, { recursive: true });
    }
    cpSync(utilitySource, utilityDest, { recursive: true });
    console.log('✅ Utility folder copied to dist\n');
  } catch (error) {
    console.error('❌ Failed to copy utility folder:', error);
    process.exit(1);
  }

  console.log(`Building ${entryPoints.length} entry point(s)...\n`);

  for (const entry of entryPoints) {
    const entryPath = resolve(__dirname, entry);
    const entryName = entry.replace(/^lib\//, '').replace(/\.(tsx?|jsx?)$/, '');

    console.log(`📦 Building: ${entry}`);

    try {
      await build({
        configFile: false,
        plugins: [preact()],
        esbuild: {
          minifyIdentifiers: false,
        },
        build: {
          lib: {
            entry: entryPath,
            formats: ['cjs'],
            fileName: () => `${entryName}.js`,
          },
          rollupOptions: {
            external: ['obsidian'],
            output: {
              entryFileNames: '[name].js',
              format: 'cjs',
              inlineDynamicImports: true,
            },
            plugins: [customOutputPlugin],
          },
          emptyOutDir: false, // Don't clear dist between builds
        },
      });

      console.log(`✅ Successfully built: ${entry}\n`);
    } catch (error) {
      console.error(`❌ Failed to build ${entry}:`, error);
      process.exit(1);
    }
  }

  console.log('🎉 All builds completed successfully!');
}

// Run the build
buildAll().catch((error) => {
  console.error('Build failed:', error);
  process.exit(1);
});
