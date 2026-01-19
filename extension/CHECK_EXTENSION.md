# How to Verify Extension is Working

## Step 1: Check Console Messages

1. Open Gmail: https://mail.google.com
2. Press **F12** to open Developer Tools
3. Go to **Console** tab
4. Look for messages starting with `[Phishing Detector]`

**You should see:**
- `[Phishing Detector] Content script loaded`
- `[Phishing Detector] Initializing...`
- `[Phishing Detector] UI components created`
- `[Phishing Detector] Showing test badge...` (after 1 second)

## Step 2: Check for Badge

After opening an email, look for a **colored badge** in the **top-right corner** of the page.

The badge should show:
- **Green** = Low Risk
- **Orange** = Medium Risk  
- **Red** = High Risk

## Step 3: Check Service Worker

1. Go to `chrome://extensions/`
2. Find "Phishing Email Detector"
3. Click **"service worker"** link (or "Inspect views: service worker")
4. Look for `[Phishing Detector Background]` messages

## Step 4: Verify Files

Check that these files exist in `extension/dist/`:
- ✅ `manifest.json`
- ✅ `background.js`
- ✅ `content.js` (should NOT start with `import`)
- ❌ `chunks/` folder should be empty or not needed

## About the Error You're Seeing

The error:
```
contentScript.bundle.js:1 GET chrome-extension://.../userReportLinkedCandidate.json net::ERR_FILE_NOT_FOUND
```

**This is NOT from our extension!** 

This error is from:
- Gmail's own code, OR
- Another extension you have installed

Our extension files are:
- `content.js` (not `contentScript.bundle.js`)
- `background.js`

## If Extension Still Not Working

1. **Check if content script loaded:**
   - Look for `[Phishing Detector]` messages in console
   - If NO messages → Content script not loading

2. **Check for JavaScript errors:**
   - Red errors in console?
   - Check both page console AND service worker console

3. **Verify extension is enabled:**
   - Go to `chrome://extensions/`
   - Make sure toggle is ON for "Phishing Email Detector"

4. **Try reloading:**
   - Click reload button in `chrome://extensions/`
   - Hard refresh Gmail: `Ctrl+Shift+R`

5. **Check manifest.json:**
   - Open `extension/dist/manifest.json`
   - Verify `content_scripts[0].js` is `["content.js"]` (not chunks)

## Quick Test

Run this in Gmail console (F12):
```javascript
// Check if badge exists
document.getElementById('phishing-detector-badge')

// Check if content script loaded
console.log('[Phishing Detector] test')
```

If badge exists but is hidden, check:
```javascript
const badge = document.getElementById('phishing-detector-badge');
console.log('Badge display:', badge?.style.display);
console.log('Badge exists:', !!badge);
```
