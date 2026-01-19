# Deployment Guide

## Production Build Process

### 1. Build for Production

```bash
cd extension
npm run build
```

This will:
- Run Vite build
- Bundle content script (remove chunk imports)
- Validate build output
- Check for common issues

### 2. Validate Build

```bash
npm run validate
```

Checks:
- All required files exist
- No chunk imports in content.js
- Manifest.json is correct
- File sizes are reasonable

### 3. Create Distribution Package

```bash
npm run package
```

Creates:
- `package/` folder with clean files
- `phishing-detector-extension-v1.0.1.zip` for Chrome Web Store

## Chrome Web Store Submission

### Requirements Checklist

- [ ] **Manifest V3** ✅ (already using)
- [ ] **Privacy Policy** - Required for extensions that access user data
- [ ] **Icons** - Add 16x16, 48x48, 128x128 icons
- [ ] **Screenshots** - 1280x800 or 640x400
- [ ] **Description** - Clear description of functionality
- [ ] **Permissions justification** - Explain why each permission is needed

### Step-by-Step Submission

1. **Prepare Assets:**
   ```bash
   npm run package
   ```
   This creates the ZIP file ready for upload.

2. **Create Chrome Web Store Developer Account:**
   - Go to https://chrome.google.com/webstore/devconsole
   - Pay one-time $5 registration fee

3. **Upload Extension:**
   - Click "New Item"
   - Upload the ZIP file
   - Fill in store listing details

4. **Required Information:**
   - **Name:** Phishing Email Detector
   - **Description:** (see DESCRIPTION.md)
   - **Category:** Productivity or Security
   - **Language:** English
   - **Privacy Policy URL:** (you'll need to host this)

5. **Icons:**
   - Create icons in `extension/icons/` folder
   - Sizes: 16x16, 48x48, 128x128
   - Update manifest.json to reference them

6. **Screenshots:**
   - Show extension working on Gmail
   - Show the analysis panel
   - Show badge and risk indicators

## Distribution Options

### Option 1: Chrome Web Store (Recommended)
- **Pros:** Easy for users, automatic updates, trusted
- **Cons:** $5 fee, review process (1-3 days)
- **Best for:** Public distribution

### Option 2: Direct Distribution (Enterprise)
- **Pros:** No review, full control
- **Cons:** Users must enable Developer Mode, manual updates
- **Best for:** Internal/enterprise use

### Option 3: Edge Add-ons Store
- Similar to Chrome Web Store
- Free submission
- Works for Edge users

## Pre-Deployment Checklist

### Code Quality
- [ ] Remove all `console.log` statements (or use debug flag)
- [ ] Test on both Gmail and Outlook
- [ ] Test with various email types (phishing, legitimate, spam)
- [ ] Verify no sensitive data in code
- [ ] Check for hardcoded API URLs (should be configurable)

### Security
- [ ] Review permissions (minimize what's needed)
- [ ] Ensure redaction works before API calls
- [ ] Verify no data leaks to console
- [ ] Test CSP compliance

### Performance
- [ ] Content script loads quickly (< 100ms)
- [ ] Analysis completes in reasonable time (< 500ms)
- [ ] No memory leaks (test with many emails)
- [ ] Badge appears without lag

### User Experience
- [ ] Badge is visible but not intrusive
- [ ] Panel opens/closes smoothly
- [ ] Settings save correctly
- [ ] Error messages are user-friendly
- [ ] Works on different screen sizes

## Version Management

### Semantic Versioning
- **Major** (1.0.0): Breaking changes
- **Minor** (0.1.0): New features, backward compatible
- **Patch** (0.0.1): Bug fixes

### Update Process
1. Update version in:
   - `package.json`
   - `src/manifest.json`
2. Update `CHANGELOG.md`
3. Build: `npm run build`
4. Test thoroughly
5. Package: `npm run package`
6. Submit to store

## CI/CD Integration

### GitHub Actions Example

Create `.github/workflows/build.yml`:

```yaml
name: Build Extension

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: cd extension && npm install
      - run: cd extension && npm run build
      - run: cd extension && npm run validate
      - run: cd extension && npm run package
      - uses: actions/upload-artifact@v3
        with:
          name: extension-package
          path: extension/*.zip
```

## Privacy Policy Template

You'll need a privacy policy for Chrome Web Store. Key points:

1. **Data Collection:** Extension analyzes emails locally, no data sent to servers by default
2. **Optional API:** If ML API enabled, redacted data sent to user's own server
3. **Storage:** Uses chrome.storage.local (stays on device)
4. **No Tracking:** No analytics, no user tracking
5. **Open Source:** Code can be audited

## Support & Maintenance

### User Support
- Create GitHub issues for bug reports
- Provide clear troubleshooting guide
- Document known limitations

### Updates
- Monitor Gmail/Outlook DOM changes
- Update selectors as needed
- Keep dependencies updated
- Security patches as needed

## Monitoring (Future)

Consider adding (optional, user-enabled):
- Error reporting (Sentry, etc.)
- Usage analytics (privacy-respecting)
- Performance monitoring
