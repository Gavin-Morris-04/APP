# Quick Start Guide

## 1. Build the Extension

```bash
cd extension
npm install
npm run build
```

This creates the `dist/` folder with the compiled extension.

## 2. Load Extension in Chrome/Edge

1. Open Chrome/Edge
2. Navigate to `chrome://extensions/` (or `edge://extensions/`)
3. Enable "Developer mode" (toggle in top-right)
4. Click "Load unpacked"
5. Select the `extension/dist` folder

## 3. Test on Gmail/Outlook

1. Open Gmail: https://mail.google.com
2. Open any email
3. Look for the risk badge in the top-right corner
4. Click the badge to see detailed analysis

## 4. (Optional) Start ML API Server

```bash
cd server
pip install -r requirements.txt
python app.py
```

Then enable API in extension settings (click badge → Settings → Enable ML API).

## 5. Test Demo Page

1. After building, the demo page is at `extension/dist/demo/demo.html`
2. Open it in your browser (you may need to load it as a file:// URL or serve it)
3. Paste email text and click "Analyze Email"

## Troubleshooting

- **Badge not appearing?** Wait a few seconds after opening email, or refresh the page
- **Build errors?** Make sure Node.js 18+ is installed: `node --version`
- **API not working?** Check server is running: `curl http://localhost:8000/health`
