# Troubleshooting Guide

## Extension Not Appearing on Gmail

### Step 1: Check if Content Script is Loading

1. **Open Gmail** (https://mail.google.com)
2. **Press F12** to open Developer Tools
3. Go to **Console** tab
4. Look for messages starting with `[Phishing Detector]`

**Expected messages:**
- `[Phishing Detector] Content script loaded`
- `[Phishing Detector] Initializing...`
- `[Phishing Detector] UI components created`

**If you see NO messages:**
- Content script is not loading
- Check extension is enabled in `chrome://extensions/`
- Check for errors in extension service worker
- Verify `dist/manifest.json` has correct `content_scripts` configuration

### Step 2: Check Service Worker (Background Script)

1. Go to `chrome://extensions/`
2. Find "Phishing Email Detector"
3. Click **"service worker"** link (or "Inspect views: service worker")
4. Check console for errors
5. Look for `[Phishing Detector Background]` messages

**If service worker has errors:**
- Check `dist/background.js` exists
- Check for import/module errors
- Verify all dependencies are bundled

### Step 3: Test Email Extraction

In Gmail console, run:
```javascript
// Test Gmail selectors
document.querySelector('h2.hP')  // Should return subject element
document.querySelector('div.a3s')  // Should return email body
```

**If selectors return null:**
- Gmail's HTML structure may have changed
- You might not be viewing an email (need to click on an email to open it)
- Try different Gmail view (try both classic and new Gmail)

### Step 4: Check Badge Element

In Gmail console, run:
```javascript
document.getElementById('phishing-detector-badge')
```

**If it returns null:**
- Badge wasn't created
- Check console for errors during badge creation
- Verify `document.body` exists when badge is created

**If it returns an element:**
- Check its `style.display` property
- Should be `'block'` when visible, `'none'` when hidden

### Step 5: Manual Test

1. Open Gmail
2. **Click on an email** to view it (don't just look at inbox)
3. Wait 2-3 seconds
4. Look for badge in **top-right corner**
5. Check console for `[Phishing Detector] Email extracted` message

### Common Issues

#### Issue: No console messages at all
**Solution:**
- Extension not loaded: Reload extension in `chrome://extensions/`
- Content script not injected: Check manifest.json `content_scripts.matches`
- JavaScript error preventing execution: Check for red errors in console

#### Issue: "Could not find Gmail body container"
**Solution:**
- Make sure you're **viewing an email** (click on it)
- Gmail may have updated HTML: Need to update selectors
- Try refreshing the page

#### Issue: Badge created but not visible
**Solution:**
- Badge might be hidden: Check `style.display` property
- Badge might be behind other elements: Check `z-index` (should be 999999)
- Badge might be off-screen: Check `top` and `right` CSS properties

#### Issue: Background script not responding
**Solution:**
- Check service worker console for errors
- Verify `chrome.runtime.sendMessage` is working
- Check if background script is receiving messages (look for `[Phishing Detector Background]` logs)

### Quick Fixes

1. **Rebuild extension:**
   ```bash
   cd extension
   npm run build
   ```

2. **Reload extension:**
   - Go to `chrome://extensions/`
   - Click reload button

3. **Clear browser cache:**
   - Hard refresh Gmail: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)

4. **Check extension permissions:**
   - Go to `chrome://extensions/`
   - Click "Details" on extension
   - Verify "Site access" includes Gmail

### Debug Mode

Debug mode is enabled by default. You should see detailed console logs:
- `[Phishing Detector]` - Content script logs
- `[Phishing Detector Background]` - Background script logs

If you don't see these logs, the scripts aren't running.

### Still Not Working?

1. **Check dist folder:**
   - Verify `dist/content.js` exists
   - Verify `dist/background.js` exists
   - Verify `dist/manifest.json` exists

2. **Check manifest.json:**
   ```json
   {
     "content_scripts": [{
       "matches": ["https://mail.google.com/*"],
       "js": ["content.js"]
     }]
   }
   ```

3. **Test in incognito:**
   - Extensions might be disabled
   - Some browser extensions conflict

4. **Check for JavaScript errors:**
   - Red errors in console
   - Check both page console and extension service worker console
