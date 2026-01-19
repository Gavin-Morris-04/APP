# Fix: Content Script Not Loading

## The Problem
- No `[Phishing Detector]` console messages
- Badge element doesn't exist
- Content script not executing

## Solution Steps

### 1. Verify Extension is Loaded Correctly

1. Go to `chrome://extensions/`
2. Find "Phishing Email Detector"
3. Make sure it's **ENABLED** (toggle should be blue/on)
4. Check for **errors** (red text)
5. Click **"Reload"** button (circular arrow icon)

### 2. Check Service Worker

1. In `chrome://extensions/`, find your extension
2. Click **"service worker"** link (or "Inspect views: service worker")
3. Check the console for errors
4. Look for `[Phishing Detector Background]` messages

### 3. Verify Content Script Injection

1. Go to Gmail: https://mail.google.com
2. Press **F12** → **Sources** tab
3. Look for your extension in the left sidebar
4. Expand: `chrome-extension://[your-extension-id]/content.js`
5. If you see `content.js`, the script is loaded
6. If you DON'T see it, the script isn't being injected

### 4. Check for JavaScript Errors

1. In Gmail, press **F12** → **Console** tab
2. Look for **red errors**
3. Filter by "Errors" (click the filter icon)
4. Check if any errors mention "content.js" or your extension

### 5. Manual Test - Inject Script Manually

In Gmail console (F12), try running:
```javascript
// Check if chrome.runtime is available
console.log('chrome.runtime:', typeof chrome.runtime);

// Check extension ID
chrome.runtime.id
```

### 6. Rebuild and Reload

1. **Rebuild:**
   ```bash
   cd extension
   npm run build
   ```

2. **Reload extension:**
   - Go to `chrome://extensions/`
   - Click reload on your extension

3. **Hard refresh Gmail:**
   - Press `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)

### 7. Check Extension Permissions

1. Go to `chrome://extensions/`
2. Click **"Details"** on your extension
3. Scroll to **"Site access"**
4. Make sure it says **"On all sites"** or includes Gmail

### 8. Verify Manifest

Open `extension/dist/manifest.json` and verify:
- `content_scripts[0].matches` includes `https://mail.google.com/*`
- `content_scripts[0].js` is `["content.js"]` (not chunks)

### Common Issues

#### Extension Not Enabled
- **Fix:** Enable the toggle in `chrome://extensions/`

#### Content Script Not Injecting
- **Fix:** Reload extension, hard refresh Gmail

#### JavaScript Error Preventing Execution
- **Fix:** Check console for errors, fix the error

#### Wrong Extension Folder Loaded
- **Fix:** Make sure you're loading `extension/dist` folder, not `extension` folder

#### Content Script File Missing
- **Fix:** Rebuild with `npm run build`
