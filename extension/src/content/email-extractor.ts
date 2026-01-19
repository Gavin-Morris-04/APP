/**
 * Email extraction from Gmail and Outlook DOM
 */

export interface EmailData {
  platform: 'gmail' | 'outlook';
  subject: string;
  senderName?: string;
  senderEmail?: string;
  replyTo?: string;
  bodyText: string;
  links: Array<{ text?: string; href: string }>;
  timestamp: number;
}

/**
 * Extract email from Gmail
 */
export function extractGmailEmail(): EmailData | null {
  console.log('[Phishing Detector] Extracting Gmail email...');
  try {
    // Gmail subject selectors (multiple fallbacks)
    const subjectSelectors = [
      'h2.hP',
      'h2[data-thread-perm-id]',
      '[data-thread-perm-id] h2',
      'h2[role="heading"]',
      '.hP',
    ];
    
    let subject = '';
    for (const selector of subjectSelectors) {
      const elem = document.querySelector(selector);
      if (elem) {
        subject = elem.textContent?.trim() || '';
        break;
      }
    }
    
    // Fallback: try to extract from title
    if (!subject) {
      const titleMatch = document.title.match(/^(.*?) - Gmail/);
      if (titleMatch) {
        subject = titleMatch[1];
      }
    }
    
    // Gmail body container (multiple fallbacks)
    const bodySelectors = [
      'div.a3s',
      'div[role="main"] div[dir="ltr"]',
      '.ii.gt',
      '[data-message-id] div[dir="ltr"]',
      '.a3s',
    ];
    
    let bodyContainer: Element | null = null;
    for (const selector of bodySelectors) {
      bodyContainer = document.querySelector(selector);
      if (bodyContainer) break;
    }
    
    if (!bodyContainer) {
      // Try to find any div with substantial text content
      const allDivs = document.querySelectorAll('div');
      for (const div of Array.from(allDivs)) {
        const text = div.textContent || '';
        if (text.length > 100 && !div.querySelector('div.a3s')) {
          // Check if this might be the email body
          const hasLinks = div.querySelectorAll('a').length > 0;
          if (hasLinks || text.includes('@')) {
            bodyContainer = div;
            break;
          }
        }
      }
    }
    
    if (!bodyContainer) {
      console.log('[Phishing Detector] Could not find Gmail body container');
      return null;
    }
    
    const bodyText = bodyContainer.textContent || '';
    console.log('[Phishing Detector] Found Gmail body, length:', bodyText.length);
    
    // Extract sender info
    const senderSelectors = [
      'span[email]',
      '.go',
      '.gD',
      '[name="from"]',
    ];
    
    let senderEmail: string | undefined;
    let senderName: string | undefined;
    
    for (const selector of senderSelectors) {
      const elem = document.querySelector(selector);
      if (elem) {
        const emailAttr = elem.getAttribute('email');
        if (emailAttr) {
          senderEmail = emailAttr;
          senderName = elem.textContent?.trim() || undefined;
          break;
        }
        const text = elem.textContent || '';
        const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
        if (emailMatch) {
          senderEmail = emailMatch[1];
          senderName = text.replace(emailMatch[0], '').trim() || undefined;
          break;
        }
      }
    }
    
    // Extract links
    const linkElements = bodyContainer.querySelectorAll('a[href]');
    const links: Array<{ text?: string; href: string }> = [];
    
    linkElements.forEach(link => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('http')) {
        links.push({
          text: link.textContent?.trim(),
          href: href,
        });
      }
    });
    
    const result = {
      platform: 'gmail' as const,
      subject,
      senderName,
      senderEmail,
      bodyText,
      links,
      timestamp: Date.now(),
    };
    console.log('[Phishing Detector] Gmail extraction successful:', {
      subject: result.subject.substring(0, 50),
      bodyLength: result.bodyText.length,
      linkCount: result.links.length,
    });
    return result;
  } catch (error) {
    console.error('[Phishing Detector] Gmail extraction error:', error);
    return null;
  }
}

/**
 * Extract email from Outlook
 */
export function extractOutlookEmail(): EmailData | null {
  try {
    // Outlook subject selectors
    const subjectSelectors = [
      'div[role="heading"]',
      'h1',
      '._3zK2BvqFyX-r0d3L1kA',
      '[aria-label*="Subject"]',
    ];
    
    let subject = '';
    for (const selector of subjectSelectors) {
      const elem = document.querySelector(selector);
      if (elem) {
        subject = elem.textContent?.trim() || '';
        if (subject.length > 0) break;
      }
    }
    
    // Outlook body container
    const bodySelectors = [
      'div[role="main"]',
      '.ms-font-color-neutralPrimary',
      '[data-app-section="ReadingPaneContainer"]',
      '._1xP9GpLdhsNKY2RFU-KmkJ',
    ];
    
    let bodyContainer: Element | null = null;
    for (const selector of bodySelectors) {
      bodyContainer = document.querySelector(selector);
      if (bodyContainer) {
        // Verify it has substantial content
        const text = bodyContainer.textContent || '';
        if (text.length > 50) break;
      }
    }
    
    if (!bodyContainer) {
      // Fallback: find div with most text content
      const allDivs = document.querySelectorAll('div');
      let maxLength = 0;
      for (const div of Array.from(allDivs)) {
        const text = div.textContent || '';
        if (text.length > maxLength && text.length > 100) {
          maxLength = text.length;
          bodyContainer = div;
        }
      }
    }
    
    if (!bodyContainer) {
      return null;
    }
    
    const bodyText = bodyContainer.textContent || '';
    
    // Extract sender info
    const senderSelectors = [
      '[data-automation-id="From"]',
      '.ms-Persona-primaryText',
      '[aria-label*="From"]',
    ];
    
    let senderEmail: string | undefined;
    let senderName: string | undefined;
    
    for (const selector of senderSelectors) {
      const elem = document.querySelector(selector);
      if (elem) {
        const text = elem.textContent || '';
        const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
        if (emailMatch) {
          senderEmail = emailMatch[1];
          senderName = text.replace(emailMatch[0], '').trim() || undefined;
          break;
        }
      }
    }
    
    // Extract links
    const linkElements = bodyContainer.querySelectorAll('a[href]');
    const links: Array<{ text?: string; href: string }> = [];
    
    linkElements.forEach(link => {
      const href = link.getAttribute('href');
      if (href && (href.startsWith('http') || href.startsWith('mailto:'))) {
        links.push({
          text: link.textContent?.trim(),
          href: href,
        });
      }
    });
    
    return {
      platform: 'outlook',
      subject,
      senderName,
      senderEmail,
      bodyText,
      links,
      timestamp: Date.now(),
    };
  } catch (error) {
    console.error('Outlook extraction error:', error);
    return null;
  }
}

/**
 * Detect platform and extract email
 */
export function extractEmail(): EmailData | null {
  const hostname = window.location.hostname;
  
  if (hostname.includes('mail.google.com')) {
    return extractGmailEmail();
  } else if (hostname.includes('outlook.office.com') || hostname.includes('outlook.live.com')) {
    return extractOutlookEmail();
  }
  
  return null;
}
