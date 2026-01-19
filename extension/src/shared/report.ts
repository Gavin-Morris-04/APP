/**
 * Report generation utilities
 */

import { AnalysisResult } from './scoring';

/**
 * Generate human-readable report text
 */
export function generateReportText(result: AnalysisResult, emailSubject?: string): string {
  const lines: string[] = [];
  
  lines.push('=== PHISHING DETECTION REPORT ===');
  lines.push('');
  
  if (emailSubject) {
    lines.push(`Subject: ${emailSubject}`);
    lines.push('');
  }
  
  lines.push(`Risk Level: ${result.label}`);
  lines.push(`Risk Score: ${result.finalScore0to100}/100`);
  lines.push('');
  
  lines.push('--- Reasons ---');
  result.reasons.forEach((reason, i) => {
    lines.push(`${i + 1}. ${reason}`);
  });
  lines.push('');
  
  if (result.linkFindings.length > 0) {
    lines.push('--- Link Analysis ---');
    result.linkFindings.forEach((link, i) => {
      lines.push(`Link ${i + 1}:`);
      lines.push(`  Text: ${link.text || '(no text)'}`);
      lines.push(`  URL: ${link.href}`);
      lines.push(`  Domain: ${link.domain}`);
      lines.push(`  Risk Score: ${(link.riskScore0to1 * 100).toFixed(1)}/100`);
      if (link.signals.length > 0) {
        lines.push(`  Signals:`);
        link.signals.forEach(signal => {
          lines.push(`    - ${signal}`);
        });
      }
      lines.push('');
    });
  }
  
  if (result.highlights.length > 0) {
    lines.push('--- Suspicious Sentences ---');
    result.highlights.forEach((highlight, i) => {
      lines.push(`${i + 1}. [Score: ${(highlight.score * 100).toFixed(1)}] ${highlight.sentence}`);
    });
    lines.push('');
  }
  
  lines.push('--- Sub-scores ---');
  lines.push(`URL Risk: ${(result.subScores.urlScore * 100).toFixed(1)}/100`);
  lines.push(`Stylometry: ${(result.subScores.stylometryScore * 100).toFixed(1)}/100`);
  lines.push(`Metadata: ${(result.subScores.metadataScore * 100).toFixed(1)}/100`);
  if (result.subScores.mlScore > 0) {
    lines.push(`ML Score: ${(result.subScores.mlScore * 100).toFixed(1)}/100`);
  }
  lines.push('');
  
  lines.push(`Generated: ${new Date().toISOString()}`);
  
  return lines.join('\n');
}

/**
 * Generate JSON report
 */
export function generateReportJson(result: AnalysisResult, emailSubject?: string): string {
  const report = {
    timestamp: new Date().toISOString(),
    subject: emailSubject,
    riskLevel: result.label,
    riskScore: result.finalScore0to100,
    reasons: result.reasons,
    linkFindings: result.linkFindings,
    highlights: result.highlights,
    subScores: result.subScores,
  };
  
  return JSON.stringify(report, null, 2);
}
