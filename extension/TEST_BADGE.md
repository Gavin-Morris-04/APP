# Test Badge Visibility

## Quick Test in Gmail Console

Open Gmail, press F12, go to Console tab, and run these commands:

### 1. Check if content script loaded:
```javascript
// Look for badge element
document.getElementById('phishing-detector-badge')
```

**Expected:** Should return the badge element (not null)

### 2. Check badge visibility:
```javascript
const badge = document.getElementById('phishing-detector-badge');
if (badge) {
  console.log('Badge found!');
  console.log('Display:', badge.style.display);
  console.log('Z-index:', badge.style.zIndex);
  console.log('Position:', badge.style.position);
  console.log('Top:', badge.style.top);
  console.log('Right:', badge.style.right);
  
  // Force show it
  badge.style.display = 'block';
  badge.style.background = '#f44336';
  badge.style.color = 'white';
  badge.textContent = 'TEST BADGE';
} else {
  console.log('Badge NOT found - content script may not have loaded');
}
```

### 3. Check for console messages:
Look for these messages in the console:
- `[Phishing Detector] Content script loaded`
- `[Phishing Detector] Initializing...`
- `[Phishing Detector] UI components created`
- `[Phishing Detector] Analyzing current email...`

### 4. Check if email extraction works:
```javascript
// Test Gmail selectors manually
document.querySelector('h2.hP')  // Subject
document.querySelector('div.a3s')  // Email body
```

### 5. Force show badge (if it exists but hidden):
```javascript
const badge = document.getElementById('phishing-detector-badge');
if (badge) {
  badge.style.display = 'block';
  badge.style.background = '#4caf50';
  badge.style.color = 'white';
  badge.style.zIndex = '999999';
  badge.textContent = 'Low Risk (0)';
  console.log('Badge forced to show');
}
```

## Common Issues

### No console messages at all
- Content script not loading
- Check extension is enabled
- Check for errors in extension service worker

### Badge exists but display: none
- Email extraction failing
- Badge is hidden because no email was found
- Check console for "[Phishing Detector] No email extracted"

### Badge doesn't exist
- Content script didn't initialize
- Check for JavaScript errors
- Verify document.body exists when script runs
