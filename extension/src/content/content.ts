/**
 * Content script for Gmail and Outlook
 * Extracts email content and injects UI
 */

import { extractEmail, type EmailData } from './email-extractor';
import { AnalysisPanel } from '../ui/panel';
import { RiskBadge } from '../ui/badge';
import { AnalysisResult } from '../shared/scoring';

const DEBUG = true; // Enable debug mode to see what's happening

class EmailAnalyzer {
  private panel: AnalysisPanel;
  private badge: RiskBadge;
  private currentEmailId: string = '';
  private lastExtractionTime: number = 0;
  private extractionDebounceMs: number = 1000;

  constructor() {
    console.log('[Phishing Detector] Initializing...');
    console.log('[Phishing Detector] Current URL:', window.location.href);
    
    try {
      this.panel = new AnalysisPanel();
      this.badge = new RiskBadge(() => {
        this.panel.show();
      });
      console.log('[Phishing Detector] UI components created');
      
      // Show a test badge immediately to verify it's working
      setTimeout(() => {
        console.log('[Phishing Detector] Showing test badge...');
        this.badge.update('Low', 0);
      }, 1000);

      // Start observing for email changes
      this.observeEmailChanges();
      
      // Also listen for URL changes (SPA navigation)
      let lastUrl = window.location.href;
      setInterval(() => {
        const currentUrl = window.location.href;
        if (currentUrl !== lastUrl) {
          console.log('[Phishing Detector] URL changed:', currentUrl);
          lastUrl = currentUrl;
          setTimeout(() => this.analyzeCurrentEmail(), 2000);
        }
      }, 1000);
      
      console.log('[Phishing Detector] Initialization complete');
    } catch (error) {
      console.error('[Phishing Detector] Initialization error:', error);
    }
  }

  private observeEmailChanges(): void {
    // Use MutationObserver to detect when email content changes
    const observer = new MutationObserver(() => {
      const now = Date.now();
      if (now - this.lastExtractionTime > this.extractionDebounceMs) {
        this.lastExtractionTime = now;
        setTimeout(() => this.analyzeCurrentEmail(), 500);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    // Initial analysis
    setTimeout(() => this.analyzeCurrentEmail(), 2000);
  }

  private generateEmailId(email: EmailData): string {
    return `${email.platform}-${email.subject}-${email.timestamp}`;
  }

  private async analyzeCurrentEmail(): Promise<void> {
    console.log('[Phishing Detector] Analyzing current email...');
    
    const email = extractEmail();
    
    if (!email) {
      console.log('[Phishing Detector] No email extracted - hiding badge');
      this.badge.hide();
      return;
    }

    console.log('[Phishing Detector] Email extracted:', {
      platform: email.platform,
      subject: email.subject,
      bodyLength: email.bodyText.length,
      linkCount: email.links.length,
      senderEmail: email.senderEmail,
    });

    const emailId = this.generateEmailId(email);
    
    // Avoid re-analyzing the same email
    if (emailId === this.currentEmailId) {
      console.log('[Phishing Detector] Same email, skipping analysis');
      return;
    }

    this.currentEmailId = emailId;

    // Show loading state
    console.log('[Phishing Detector] Showing badge with loading state');
    this.badge.update('Low', 0);

    try {
      console.log('[Phishing Detector] Sending message to background script...');
      // Send to background for analysis
      const response = await chrome.runtime.sendMessage({
        type: 'ANALYZE_EMAIL',
        extraction: email,
      });

      console.log('[Phishing Detector] Background response:', response);

      if (response && response.success) {
        const result: AnalysisResult = response.result;
        console.log('[Phishing Detector] Analysis result:', {
          label: result.label,
          score: result.finalScore0to100,
          reasonsCount: result.reasons.length,
        });
        
        // Update UI
        this.badge.update(result.label, result.finalScore0to100);
        this.panel.update(result, email.subject, email.senderEmail, email.senderName);
        console.log('[Phishing Detector] UI updated');
      } else {
        console.error('[Phishing Detector] Analysis failed:', response?.error || 'No response');
        this.badge.hide();
      }
    } catch (error) {
      console.error('[Phishing Detector] Error analyzing email:', error);
      this.badge.hide();
    }
  }
}

// Initialize when DOM is ready
console.log('[Phishing Detector] Content script loaded');
console.log('[Phishing Detector] Document ready state:', document.readyState);
console.log('[Phishing Detector] Current hostname:', window.location.hostname);
console.log('[Phishing Detector] Document body exists:', !!document.body);

function initializeExtension() {
  try {
    console.log('[Phishing Detector] Initializing EmailAnalyzer...');
    new EmailAnalyzer();
  } catch (error) {
    console.error('[Phishing Detector] Failed to initialize:', error);
  }
}

// Wait for body to be available
if (document.body) {
  console.log('[Phishing Detector] Body ready, initializing immediately');
  initializeExtension();
} else if (document.readyState === 'loading') {
  console.log('[Phishing Detector] Waiting for DOMContentLoaded...');
  document.addEventListener('DOMContentLoaded', () => {
    console.log('[Phishing Detector] DOMContentLoaded fired');
    initializeExtension();
  });
} else {
  // Use a fallback: wait for body with polling
  console.log('[Phishing Detector] Waiting for body element...');
  const checkBody = setInterval(() => {
    if (document.body) {
      clearInterval(checkBody);
      console.log('[Phishing Detector] Body found, initializing');
      initializeExtension();
    }
  }, 100);
  
  // Timeout after 10 seconds
  setTimeout(() => {
    clearInterval(checkBody);
    if (!document.body) {
      console.error('[Phishing Detector] Timeout waiting for body element');
    }
  }, 10000);
}
