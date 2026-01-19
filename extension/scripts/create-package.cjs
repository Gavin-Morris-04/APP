/**
 * Create distribution package (ZIP file) for Chrome Web Store
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const distDir = path.join(__dirname, '..', 'dist');
const packageDir = path.join(__dirname, '..', 'package');

console.log('📦 Creating distribution package...\n');

// Read version from manifest
const manifestPath = path.join(distDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
const version = manifest.version || '1.0.0';

// Create package directory
if (fs.existsSync(packageDir)) {
  fs.rmSync(packageDir, { recursive: true });
}
fs.mkdirSync(packageDir, { recursive: true });

// Copy dist files to package
const filesToCopy = [
  'manifest.json',
  'background.js',
  'content.js',
];

filesToCopy.forEach(file => {
  const src = path.join(distDir, file);
  const dest = path.join(packageDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`✅ Copied ${file}`);
  }
});

// Copy demo folder if it exists
const demoSrc = path.join(distDir, 'demo');
const demoDest = path.join(packageDir, 'demo');
if (fs.existsSync(demoSrc)) {
  fs.cpSync(demoSrc, demoDest, { recursive: true });
  console.log('✅ Copied demo folder');
}

// Create ZIP file (requires 7zip or similar on Windows)
const zipName = `phishing-detector-extension-v${version}.zip`;
const zipPath = path.join(__dirname, '..', zipName);

try {
  // Try using PowerShell Compress-Archive (Windows)
  const packagePath = path.resolve(packageDir).replace(/\\/g, '/');
  execSync(`powershell Compress-Archive -Path "${packagePath}\\*" -DestinationPath "${zipPath}" -Force`, {
    stdio: 'inherit'
  });
  console.log(`\n✅ Created package: ${zipName}`);
  console.log(`   Location: ${zipPath}`);
} catch (error) {
  console.warn('\n⚠️  Could not create ZIP automatically');
  console.log('   Please manually create a ZIP file from the package/ folder');
  console.log(`   Recommended name: ${zipName}`);
}

console.log('\n📝 Package contents:');
console.log(`   - manifest.json`);
console.log(`   - background.js`);
console.log(`   - content.js`);
console.log(`   - demo/ (optional)`);

console.log('\n🚀 Ready for Chrome Web Store submission!');
