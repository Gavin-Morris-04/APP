# Phishing Email Detector - Chrome/Edge Extension

A production-quality MVP Chrome/Edge Manifest V3 web extension that detects likely phishing emails (including AI-generated spearphishing) inside Gmail and Outlook Web. The extension performs local heuristic analysis (stylometry + URL risk checks) and optionally calls a backend ML scoring API.

## Features

- **Local Analysis**: Stylometry features, URL risk analysis, and metadata heuristics run entirely locally
- **Privacy-First**: By default, all analysis happens locally. Optional API calls use redaction to mask sensitive data
- **Multi-Platform**: Works on Gmail (mail.google.com) and Outlook Web (outlook.office.com, outlook.live.com)
- **Explainable UI**: Shows risk score, reasons, link analysis, and suspicious sentence highlights
- **Optional ML Backend**: Feature-flagged API integration for additional ML-based scoring

## Project Structure

```
.
├── extension/           # Chrome/Edge extension (Manifest V3)
│   ├── src/
│   │   ├── background/  # Service worker for analysis coordination
│   │   ├── content/     # Content scripts for email extraction & UI
│   │   ├── ui/          # UI components (panel, badge)
│   │   ├── shared/      # Shared analysis modules
│   │   │   ├── text.ts          # Stylometry analysis
│   │   │   ├── phrases.ts       # Phrase lists
│   │   │   ├── url.ts           # URL risk analysis
│   │   │   ├── metadata.ts      # Metadata heuristics
│   │   │   ├── scoring.ts       # Score fusion
│   │   │   ├── redaction.ts     # Privacy redaction
│   │   │   └── report.ts        # Report generation
│   │   ├── demo/        # Demo page for testing
│   │   └── manifest.json
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── server/              # Optional FastAPI backend
│   ├── app.py
│   └── requirements.txt
└── README.md
```

## Installation & Setup

### Prerequisites

- Node.js 18+ and npm
- Python 3.8+ (for optional server)
- Chrome or Edge browser

### Extension Setup

1. **Install dependencies:**
   ```bash
   cd extension
   npm install
   ```

2. **Build the extension:**
   ```bash
   npm run build
   ```
   This creates a `dist/` folder with the compiled extension.

3. **Load the extension in Chrome/Edge:**
   - Open Chrome/Edge and navigate to `chrome://extensions/` (or `edge://extensions/`)
   - Enable "Developer mode" (toggle in top-right)
   - Click "Load unpacked"
   - Select the `extension/dist` folder

4. **Verify installation:**
   - You should see "Phishing Email Detector" in your extensions list
   - Navigate to Gmail or Outlook Web
   - Open an email - you should see a risk badge appear in the top-right corner

### Optional: ML API Server Setup

1. **Install Python dependencies:**
   ```bash
   cd server
   pip install -r requirements.txt
   ```

2. **Run the server:**
   ```bash
   python app.py
   ```
   Or with uvicorn directly:
   ```bash
   uvicorn app:app --host 0.0.0.0 --port 8000
   ```

3. **Enable API in extension:**
   - Open an email in Gmail/Outlook
   - Click the risk badge to open the panel
   - Scroll to Settings section
   - Check "Enable ML API"
   - Enter API URL (default: `http://localhost:8000`)
   - Click outside to save

## Usage

### Basic Usage

1. **Open Gmail or Outlook Web** in your browser
2. **Open an email** - the extension automatically detects and analyzes it
3. **View risk badge** - a colored badge appears in the top-right showing risk level (Low/Medium/High) and score
4. **Click the badge** to open the detailed analysis panel showing:
   - Final risk score (0-100) and label
   - Top reasons for the risk assessment
   - Link analysis table with risk signals per link
   - Suspicious sentence highlights
   - Action buttons (Mark Safe, Report Suspicious, Copy Report)

### Demo Mode

For testing without Gmail/Outlook:

1. After building, open `extension/dist/demo/demo.html` in your browser
2. Paste email subject and body text
3. Click "Analyze Email" to see results

## How It Works

### Analysis Pipeline

1. **Email Extraction** (Content Script):
   - Detects when an email is opened using MutationObserver and URL change detection
   - Extracts subject, sender, body text, and links from DOM
   - Handles Gmail and Outlook's dynamic SPA navigation

2. **Local Analysis** (Background Service Worker):
   - **Stylometry**: Analyzes text features (urgency phrases, credential requests, link density, punctuation patterns, etc.)
   - **URL Risk**: Checks for lookalike domains, suspicious TLDs, URL shorteners, punycode, etc.
   - **Metadata**: Detects first-time senders and reply-to mismatches

3. **Optional ML API** (if enabled):
   - Redacts sensitive data (emails, phones, addresses, URLs)
   - Sends redacted content to backend API
   - Receives ML score and additional highlights

4. **Score Fusion**:
   - Combines sub-scores with weights:
     - URL Risk: 45%
     - Stylometry: 30%
     - Metadata: 15%
     - ML Score: 10% (if enabled)
   - Maps to 0-100 scale and risk labels:
     - 0-29: Low
     - 30-64: Medium
     - 65-100: High

