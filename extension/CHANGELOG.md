# Changelog

All notable changes to this project will be documented in this file.

## [1.0.1] - 2024-01-XX

### Fixed
- Fixed content script bundling issue (removed chunk imports)
- Improved build process reliability
- Added build validation

### Changed
- Updated manifest version to force cache refresh

## [1.0.0] - 2024-01-XX

### Added
- Initial release
- Gmail and Outlook Web support
- Local phishing detection (stylometry, URL analysis, metadata)
- Optional ML API integration
- Risk badge and analysis panel UI
- User feedback (Mark Safe, Report Suspicious)
- Settings panel (API toggle, debug mode)
- Demo page for testing

### Features
- Stylometry analysis (20+ features)
- URL risk detection (lookalike domains, suspicious TLDs, etc.)
- Metadata analysis (first-time sender, reply-to mismatch)
- Score fusion with configurable weights
- Explainable reasons generation
- Suspicious sentence highlighting
- Privacy-first design (local analysis by default)
