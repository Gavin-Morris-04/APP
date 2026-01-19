/**
 * Production build script with validation and error checking
 */

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');

console.log('🔨 Building extension for production...\n');

// Step 1: Run Vite build
console.log('Step 1: Running Vite build...');
const { execSync } = require('child_process');
try {
  execSync('npx vite build', { stdio: 'inherit', cwd: __dirname });
  console.log('✅ Vite build completed\n');
} catch (error) {
  console.error('❌ Vite build failed');
  process.exit(1);
}

// Step 2: Bundle content script
console.log('Step 2: Bundling content script...');
try {
  require('./scripts/bundle-content.cjs');
  console.log('✅ Content script bundled\n');
} catch (error) {
  console.error('❌ Content script bundling failed:', error.message);
  process.exit(1);
}

// Step 3: Validate build output
console.log('Step 3: Validating build output...');
const requiredFiles = [
  'manifest.json',
  'background.js',
  'content.js',
];

let allValid = true;
for (const file of requiredFiles) {
  const filePath = path.join(distDir, file);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Missing required file: ${file}`);
    allValid = false;
  } else {
    console.log(`✅ ${file} exists`);
  }
}

// Check content.js doesn't have imports
const contentFile = path.join(distDir, 'content.js');
if (fs.existsSync(contentFile)) {
  const content = fs.readFileSync(contentFile, 'utf-8');
  if (content.match(/^import\s+.*from\s+['"]chunks\//)) {
    console.error('❌ content.js still contains chunk imports!');
    allValid = false;
  } else {
    console.log('✅ content.js is properly bundled (no imports)');
  }
}

// Check manifest.json
const manifestPath = path.join(distDir, 'manifest.json');
if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
  
  // Verify content_scripts doesn't reference chunks
  if (manifest.content_scripts && manifest.content_scripts[0]) {
    const jsFiles = manifest.content_scripts[0].js || [];
    const hasChunks = jsFiles.some(f => f.includes('chunks/'));
    if (hasChunks) {
      console.error('❌ manifest.json still references chunk files!');
      allValid = false;
    } else {
      console.log('✅ manifest.json is correct');
    }
  }
}

if (!allValid) {
  console.error('\n❌ Build validation failed!');
  process.exit(1);
}

console.log('\n✅ Build validation passed!');
console.log('\n📦 Extension ready for distribution');
console.log(`   Location: ${distDir}`);
console.log('\n📝 Next steps:');
console.log('   1. Test the extension in Chrome/Edge');
console.log('   2. Create a ZIP file for Chrome Web Store');
console.log('   3. Or distribute the dist/ folder directly');