5. **UI Display**:
   - Updates badge and panel with results
   - Highlights suspicious sentences
   - Provides explainable reasons

### Stylometry Features

- Token/word counts and type-token ratio
- Sentence length statistics
- Punctuation patterns
- Uppercase/digit ratios
- Link density
- Urgency/credential/financial phrase detection
- Imperative verb detection

### URL Risk Signals

- Punycode detection (xn--)
- Suspicious TLDs (.tk, .ml, .ga, etc.)
- URL shorteners (bit.ly, tinyurl, etc.)
- IP address URLs
- Lookalike domain detection (Levenshtein distance + visual similarity)
- Display text vs href mismatch
- Excessive subdomain depth

### Privacy & Security

- **Local-first**: All analysis runs locally by default
- **Redaction**: Before API calls, sensitive data is masked:
  - Email addresses → `[EMAIL]`
  - Phone numbers → `[PHONE]`
  - Long numbers → `[NUMBER]`
  - URLs → `[URL]`
  - Addresses → `[ADDRESS]`
- **No logging**: Raw email content is not logged to console in production
- **Storage**: Uses `chrome.storage.local` for settings and known senders (hashed)

## Development

### Building

```bash
cd extension
npm run build        # Production build
npm run dev          # Watch mode for development
```

### Testing

1. **Load unpacked extension** in Chrome/Edge developer mode
2. **Test on Gmail/Outlook** by opening various emails
3. **Use demo page** for quick testing without email clients
4. **Check console** (if debug mode enabled) for analysis details

### Debug Mode

Enable debug mode in extension settings to see:
- Detailed feature extraction
- Sub-scores breakdown
- API request/response logs

## API Endpoint

### POST /score_email

Request:
```json
{
  "subject": "Urgent: Verify your account",
  "body_redacted": "[EMAIL] needs to verify...",
  "links": [
    {"text": "Click here", "href": "https://paypaI.com/verify"}
  ],
  "stylometry": {
    "urgencyPhraseCount": 2,
    "credentialPhraseCount": 1,
    "linkDensity": 0.15
  },
  "metadata": {
    "isFirstTimeSender": true
  }
}
```

Response:
```json
{
  "ml_score": 0.65,
  "phishing_score": 0.65,
  "reasons": [
    "Contains 2 urgency phrase(s)",
    "Link domain looks like paypal.com"
  ],
  "highlights": [
    {"sentence": "Urgent: Verify your account now!", "score": 0.7}
  ]
}
```

## Limitations & Future Improvements

### Current Limitations

- **DOM Selectors**: Gmail/Outlook DOM can change; fallback selectors help but may need updates
- **ML Model**: Backend uses deterministic heuristics; TODO: integrate RoBERTa/perplexity model
- **Language**: Currently optimized for English text
- **False Positives**: May flag legitimate emails with high urgency or credential requests

### Planned Improvements

- [ ] Integrate RoBERTa-based ML model for better detection
- [ ] Add perplexity scoring for AI-generated text detection
- [ ] Support for more email providers
- [ ] Machine learning model training pipeline
- [ ] User feedback loop for improving detection
- [ ] Multi-language support
- [ ] Customizable risk thresholds

## Troubleshooting

### Extension not working

1. **Check console** (F12) for errors
2. **Verify extension is loaded**: Check `chrome://extensions/`
3. **Reload extension**: Click reload button in extensions page
4. **Check permissions**: Ensure extension has access to Gmail/Outlook domains

### Badge not appearing

1. **Wait a few seconds** after opening email (extraction has debounce)
2. **Check if email body is detected**: Open browser console and look for extraction logs (if debug enabled)
3. **Try refreshing** the email page

### API not connecting

1. **Verify server is running**: `curl http://localhost:8000/health`
2. **Check CORS**: Server should allow chrome-extension:// origins
3. **Check API URL** in extension settings
4. **Check browser console** for fetch errors

## Security Notes

- This extension analyzes email content locally and optionally sends redacted data to a backend API
- No raw email content is stored or transmitted without redaction (when API is enabled)
- Known senders are stored as hashes locally
- The extension requires permissions to read email content (activeTab) and access Gmail/Outlook domains
- Review the code before installing from untrusted sources

## License

This project is provided as-is for educational and research purposes.

## Contributing

Contributions welcome! Areas for improvement:
- Better DOM selectors for Gmail/Outlook
- Improved ML models
- Additional email provider support
- Performance optimizations
- UI/UX improvements

## Checklist for Testing

- [ ] Extension loads without errors
- [ ] Badge appears when opening emails in Gmail
- [ ] Badge appears when opening emails in Outlook
- [ ] Panel opens when clicking badge
- [ ] Risk scores are calculated correctly
- [ ] Links are analyzed and displayed
- [ ] Suspicious sentences are highlighted
- [ ] "Mark Safe" button works
- [ ] "Report Suspicious" copies report
- [ ] "Copy Report" copies report
- [ ] Settings save correctly
- [ ] API integration works (if server running)
- [ ] Demo page works for standalone testing
- [ ] Extension doesn't break Gmail/Outlook functionality
