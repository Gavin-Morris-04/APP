# Debugging Guide

## Steps to Debug Extension Not Appearing

### 1. Rebuild the Extension

```bash
cd extension
npm run build
```

### 2. Reload Extension in Chrome

1. Go to `chrome://extensions/`
2. Find "Phishing Email Detector"
3. Click the **reload** button (circular arrow icon)
4. Make sure it's **enabled** (toggle should be on)

### 3. Open Gmail and Check Console

1. Open Gmail: https://mail.google.com
2. Open any email (click on an email to view it)
3. Press **F12** to open Developer Tools
4. Go to the **Console** tab
5. Look for messages starting with `[Phishing Detector]`

### 4. What to Look For

You should see messages like:
- `[Phishing Detector] Content script loaded`
- `[Phishing Detector] Initializing...`
- `[Phishing Detector] Extracting Gmail email...`
- `[Phishing Detector] Email extracted: {...}`

### 5. Common Issues

#### No console messages at all
- **Problem**: Content script not loading
- **Check**: 
  - Is extension enabled in `chrome://extensions/`?
  - Are there errors in the extension's service worker? (Click "service worker" link in extensions page)
  - Check `dist/manifest.json` - does it have the correct content_scripts configuration?

#### "Could not find Gmail body container"
- **Problem**: Gmail DOM selectors not matching
- **Solution**: Gmail may have updated their HTML structure. We need to update selectors.

#### "No email extracted"
- **Problem**: Email extraction failing
- **Check**: Are you actually viewing an email (not just the inbox list)?

#### Background script errors
- **Problem**: Service worker not responding
- **Check**: 
  - Click "service worker" link in `chrome://extensions/`
  - Look for errors in the service worker console

### 6. Test Email Extraction Manually

Open browser console on Gmail and run:

```javascript
// Test if selectors work
document.querySelector('h2.hP') // Should return subject element
document.querySelector('div.a3s') // Should return email body
```

### 7. Check Extension Files

Verify these files exist in `dist/`:
- `manifest.json`
- `background.js`
- `content.js`
- `chunks/` folder (if chunks were created)

### 8. Verify Manifest

Open `dist/manifest.json` and check:
- `content_scripts[0].matches` includes `https://mail.google.com/*`
- `content_scripts[0].js` includes `content.js` (or chunk files if any)

## Quick Test

1. Build: `npm run build`
2. Reload extension
3. Open Gmail
4. Open any email
5. Check console for `[Phishing Detector]` messages
6. Look for badge in top-right corner

If you see console messages but no badge, the UI injection might be failing. Check for errors related to `RiskBadge` or `AnalysisPanel`.
