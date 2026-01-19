# Creating Extension Icons

For Chrome Web Store submission, you need icons in these sizes:
- 16x16 pixels
- 48x48 pixels  
- 128x128 pixels

## Option 1: Create Icons

1. Design an icon (can be simple - shield, lock, or warning symbol)
2. Export in PNG format at all three sizes
3. Save to `extension/icons/`:
   - `icon16.png`
   - `icon48.png`
   - `icon128.png`

## Option 2: Use Online Tools

- https://www.favicon-generator.org/
- https://realfavicongenerator.net/
- https://www.canva.com/ (for design)

## Update Manifest

After creating icons, update `src/manifest.json`:

```json
{
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  },
  "action": {
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  }
}
```

## Icon Ideas

- Shield with checkmark
- Lock icon
- Warning triangle
- Magnifying glass over email
- Phishing hook with X

Keep it simple and recognizable at small sizes!
