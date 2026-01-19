# Project Structure

## Complete File Tree

```
.
├── .gitignore
├── README.md
├── QUICKSTART.md
├── PROJECT_STRUCTURE.md
│
├── extension/                    # Chrome/Edge Extension (Manifest V3)
│   ├── package.json              # npm dependencies and scripts
│   ├── tsconfig.json             # TypeScript configuration
│   ├── vite.config.ts            # Vite build configuration
│   │
│   └── src/
│       ├── manifest.json         # Extension manifest (MV3)
│       │
│       ├── background/
│       │   └── background.ts     # Service worker for analysis coordination
│       │
│       ├── content/
│       │   ├── content.ts        # Main content script (email detection & UI)
│       │   └── email-extractor.ts # Gmail/Outlook DOM extraction
│       │
│       ├── ui/
│       │   ├── badge.ts          # Risk badge component
│       │   └── panel.ts          # Analysis panel component
│       │
│       ├── shared/               # Shared analysis modules
│       │   ├── text.ts           # Stylometry feature extraction
│       │   ├── phrases.ts        # Phrase lists (urgency, credential, financial)
│       │   ├── url.ts            # URL risk analysis & normalization
│       │   ├── metadata.ts       # Metadata heuristics (sender, reply-to)
│       │   ├── scoring.ts        # Score fusion & risk calculation
│       │   ├── redaction.ts      # Privacy redaction utilities
│       │   └── report.ts         # Report generation (text/JSON)
│       │
│       └── demo/
│           └── demo.html         # Standalone demo page for testing
│
└── server/                       # Optional FastAPI Backend
    ├── app.py                    # FastAPI application
    └── requirements.txt          # Python dependencies
```

## Build Output

After running `npm run build` in `extension/`, the `dist/` folder contains:

```
extension/dist/
├── manifest.json                 # Copied from src/
├── background.js                 # Compiled service worker
├── content.js                    # Compiled content script
├── chunks/                       # Shared module chunks
│   └── [name]-[hash].js
└── demo/
    └── demo.html                 # Demo page
```

## Key Components

### Background Service Worker (`background.ts`)
- Receives email extraction from content script
- Runs local analyzers (stylometry, URL, metadata)
- Optionally calls ML API (if enabled)
- Fuses scores and generates reasons
- Handles user feedback (mark safe, report)

### Content Script (`content.ts`)
- Observes DOM changes and URL changes (SPA navigation)
- Extracts email content using `email-extractor.ts`
- Injects UI components (badge, panel)
- Communicates with background for analysis

### Email Extractor (`email-extractor.ts`)
- Platform detection (Gmail vs Outlook)
- Multiple fallback selectors for robustness
- Extracts: subject, sender, body, links

### Analysis Modules (`shared/`)
- **text.ts**: Sentence splitting, tokenization, stylometry features
- **phrases.ts**: Phrase lists and matching
- **url.ts**: URL normalization, lookalike detection, risk signals
- **metadata.ts**: First-contact detection, reply-to mismatch
- **scoring.ts**: Score computation, fusion, reason generation
- **redaction.ts**: Privacy redaction before API calls
- **report.ts**: Human-readable and JSON report generation

### UI Components (`ui/`)
- **badge.ts**: Floating risk indicator badge
- **panel.ts**: Detailed analysis panel with shadow DOM

### Server (`server/app.py`)
- FastAPI endpoint: `POST /score_email`
- Deterministic ML scoring (MVP)
- TODO: Integrate RoBERTa/perplexity model

## Data Flow

```
1. User opens email in Gmail/Outlook
   ↓
2. Content script detects email (MutationObserver + URL change)
   ↓
3. Email extractor extracts content from DOM
   ↓
4. Content script sends extraction to background
   ↓
5. Background runs local analyzers:
   - Stylometry analysis
   - URL risk analysis
   - Metadata analysis
   ↓
6. (Optional) Background calls ML API with redacted content
   ↓
7. Background fuses scores and generates reasons
   ↓
8. Background sends results to content script
   ↓
9. Content script updates badge and panel UI
```

## Storage

Extension uses `chrome.storage.local` for:
- `apiEnabled`: boolean
- `apiUrl`: string
- `debug`: boolean
- `known_senders`: Record<string, number> (hashed sender IDs)
- `userFeedback`: { safeCount, reportCount, lastSafe, lastReport }

## Permissions

- `storage`: For settings and known senders
- `activeTab`: To read email content
- `scripting`: For content script injection
- Host permissions: Gmail and Outlook domains
