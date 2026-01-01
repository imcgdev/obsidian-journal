#!/usr/bin/env node

import { readFile, writeFile, readdir, mkdir } from 'fs/promises';
import { join, extname, basename } from 'path';

async function transformFile(filePath, outputDir) {
  console.log(`Processing file: ${filePath}`);

  // Read the compiled JSX file
  let code = await readFile(filePath, 'utf-8');
  console.log(`Original code length: ${code.length}`);

  if (code.trim().length === 0) {
    console.log('Warning: File is empty, skipping transformation');
    return;
  }

  // Transform local component imports to dc.require format
  // code = code.replace(
  //   /import\s*\{\s*([^}]+)\s*\}\s*from\s*["']\.\/([^"']+)["'];?\s*/g,
  //   (_match, imports, filePath) => {
  //     console.log('Transforming import:', imports, filePath);
  //     const importNames = imports.split(',').map((imp) => imp.trim());
  //     const requireStatements = importNames
  //       .map((importName) => {
  //         // Extract the component name without any renaming
  //         const componentName = importName.split(' as ')[0].trim();
  //         const alias = importName.split(' as ')[1]?.trim() || componentName;
  //         return `const { ${alias} } = await dc.require(dc.headerLink("Utility/Scripts/Datacore/${filePath}.md", "${componentName}"));`;
  //       })
  //       .join('\n  ');
  //     return `  ${requireStatements}\n`;
  //   },
  // );

  // Remove other import statements (e.g., external libraries)
  code = code.replace(/import\s+[^;]+;\s*/g, '');
  // First, handle variable renaming based on export aliases
  const exportMatch = code.match(/export\s*\{\s*([^}]+)\s*\}/);
  if (exportMatch) {
    const exportContent = exportMatch[1];
    const exports = exportContent.split(',').map((exp) => exp.trim());

    exports.forEach((exp) => {
      const parts = exp.split(' as ');
      if (parts.length === 2) {
        const originalName = parts[0].trim();
        const newName = parts[1].trim();

        console.log(`Renaming variable "${originalName}" to "${newName}"`);

        // Escape $ for regex if originalName is $
        const escapedOriginalName = originalName === '$' ? '\\$' : originalName;

        // Handle comma-separated declarations like "}, $ = "
        const beforeComma = code;
        code = code.replace(
          new RegExp(`(,\\s*)${escapedOriginalName}(\\s*=)`, 'g'),
          `$1${newName}$2`,
        );
        if (code !== beforeComma) {
          console.log(`Successfully replaced comma-separated declaration`);
        }

        // Handle regular declarations like "const $ = " or "var $ = "
        const beforeRegular = code;
        code = code.replace(
          new RegExp(`(^|[^\\w])${escapedOriginalName}(\\s*=)`, 'g'),
          `$1${newName}$2`,
        );
        if (code !== beforeRegular) {
          console.log(`Successfully replaced regular declaration`);
        }
      }
    });
  }

  // Transform exports to returns
  code = code.replace(
    /export\s*\{\s*([^}]+)\s*\}/g,
    (_match, exportContent) => {
      // Handle named exports like "v as Tasks" or just "Tasks"
      const exports = exportContent.split(',').map((exp) => exp.trim());
      const returnItems = [];

      exports.forEach((exp) => {
        const parts = exp.split(' as ');
        if (parts.length === 2) {
          // Variable was already renamed above, just return the new name
          returnItems.push(parts[1].trim());
        } else {
          returnItems.push(exp.trim());
        }
      });

      return `return {\n  ${returnItems.join(',\n  ')}\n}`;
    },
  );

  // Clean up whitespace
  code = code.replace(/\n\s*\n\s*\n/g, '\n\n');
  code = code.trim();

  // Get the file name without extension for the markdown header
  const fileName = basename(filePath, extname(filePath));

  // Wrap in markdown
  const markdownContent = `# ${fileName}
\`\`\`jsx
${code}
\`\`\``;

  // Ensure the output directory exists
  await mkdir(outputDir, { recursive: true });

  // Write the markdown file to the Scripts/Datacore directory
  const outputPath = join(outputDir, `${fileName}.md`);
  await writeFile(outputPath, markdownContent, 'utf-8');

  console.log(`Transformed ${filePath} -> ${outputPath}`);
  console.log(`Final code length: ${code.length}`);
  console.log('---');
}

async function main() {
  const distDir = './dist';
  const datacoreScriptsDir = join(distDir, 'Utility/Scripts/Datacore');

  try {
    // Read all files in the dist directory
    const files = await readdir(distDir);

    // Filter for JS files (not in subdirectories)
    const jsFiles = files.filter((file) => file.endsWith('.js'));

    if (jsFiles.length === 0) {
      console.log('No JS files found in dist directory');
      return;
    }

    console.log(`Found ${jsFiles.length} JS files to transform:`);
    jsFiles.forEach((file) => console.log(`  - ${file}`));
    console.log('');

    // Transform each file and place it in the Scripts/Datacore directory
    for (const file of jsFiles) {
      await transformFile(join(distDir, file), datacoreScriptsDir);
    }

    console.log('✅ Transformation complete!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();
