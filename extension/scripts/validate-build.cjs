/**
 * Validate build output for production readiness
 */

const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');

console.log('🔍 Validating build...\n');

let errors = [];
let warnings = [];

// Check required files
const requiredFiles = ['manifest.json', 'background.js', 'content.js'];
requiredFiles.forEach(file => {
  const filePath = path.join(distDir, file);
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing required file: ${file}`);
  }
});

// Validate manifest.json
const manifestPath = path.join(distDir, 'manifest.json');
if (fs.existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    
    // Check version
    if (!manifest.version || manifest.version === '0.0.0') {
      warnings.push('Manifest version is 0.0.0 or missing');
    }
    
    // Check content scripts
    if (manifest.content_scripts && manifest.content_scripts[0]) {
      const jsFiles = manifest.content_scripts[0].js || [];
      if (jsFiles.some(f => f.includes('chunks/'))) {
        errors.push('manifest.json references chunk files - content script should be bundled');
      }
      if (!jsFiles.includes('content.js')) {
        errors.push('manifest.json content_scripts missing content.js');
      }
    }
    
    // Check permissions
    if (!manifest.permissions || manifest.permissions.length === 0) {
      warnings.push('No permissions declared in manifest');
    }
    
    // Check host_permissions
    const requiredHosts = [
      'https://mail.google.com/*',
      'https://outlook.office.com/*',
      'https://outlook.live.com/*'
    ];
    const hosts = manifest.host_permissions || [];
    requiredHosts.forEach(host => {
      if (!hosts.includes(host)) {
        errors.push(`Missing host_permission: ${host}`);
      }
    });
  } catch (e) {
    errors.push(`Invalid manifest.json: ${e.message}`);
  }
}

// Validate content.js
const contentPath = path.join(distDir, 'content.js');
if (fs.existsSync(contentPath)) {
  const content = fs.readFileSync(contentPath, 'utf-8');
  
  // Check for imports
  if (content.match(/^import\s+.*from\s+['"]chunks\//)) {
    errors.push('content.js starts with import statement - should be bundled');
  }
  
  // Check for console.log (warn in production)
  const consoleLogCount = (content.match(/console\.log/g) || []).length;
  if (consoleLogCount > 20) {
    warnings.push(`content.js has ${consoleLogCount} console.log statements - consider removing for production`);
  }
  
  // Check file size
  const sizeKB = fs.statSync(contentPath).size / 1024;
  if (sizeKB > 500) {
    warnings.push(`content.js is large (${sizeKB.toFixed(1)}KB) - consider code splitting`);
  }
}

// Validate background.js
const backgroundPath = path.join(distDir, 'background.js');
if (fs.existsSync(backgroundPath)) {
  const background = fs.readFileSync(backgroundPath, 'utf-8');
  
  // Check for imports from chunks
  if (background.match(/import\s+.*from\s+['"]chunks\//)) {
    warnings.push('background.js imports from chunks - ensure chunks are listed in manifest if needed');
  }
}

// Report results
console.log('Results:\n');

if (errors.length > 0) {
  console.error('❌ ERRORS:');
  errors.forEach(e => console.error(`   - ${e}`));
  console.log('');
}

if (warnings.length > 0) {
  console.warn('⚠️  WARNINGS:');
  warnings.forEach(w => console.warn(`   - ${w}`));
  console.log('');
}

if (errors.length === 0 && warnings.length === 0) {
  console.log('✅ Build validation passed!');
  process.exit(0);
} else if (errors.length === 0) {
  console.log('✅ Build is valid (with warnings)');
  process.exit(0);
} else {
  console.error('❌ Build validation failed!');
  process.exit(1);
}
