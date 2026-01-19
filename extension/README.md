# Phishing Email Detector Extension

Production-quality Chrome/Edge extension for detecting phishing emails in Gmail and Outlook Web.

## Quick Start

```bash
# Install dependencies
npm install

# Build extension
npm run build

# Validate build
npm run validate

# Create distribution package
npm run package
```

## Development

```bash
# Watch mode (auto-rebuild on changes)
npm run dev

# Production build
npm run build

# Validate build output
npm run validate
```

## Project Structure

```
extension/
├── src/              # Source code
│   ├── background/   # Service worker
│   ├── content/      # Content scripts
│   ├── ui/           # UI components
│   ├── shared/       # Shared modules
│   └── manifest.json
├── dist/             # Build output (load this in Chrome)
├── package/          # Distribution package
├── scripts/          # Build scripts
└── package.json
```

## Building for Production

### Standard Build
```bash
npm run build
```

This will:
1. Compile TypeScript with Vite
2. Bundle content script (remove chunk imports)
3. Validate build output
4. Check for common issues

### Production Build (Remove Console Logs)
```bash
REMOVE_CONSOLE=true node scripts/prepare-production.cjs
```

### Create Distribution Package
```bash
npm run package
```

Creates:
- `package/` folder with clean files
- `phishing-detector-extension-v[version].zip` for Chrome Web Store

## Loading Extension for Testing

1. Build: `npm run build`
2. Open Chrome: `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select `extension/dist` folder

## Deployment

See [DEPLOYMENT.md](../DEPLOYMENT.md) for detailed deployment instructions.

## Version Management

Update version in:
- `package.json` (version field)
- `src/manifest.json` (version field)

Then rebuild and package.

## Troubleshooting

### Build Issues
- Run `npm run validate` to check for issues
- Check `dist/` folder exists and has files
- Verify `content.js` doesn't start with `import`

### Extension Not Loading
- Check `chrome://extensions/` for errors
- Verify you're loading `dist/` folder (not `src/`)
- Reload extension after rebuilding

### Content Script Not Running
- Check browser console for errors
- Verify manifest.json has correct content_scripts
- Hard refresh Gmail (`Ctrl+Shift+R`)

## License

See LICENSE file for details.
