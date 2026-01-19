/**
 * UI Panel component for displaying analysis results
 */

import { AnalysisResult } from '../shared/scoring';
import { generateReportText, generateReportJson } from '../shared/report';
import { createSenderId } from '../shared/metadata';

export class AnalysisPanel {
  private panel: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private currentResult: AnalysisResult | null = null;
  private currentSubject: string = '';
  private currentSenderEmail?: string;
  private currentSenderName?: string;

  constructor() {
    this.createPanel();
  }

  private createPanel(): void {
    // Wait for body to exist
    if (!document.body) {
      console.log('[Phishing Detector] Waiting for document.body to create panel...');
      setTimeout(() => this.createPanel(), 100);
      return;
    }

    console.log('[Phishing Detector] Creating panel element...');
    // Create container
    const container = document.createElement('div');
    container.id = 'phishing-detector-panel';
    container.style.cssText = `
      position: fixed;
      top: 0;
      right: -400px;
      width: 400px;
      height: 100vh;
      background: white;
      box-shadow: -2px 0 10px rgba(0,0,0,0.1);
      z-index: 10000;
      transition: right 0.3s ease;
      overflow-y: auto;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;

    // Use shadow DOM to avoid CSS conflicts
    this.shadowRoot = container.attachShadow({ mode: 'open' });

    // Create styles
    const style = document.createElement('style');
    style.textContent = `
      :host {
        display: block;
      }
      .panel-content {
        padding: 20px;
      }
      .header {
        border-bottom: 2px solid #e0e0e0;
        padding-bottom: 15px;
        margin-bottom: 20px;
      }
      .risk-label {
        font-size: 24px;
        font-weight: bold;
        margin-bottom: 10px;
      }
      .risk-label.low { color: #4caf50; }
      .risk-label.medium { color: #ff9800; }
      .risk-label.high { color: #f44336; }
      .score {
        font-size: 48px;
        font-weight: bold;
        margin: 10px 0;
      }
      .score.low { color: #4caf50; }
      .score.medium { color: #ff9800; }
      .score.high { color: #f44336; }
      .section {
        margin-bottom: 25px;
      }
      .section-title {
        font-size: 18px;
        font-weight: bold;
        margin-bottom: 10px;
        color: #333;
      }
      .reasons-list {
        list-style: none;
        padding: 0;
      }
      .reasons-list li {
        padding: 8px;
        margin-bottom: 8px;
        background: #f5f5f5;
        border-left: 3px solid #2196f3;
        border-radius: 4px;
      }
      .links-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
      }
      .links-table th,
      .links-table td {
        padding: 8px;
        text-align: left;
        border-bottom: 1px solid #e0e0e0;
      }
      .links-table th {
        background: #f5f5f5;
        font-weight: bold;
      }
      .link-url {
        word-break: break-all;
        max-width: 200px;
      }
      .link-signals {
        font-size: 11px;
        color: #666;
      }
      .highlights-list {
        list-style: none;
        padding: 0;
      }
      .highlights-list li {
        padding: 10px;
        margin-bottom: 10px;
        background: #fff3cd;
        border-left: 3px solid #ff9800;
        border-radius: 4px;
      }
      .highlight-sentence {
        margin-bottom: 5px;
      }
      .highlight-score {
        font-size: 11px;
        color: #666;
      }
      .copy-btn {
        background: #2196f3;
        color: white;
        border: none;
        padding: 4px 8px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
        margin-left: 5px;
      }
      .copy-btn:hover {
        background: #1976d2;
      }
      .actions {
        display: flex;
        gap: 10px;
        margin-top: 20px;
      }
      .btn {
        flex: 1;
        padding: 10px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: bold;
      }
      .btn-safe {
        background: #4caf50;
        color: white;
      }
      .btn-safe:hover {
        background: #45a049;
      }
      .btn-report {
        background: #f44336;
        color: white;
      }
      .btn-report:hover {
        background: #da190b;
      }
      .btn-copy {
        background: #2196f3;
        color: white;
      }
      .btn-copy:hover {
        background: #1976d2;
      }
      .settings {
        margin-top: 30px;
        padding-top: 20px;
        border-top: 2px solid #e0e0e0;
      }
      .settings-toggle {
        display: flex;
        align-items: center;
        margin-bottom: 10px;
      }
      .settings-toggle input {
        margin-right: 8px;
      }
      .settings-input {
        width: 100%;
        padding: 8px;
        margin-top: 5px;
        border: 1px solid #ccc;
        border-radius: 4px;
        font-size: 12px;
      }
      .close-btn {
        position: absolute;
        top: 10px;
        right: 10px;
        background: #f44336;
        color: white;
        border: none;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 18px;
        line-height: 1;
      }
      .close-btn:hover {
        background: #da190b;
      }
    `;
    this.shadowRoot.appendChild(style);

    // Create content
    const content = document.createElement('div');
    content.className = 'panel-content';
    content.innerHTML = `
      <button class="close-btn" id="close-btn">×</button>
      <div class="header">
        <div class="risk-label" id="risk-label">-</div>
        <div class="score" id="score">-</div>
      </div>
      <div class="section">
        <div class="section-title">Reasons</div>
        <ul class="reasons-list" id="reasons-list"></ul>
      </div>
      <div class="section">
        <div class="section-title">Link Analysis</div>
        <table class="links-table" id="links-table">
          <thead>
            <tr>
              <th>Text</th>
              <th>Domain</th>
              <th>Risk</th>
            </tr>
          </thead>
          <tbody id="links-tbody"></tbody>
        </table>
      </div>
      <div class="section">
        <div class="section-title">Suspicious Sentences</div>
        <ul class="highlights-list" id="highlights-list"></ul>
      </div>
      <div class="actions">
        <button class="btn btn-safe" id="btn-safe">Mark Safe</button>
        <button class="btn btn-report" id="btn-report">Report Suspicious</button>
        <button class="btn btn-copy" id="btn-copy">Copy Report</button>
      </div>
      <div class="settings">
        <div class="section-title">Settings</div>
        <div class="settings-toggle">
          <input type="checkbox" id="api-enabled">
          <label for="api-enabled">Enable ML API</label>
        </div>
        <input type="text" class="settings-input" id="api-url" placeholder="API URL (e.g., http://localhost:8000)">
        <div class="settings-toggle">
          <input type="checkbox" id="debug-enabled">
          <label for="debug-enabled">Debug Mode</label>
        </div>
      </div>
    `;
    this.shadowRoot.appendChild(content);

    // Attach event listeners
    const closeBtn = this.shadowRoot.getElementById('close-btn');
    closeBtn?.addEventListener('click', () => this.hide());

    const btnSafe = this.shadowRoot.getElementById('btn-safe');
    btnSafe?.addEventListener('click', () => this.handleMarkSafe());

    const btnReport = this.shadowRoot.getElementById('btn-report');
    btnReport?.addEventListener('click', () => this.handleReportSuspicious());

    const btnCopy = this.shadowRoot.getElementById('btn-copy');
    btnCopy?.addEventListener('click', () => this.handleCopyReport());

    const apiEnabled = this.shadowRoot.getElementById('api-enabled') as HTMLInputElement;
    apiEnabled?.addEventListener('change', (e) => {
      const enabled = (e.target as HTMLInputElement).checked;
      chrome.storage.local.set({ apiEnabled: enabled });
    });

    const apiUrl = this.shadowRoot.getElementById('api-url') as HTMLInputElement;
    apiUrl?.addEventListener('change', (e) => {
      const url = (e.target as HTMLInputElement).value;
      chrome.storage.local.set({ apiUrl: url });
    });

    const debugEnabled = this.shadowRoot.getElementById('debug-enabled') as HTMLInputElement;
    debugEnabled?.addEventListener('change', (e) => {
      const enabled = (e.target as HTMLInputElement).checked;
      chrome.storage.local.set({ debug: enabled });
    });

    // Load settings
    chrome.storage.local.get(['apiEnabled', 'apiUrl', 'debug']).then((result) => {
      if (result.apiEnabled !== undefined && apiEnabled) {
        apiEnabled.checked = result.apiEnabled;
      }
      if (result.apiUrl && apiUrl) {
        apiUrl.value = result.apiUrl;
      }
      if (result.debug !== undefined && debugEnabled) {
        debugEnabled.checked = result.debug;
      }
    });

    // Append to body
    document.body.appendChild(container);
    this.panel = container;
  }

  public show(): void {
    if (this.panel) {
      this.panel.style.right = '0';
    }
  }

  public hide(): void {
    if (this.panel) {
      this.panel.style.right = '-400px';
    }
  }

  public update(result: AnalysisResult, subject: string, senderEmail?: string, senderName?: string): void {
    this.currentResult = result;
    this.currentSubject = subject;
    this.currentSenderEmail = senderEmail;
    this.currentSenderName = senderName;

    if (!this.shadowRoot) return;

    // Update risk label and score
    const riskLabel = this.shadowRoot.getElementById('risk-label');
    const score = this.shadowRoot.getElementById('score');
    if (riskLabel && score) {
      riskLabel.textContent = result.label + ' Risk';
      riskLabel.className = `risk-label ${result.label.toLowerCase()}`;
      score.textContent = result.finalScore0to100.toString();
      score.className = `score ${result.label.toLowerCase()}`;
    }

    // Update reasons
    const reasonsList = this.shadowRoot.getElementById('reasons-list');
    if (reasonsList) {
      reasonsList.innerHTML = result.reasons.map(r => `<li>${r}</li>`).join('');
    }

    // Update links table
    const linksTbody = this.shadowRoot.getElementById('links-tbody');
    if (linksTbody) {
      linksTbody.innerHTML = result.linkFindings.map(link => `
        <tr>
          <td>${link.text || '(no text)'}</td>
          <td class="link-url">${link.domain}</td>
          <td>${(link.riskScore0to1 * 100).toFixed(0)}%</td>
        </tr>
        ${link.signals.length > 0 ? `<tr><td colspan="3" class="link-signals">${link.signals.join('; ')}</td></tr>` : ''}
      `).join('');
    }

    // Update highlights
    const highlightsList = this.shadowRoot.getElementById('highlights-list');
    if (highlightsList) {
      highlightsList.innerHTML = result.highlights.map((h, i) => `
        <li>
          <div class="highlight-sentence">${h.sentence}</div>
          <div class="highlight-score">Risk Score: ${(h.score * 100).toFixed(1)}%</div>
          <button class="copy-btn" data-sentence="${i}">Copy</button>
        </li>
      `).join('');

      // Attach copy handlers
      highlightsList.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const idx = parseInt((e.target as HTMLElement).getAttribute('data-sentence') || '0');
          const sentence = result.highlights[idx]?.sentence;
          if (sentence) {
            navigator.clipboard.writeText(sentence);
          }
        });
      });
    }
  }

  private async handleMarkSafe(): Promise<void> {
    chrome.runtime.sendMessage({ type: 'MARK_SAFE' });
    
    // Mark sender as known
    if (this.currentSenderEmail || this.currentSenderName) {
      const senderId = createSenderId(this.currentSenderEmail, this.currentSenderName);
      chrome.runtime.sendMessage({ type: 'MARK_SENDER_KNOWN', senderId });
    }
    
    alert('Marked as safe. Sender added to known contacts.');
  }

  private async handleReportSuspicious(): Promise<void> {
    chrome.runtime.sendMessage({ type: 'REPORT_SUSPICIOUS' });
    
    if (this.currentResult) {
      const report = generateReportText(this.currentResult, this.currentSubject);
      await navigator.clipboard.writeText(report);
      alert('Report copied to clipboard. Thank you for reporting!');
    }
  }

  private async handleCopyReport(): Promise<void> {
    if (this.currentResult) {
      const report = generateReportText(this.currentResult, this.currentSubject);
      await navigator.clipboard.writeText(report);
      alert('Report copied to clipboard!');
    }
  }
}
