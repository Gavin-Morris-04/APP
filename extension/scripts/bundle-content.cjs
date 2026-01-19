/**
 * Post-build script to bundle content.js chunks into a single file
 * This ensures content.js has no external dependencies and avoids CSP issues
 */

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const contentFile = path.join(distDir, 'content.js');

if (!fs.existsSync(contentFile)) {
  console.log('content.js not found, skipping bundle step');
  process.exit(0);
}

let content = fs.readFileSync(contentFile, 'utf-8');

console.log('Reading content.js, first 100 chars:', content.substring(0, 100));

// Find all chunk imports - handle minified format: import{c as k}from"./chunks/..."
// Match: import (no spaces) {anything} (no spaces) from (no spaces) "./chunks/anything.js"
// This is the most aggressive pattern to catch minified imports
const importPattern = /import\s*(\{[^}]+\}|[^{'"\s,]+)\s*from\s*['"](\.\/)?chunks\/[^'"]+['"]/g;

// Also try a super simple pattern that just looks for "import" followed by "chunks/"
const simplePattern = /import[^'"]*['"](\.\/)?chunks\/[^'"]+['"]/g;

const imports = [];
const seenChunks = new Set();
let match;

// Reset regex
importPattern.lastIndex = 0;

while ((match = importPattern.exec(content)) !== null) {
  // Extract the chunk path (match[2] is the ./ prefix if present, match[0] contains full match)
  const fullMatch = match[0];
  const pathMatch = fullMatch.match(/['"](\.\/)?chunks\/[^'"]+['"]/);
  
  if (pathMatch) {
    let chunkPath = pathMatch[0].replace(/['"]/g, ''); // Remove quotes
    // Ensure it starts with ./
    if (!chunkPath.startsWith('./')) {
      chunkPath = './' + chunkPath;
    }
    
    if (!seenChunks.has(chunkPath)) {
      imports.push({
        importSpec: match[1].trim(),
        chunkPath: chunkPath,
      });
      seenChunks.add(chunkPath);
      console.log(`Found import: ${match[1]} from ${chunkPath}`);
    }
  }
}

// Fallback: try simpler patterns
if (imports.length === 0 && content.includes('chunks/')) {
  console.log('Trying fallback patterns...');
  
  // Pattern 1: import...from"./chunks/...
  const fallbackPattern1 = /import[^'"]*from[^'"]*['"](\.\/)?chunks\/[^'"]+['"]/g;
  fallbackPattern1.lastIndex = 0;
  
  while ((match = fallbackPattern1.exec(content)) !== null) {
    const pathMatch = match[0].match(/['"](\.\/)?chunks\/[^'"]+['"]/);
    if (pathMatch) {
      let chunkPath = pathMatch[0].replace(/['"]/g, '');
      if (!chunkPath.startsWith('./')) {
        chunkPath = './' + chunkPath;
      }
      if (!seenChunks.has(chunkPath)) {
        imports.push({
          importSpec: '*',
          chunkPath: chunkPath,
        });
        seenChunks.add(chunkPath);
        console.log(`Found import (fallback 1): from ${chunkPath}`);
      }
    }
  }
  
  // Pattern 2: Just look for import...chunks/... anywhere
  if (imports.length === 0) {
    const fallbackPattern2 = /import[^'"]*['"](\.\/)?chunks\/[^'"]+['"]/g;
    fallbackPattern2.lastIndex = 0;
    
    while ((match = fallbackPattern2.exec(content)) !== null) {
      const pathMatch = match[0].match(/['"](\.\/)?chunks\/[^'"]+['"]/);
      if (pathMatch) {
        let chunkPath = pathMatch[0].replace(/['"]/g, '');
        if (!chunkPath.startsWith('./')) {
          chunkPath = './' + chunkPath;
        }
        if (!seenChunks.has(chunkPath)) {
          imports.push({
            importSpec: '*',
            chunkPath: chunkPath,
          });
          seenChunks.add(chunkPath);
          console.log(`Found import (fallback 2): from ${chunkPath}`);
        }
      }
    }
  }
}

console.log(`Found ${imports.length} import statement(s):`, imports.map(i => i.chunkPath));

if (imports.length === 0) {
  console.log('No chunks to inline - content.js is already bundled');
  process.exit(0);
}

console.log(`Inlining ${imports.length} chunk(s) into content.js`);

// Inline chunks in reverse order (dependencies first)
const chunksToInline = [];

for (const { importSpec, chunkPath } of imports) {
  const fullChunkPath = path.join(distDir, chunkPath);
  
  if (!fs.existsSync(fullChunkPath)) {
    console.warn(`Chunk not found: ${chunkPath}`);
    continue;
  }
  
  let chunkContent = fs.readFileSync(fullChunkPath, 'utf-8');
  
  // Remove export statements - we're inlining the code directly
  // Keep the actual code but remove export keywords
  chunkContent = chunkContent.replace(/export\s+\{([^}]+)\}\s*;?/g, (match, exports) => {
    // Remove export but keep the code - variables/functions are still defined
    return '';
  });
  
  // Handle default exports
  chunkContent = chunkContent.replace(/export\s+default\s+/g, 'const __defaultExport = ');
  
  // Remove other export forms but keep the declarations
  chunkContent = chunkContent.replace(/export\s+(const|let|var|function|class|async\s+function)\s+/g, '$1 ');
  
  chunksToInline.push({ importSpec, chunkPath, chunkContent });
}

// Build the final content: chunks first, then main content with imports removed
let bundledContent = '';

// Add all chunks first
for (const { chunkContent } of chunksToInline) {
  bundledContent += chunkContent + '\n\n';
}

// Remove all import statements from the main content (handle minified too)
for (const { importSpec, chunkPath } of imports) {
  // Escape special regex characters
  const escapedSpec = importSpec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedPath = chunkPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  
  // Try multiple patterns to catch all variations (formatted and minified)
  const patterns = [
    // Formatted: import {x} from "chunks/..."
    new RegExp(`import\\s+${escapedSpec}\\s+from\\s+['"]${escapedPath}['"];?\\s*\\n?`, 'g'),
    // Minified: import{x}from"chunks/..." (no spaces)
    new RegExp(`import\\s*${escapedSpec}\\s*from\\s*['"]${escapedPath}['"];?\\s*\\n?`, 'g'),
    // Any import from this chunk path (catch-all)
    new RegExp(`import\\s*[^'"]+\\s*from\\s*['"]${escapedPath}['"];?\\s*\\n?`, 'g'),
  ];
  
  for (const pattern of patterns) {
    content = content.replace(pattern, '');
  }
}

// Also remove any remaining import statements that reference chunks (formatted and minified)
// Be very aggressive - remove ANY import that mentions chunks/
content = content.replace(/import\s+[^'"]+\s+from\s+['"]chunks\/[^'"]+['"];?\s*\n?/g, '');
content = content.replace(/import\s*[^'"]+\s*from\s*['"]chunks\/[^'"]+['"];?\s*\n?/g, '');
content = content.replace(/import[^'"]*from[^'"]*['"]chunks\/[^'"]+['"];?\s*\n?/g, '');
content = content.replace(/import[^'"]*['"]chunks\/[^'"]+['"];?\s*\n?/g, '');

// Final check - if content still starts with import and mentions chunks, remove the first line
if (content.trim().startsWith('import') && content.includes('chunks/')) {
  const firstLineEnd = content.indexOf('\n');
  if (firstLineEnd > 0 && content.substring(0, firstLineEnd).includes('chunks/')) {
    console.log('Removing first line that contains import from chunks');
    content = content.substring(firstLineEnd + 1);
  }
}

// Combine chunks + main content
bundledContent += content;

// Clean up any remaining export statements
bundledContent = bundledContent.replace(/export\s+\{[^}]+\}\s*;?/g, '');

// Write the bundled content
fs.writeFileSync(contentFile, bundledContent);
console.log('Successfully inlined chunks into content.js');

// Verify no import statements remain
const finalCheck = fs.readFileSync(contentFile, 'utf-8');
if (finalCheck.match(/^import/)) {
  console.error('ERROR: content.js still starts with import statement!');
  // Remove first line if it's an import
  const lines = finalCheck.split('\n');
  if (lines[0].includes('import') && lines[0].includes('chunks/')) {
    const cleaned = lines.slice(1).join('\n');
    fs.writeFileSync(contentFile, cleaned);
    console.log('Removed import statement from first line');
  }
}

// Update manifest to remove chunk references
const manifestPath = path.join(distDir, 'manifest.json');
if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  if (manifest.content_scripts && manifest.content_scripts[0]) {
    manifest.content_scripts[0].js = ['content.js'];
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    console.log('Updated manifest.json to remove chunk references');
  }
}

// Delete chunks folder since we don't need it anymore
const chunksDir = path.join(distDir, 'chunks');
if (fs.existsSync(chunksDir)) {
  console.log('Removing chunks folder...');
  const chunkFiles = fs.readdirSync(chunksDir);
  chunkFiles.forEach(file => {
    fs.unlinkSync(path.join(chunksDir, file));
  });
  fs.rmdirSync(chunksDir);
  console.log('Chunks folder removed');
}
