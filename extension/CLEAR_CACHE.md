# Clear Chrome Cache and Reload Extension

## The Problem
Chrome is loading a cached version of `content.js` that still has import statements, even though the file on disk is clean.

## Solution: Force Chrome to Reload

### Step 1: Remove Extension Completely
1. Go to `chrome://extensions/`
2. Find "Phishing Email Detector"
3. Click **"Remove"** (trash icon)
4. Confirm removal

### Step 2: Clear Browser Cache (Optional but Recommended)
1. Press `Ctrl+Shift+Delete` (Windows) or `Cmd+Shift+Delete` (Mac)
2. Select "Cached images and files"
3. Time range: "All time"
4. Click "Clear data"

### Step 3: Reload Extension
1. Go to `chrome://extensions/`
2. Enable **"Developer mode"** (toggle in top-right)
3. Click **"Load unpacked"**
4. Select the `extension/dist` folder
5. Make sure it's **ENABLED**

### Step 4: Hard Refresh Gmail
1. Go to Gmail: https://mail.google.com
2. Press `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
3. This forces a hard refresh

### Step 5: Verify
1. Press F12 → Console tab
2. Look for `[Phishing Detector] Content script loaded`
3. Open an email
4. Badge should appear

## Alternative: Check What Chrome is Loading

1. In Gmail, press F12 → **Sources** tab
2. Look for: `chrome-extension://[your-id]/content.js`
3. Click on `content.js` to view what Chrome loaded
4. Check the **first line** - does it start with `import`?
   - If YES → Chrome is loading cached version
   - If NO → File is correct, check for other errors

## If Still Not Working

Try this in Gmail console:
```javascript
// Check what's actually loaded
fetch(chrome.runtime.getURL('content.js'))
  .then(r => r.text())
  .then(text => {
    console.log('First 200 chars:', text.substring(0, 200));
    if (text.startsWith('import')) {
      console.error('ERROR: File still has import statement!');
    } else {
      console.log('OK: File looks clean');
    }
  });
```

This will show you what Chrome actually loaded.
