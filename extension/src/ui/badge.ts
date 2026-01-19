/**
 * Badge component for showing risk indicator
 */

export class RiskBadge {
  private badge: HTMLElement | null = null;
  private onClickCallback?: () => void;

  constructor(onClick: () => void) {
    this.onClickCallback = onClick;
    this.createBadge();
  }

  private createBadge(): void {
    // Wait for body to exist
    if (!document.body) {
      console.log('[Phishing Detector] Waiting for document.body...');
      setTimeout(() => this.createBadge(), 100);
      return;
    }

    console.log('[Phishing Detector] Creating badge element...');
    const badge = document.createElement('div');
    badge.id = 'phishing-detector-badge';
    badge.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 10px 15px;
      border-radius: 8px;
      cursor: pointer;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      font-weight: bold;
      z-index: 999999;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      transition: all 0.2s ease;
      display: none;
    `;
    
    badge.addEventListener('click', () => {
      console.log('[Phishing Detector] Badge clicked');
      if (this.onClickCallback) {
        this.onClickCallback();
      }
    });
    
    badge.addEventListener('mouseenter', () => {
      if (badge) {
        badge.style.transform = 'scale(1.05)';
      }
    });
    
    badge.addEventListener('mouseleave', () => {
      if (badge) {
        badge.style.transform = 'scale(1)';
      }
    });

    try {
      document.body.appendChild(badge);
      this.badge = badge;
      console.log('[Phishing Detector] Badge element created and appended to body');
      this.hide();
    } catch (error) {
      console.error('[Phishing Detector] Error creating badge:', error);
    }
  }

  public update(label: 'Low' | 'Medium' | 'High', score: number): void {
    if (!this.badge) return;

    this.badge.textContent = `${label} Risk (${score})`;
    
    // Update colors based on risk level
    if (label === 'Low') {
      this.badge.style.background = '#4caf50';
      this.badge.style.color = 'white';
    } else if (label === 'Medium') {
      this.badge.style.background = '#ff9800';
      this.badge.style.color = 'white';
    } else {
      this.badge.style.background = '#f44336';
      this.badge.style.color = 'white';
    }

    this.show();
  }

  public show(): void {
    if (this.badge) {
      this.badge.style.display = 'block';
    }
  }

  public hide(): void {
    if (this.badge) {
      this.badge.style.display = 'none';
    }
  }
}
