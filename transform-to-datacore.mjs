#!/usr/bin/env node

import { readFile, writeFile, readdir } from "fs/promises";
import { join, extname, basename } from "path";

async function transformFile(filePath) {
  console.log(`Processing file: ${filePath}`);

  // Read the compiled JSX file
  let code = await readFile(filePath, "utf-8");
  console.log(`Original code length: ${code.length}`);

  if (code.trim().length === 0) {
    console.log("Warning: File is empty, skipping transformation");
    return;
  }

  // Transform local component imports to dc.require format
  code = code.replace(
    /import\s*\{\s*([^}]+)\s*\}\s*from\s*["']\.\/([^"']+)["'];?\s*/g,
    (_match, imports, filePath) => {
      console.log("Transforming import:", imports, filePath);
      const importNames = imports.split(",").map((imp) => imp.trim());
      const requireStatements = importNames
        .map((importName) => {
          // Extract the component name without any renaming
          const componentName = importName.split(" as ")[0].trim();
          const alias = importName.split(" as ")[1]?.trim() || componentName;
          return `const { ${alias} } = await dc.require(dc.headerLink("Utility/Scripts/Datacore/${filePath}.md", "${componentName}"));`;
        })
        .join("\n  ");
      return `  ${requireStatements}\n`;
    }
  );

  // Remove other import statements (e.g., external libraries)
  code = code.replace(/import\s+[^;]+;\s*/g, "");

  // Transform exports to returns
  code = code.replace(
    /export\s*\{\s*([^}]+)\s*\}/g,
    (_match, exportContent) => {
      // Handle named exports like "$ as Tasks" or just "$"
      const exports = exportContent.split(",").map((exp) => exp.trim());
      const returnItems = exports.map((exp) => {
        const parts = exp.split(" as ");
        if (parts.length === 2) {
          // Handle "$ as Tasks" -> just return the original identifier
          return parts[0].trim();
        }
        return exp.trim();
      });
      return `return {\n  ${returnItems.join(",\n  ")}\n}`;
    }
  );

  // Clean up whitespace
  code = code.replace(/\n\s*\n\s*\n/g, "\n\n");
  code = code.trim();

  // Get the file name without extension for the markdown header
  const fileName = basename(filePath, extname(filePath));

  // Wrap in markdown
  const markdownContent = `# ${fileName}
\`\`\`jsx
${code}
\`\`\``;

  // Write the markdown file
  const outputPath = filePath.replace(/\.jsx$/, ".md");
  await writeFile(outputPath, markdownContent, "utf-8");

  console.log(`Transformed ${filePath} -> ${outputPath}`);
  console.log(`Final code length: ${code.length}`);
  console.log("---");
}

async function main() {
  const distDir = "./dist";

  try {
    // Read all files in the dist directory
    const files = await readdir(distDir);

    // Filter for JSX files
    const jsxFiles = files.filter((file) => file.endsWith(".jsx"));

    if (jsxFiles.length === 0) {
      console.log("No JSX files found in dist directory");
      return;
    }

    console.log(`Found ${jsxFiles.length} JSX files to transform:`);
    jsxFiles.forEach((file) => console.log(`  - ${file}`));
    console.log("");

    // Transform each file
    for (const file of jsxFiles) {
      await transformFile(join(distDir, file));
    }

    console.log("✅ Transformation complete!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

main();
