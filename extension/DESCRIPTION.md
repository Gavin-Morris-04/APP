# Extension Description for Chrome Web Store

## Short Description (132 characters max)
Detects phishing emails in Gmail and Outlook using AI-powered analysis. Shows risk scores, suspicious links, and explainable warnings.

## Detailed Description

**Phishing Email Detector** is a privacy-first browser extension that helps protect you from phishing attacks, including sophisticated AI-generated spearphishing attempts.

### Key Features

🔒 **Privacy-First Design**
- All analysis happens locally on your device by default
- No email content is sent to external servers unless you explicitly enable the optional ML API
- Automatic redaction of sensitive data (emails, phone numbers, addresses) before any API calls

🛡️ **Comprehensive Detection**
- **Stylometry Analysis:** Detects suspicious writing patterns, urgency language, credential requests
- **URL Risk Assessment:** Identifies lookalike domains, suspicious TLDs, URL shorteners, and more
- **Metadata Analysis:** Flags first-time senders and reply-to mismatches
- **Optional ML Scoring:** Enhanced detection with machine learning (requires your own API server)

📊 **Explainable Results**
- Clear risk scores (Low/Medium/High) with numerical ratings
- Detailed reasons explaining why an email is suspicious
- Link analysis showing risks for each URL
- Highlighted suspicious sentences with copy functionality

✨ **User-Friendly Interface**
- Small, unobtrusive badge in the top-right corner
- Detailed analysis panel accessible with one click
- Works seamlessly with Gmail and Outlook Web
- Doesn't interfere with your email workflow

### How It Works

1. **Automatic Detection:** When you open an email, the extension automatically analyzes it
2. **Local Analysis:** Stylometry, URL, and metadata checks run instantly on your device
3. **Risk Scoring:** Multiple signals are combined into a single risk score (0-100)
4. **Visual Feedback:** A colored badge shows the risk level at a glance
5. **Detailed View:** Click the badge to see full analysis, reasons, and suspicious elements

### Privacy & Security

- ✅ No data collection by default
- ✅ All analysis runs locally
- ✅ Optional API uses redaction to protect sensitive information
- ✅ Open source code (can be audited)
- ✅ No tracking or analytics

### Use Cases

- **Personal Email:** Protect yourself from phishing attempts
- **Business:** Help employees identify suspicious emails
- **Security-Conscious Users:** Additional layer of protection beyond email filters

### Technical Details

- Built for Chrome and Edge (Manifest V3)
- Works with Gmail and Outlook Web
- Lightweight and fast (< 200ms typical analysis time)
- No external dependencies required (works offline)

### Permissions Explained

- **Storage:** Saves your settings and known sender list (local only)
- **Active Tab:** Needed to read email content for analysis
- **Scripting:** Required to inject analysis UI
- **Host Permissions:** Access to Gmail and Outlook domains only

### Support

For issues, feature requests, or questions, please visit our GitHub repository.

---

**Note:** This extension is a security tool and should be used alongside (not as a replacement for) your email provider's built-in security features.
