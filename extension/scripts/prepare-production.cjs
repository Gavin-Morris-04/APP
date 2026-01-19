/**
 * Prepare extension for production deployment
 * - Removes debug console.log statements (optional)
 * - Validates build
 * - Creates clean package
 */

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');

console.log('🚀 Preparing for production deployment...\n');

// Read settings
const removeConsoleLogs = process.env.REMOVE_CONSOLE === 'true';

if (removeConsoleLogs) {
  console.log('⚠️  Removing console.log statements...');
  
  const contentFile = path.join(distDir, 'content.js');
  if (fs.existsSync(contentFile)) {
    let content = fs.readFileSync(contentFile, 'utf-8');
    // Remove console.log but keep console.error
    content = content.replace(/console\.log\([^)]*\);?\s*/g, '');
    fs.writeFileSync(contentFile, content);
    console.log('✅ Removed console.log from content.js');
  }
  
  const backgroundFile = path.join(distDir, 'background.js');
  if (fs.existsSync(backgroundFile)) {
    let content = fs.readFileSync(backgroundFile, 'utf-8');
    content = content.replace(/console\.log\([^)]*\);?\s*/g, '');
    fs.writeFileSync(backgroundFile, content);
    console.log('✅ Removed console.log from background.js');
  }
} else {
  console.log('ℹ️  Keeping console.log statements (set REMOVE_CONSOLE=true to remove)');
}

// Validate
console.log('\n🔍 Validating build...');
require('./validate-build.cjs');

console.log('\n✅ Production build ready!');
