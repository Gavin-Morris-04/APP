/**
 * Background service worker for Manifest V3
 * Coordinates email analysis and optional API calls
 */

import { extractStylometryFeatures } from '../shared/text';
import { analyzeUrlRisk, extractUrlsFromText, normalizeUrl } from '../shared/url';
import { analyzeMetadata, markSenderAsKnown } from '../shared/metadata';
import { 
  computeStylometryScore, 
  computeUrlScore, 
  computeMetadataScore,
  fuseScores,
  scoreToLabel,
  generateReasons,
  generateHighlights,
  type AnalysisResult,
  type SubScores
} from '../shared/scoring';
import { splitSentences } from '../shared/text';
import { redactText } from '../shared/redaction';

const DEBUG = true; // Set to true for debugging

interface EmailExtraction {
  platform: 'gmail' | 'outlook';
  subject: string;
  senderName?: string;
  senderEmail?: string;
  replyTo?: string;
  bodyText: string;
  links: Array<{ text?: string; href: string }>;
  timestamp: number;
}

interface Settings {
  apiEnabled?: boolean;
  apiUrl?: string;
  debug?: boolean;
}

/**
 * Get user settings from storage
 */
async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.local.get(['apiEnabled', 'apiUrl', 'debug']);
  return {
    apiEnabled: result.apiEnabled ?? false,
    apiUrl: result.apiUrl ?? 'http://localhost:8000',
    debug: result.debug ?? false,
  };
}

/**
 * Call ML API if enabled
 */
async function callMlApi(
  subject: string,
  bodyRedacted: string,
  links: Array<{ text?: string; href: string }>,
  stylometry: Record<string, number>,
  metadata: Record<string, any>
): Promise<{ mlScore: number; reasons: string[]; highlights: Array<{ sentence: string; score: number }> } | null> {
  const settings = await getSettings();
  
  if (!settings.apiEnabled || !settings.apiUrl) {
    return null;
  }
  
  try {
    const response = await fetch(`${settings.apiUrl}/score_email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        subject,
        body_redacted: bodyRedacted,
        links,
        stylometry,
        metadata,
      }),
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    
    const data = await response.json();
    return {
      mlScore: data.ml_score ?? 0,
      reasons: data.reasons ?? [],
      highlights: data.highlights ?? [],
    };
  } catch (error) {
    if (settings.debug || DEBUG) {
      console.error('ML API error:', error);
    }
    return null;
  }
}

/**
 * Analyze email and return results
 */
async function analyzeEmail(extraction: EmailExtraction): Promise<AnalysisResult> {
  const settings = await getSettings();
  const debugMode = settings.debug || DEBUG;
  
  if (debugMode) {
    console.log('Analyzing email:', {
      subject: extraction.subject,
      platform: extraction.platform,
      bodyLength: extraction.bodyText.length,
      linkCount: extraction.links.length,
    });
  }
  
  // Extract URLs from text as well (in case DOM extraction missed some)
  const textUrls = extractUrlsFromText(extraction.bodyText);
  const allLinks = [...extraction.links];
  
  // Add text URLs that aren't already in links
  for (const url of textUrls) {
    if (!allLinks.some(l => l.href === url)) {
      allLinks.push({ href: url });
    }
  }
  
  // Analyze links
  const linkFindings = allLinks.map(link => {
    const risk = analyzeUrlRisk(link.href, link.text);
    const normalized = normalizeUrl(link.href);
    return {
      href: link.href,
      text: link.text,
      domain: normalized.domain,
      signals: risk.signals,
      riskScore0to1: risk.riskScore,
      lookalikeBrand: risk.lookalikeBrand,
    };
  });
  
  // Extract stylometry features
  const stylometryFeatures = extractStylometryFeatures(extraction.bodyText, allLinks.length);
  
  // Analyze metadata
  const metadataFeatures = await analyzeMetadata(
    extraction.senderEmail,
    extraction.senderName,
    extraction.replyTo
  );
  
  // Compute sub-scores
  const stylometryScore = computeStylometryScore(stylometryFeatures);
  const urlScore = computeUrlScore(linkFindings);
  const metadataScore = computeMetadataScore(metadataFeatures);
  
  // Call ML API if enabled
  let mlScore = 0;
  let mlReasons: string[] = [];
  let mlHighlights: Array<{ sentence: string; score: number }> = [];
  
  if (settings.apiEnabled) {
    const bodyRedacted = redactText(extraction.bodyText);
    const mlResult = await callMlApi(
      extraction.subject,
      bodyRedacted,
      allLinks,
      stylometryFeatures as Record<string, number>,
      metadataFeatures as Record<string, any>
    );
    
    if (mlResult) {
      mlScore = mlResult.mlScore;
      mlReasons = mlResult.reasons;
      mlHighlights = mlResult.highlights;
    }
  }
  
  // Fuse scores
  const fusedScore = fuseScores(stylometryScore, urlScore, metadataScore, mlScore);
  const finalScore0to100 = Math.round(fusedScore * 100);
  const label = scoreToLabel(finalScore0to100);
  
  // Generate reasons
  const sentences = splitSentences(extraction.bodyText);
  const localHighlights = generateHighlights(sentences, stylometryFeatures);
  
  // Merge ML highlights with local highlights
  const allHighlights = [...localHighlights, ...mlHighlights]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  
  const reasons = generateReasons(
    stylometryScore,
    urlScore,
    metadataScore,
    mlScore,
    stylometryFeatures,
    linkFindings,
    metadataFeatures
  );
  
  // Add ML reasons if available
  if (mlReasons.length > 0) {
    reasons.push(...mlReasons.slice(0, 2));
  }
  
  const subScores: SubScores = {
    stylometryScore,
    urlScore,
    metadataScore,
    mlScore,
  };
  
  const result: AnalysisResult = {
    finalScore0to100,
    label,
    subScores,
    reasons: reasons.slice(0, 6),
    linkFindings,
    highlights: allHighlights,
  };
  
  if (debugMode) {
    result.debug = {
      stylometryFeatures,
      metadataFeatures,
      fusedScore,
    };
  }
  
  return result;
}

/**
 * Handle messages from content script
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Phishing Detector Background] Received message:', message.type);
  
  if (message.type === 'ANALYZE_EMAIL') {
    console.log('[Phishing Detector Background] Starting email analysis...');
    analyzeEmail(message.extraction)
      .then(result => {
        console.log('[Phishing Detector Background] Analysis complete:', {
          score: result.finalScore0to100,
          label: result.label,
        });
        sendResponse({ success: true, result });
      })
      .catch(error => {
        console.error('[Phishing Detector Background] Analysis error:', error);
        sendResponse({ success: false, error: error.message });
      });
    
    return true; // Keep channel open for async response
  }
  
  if (message.type === 'MARK_SAFE') {
    // Store user feedback
    chrome.storage.local.get(['userFeedback']).then(({ userFeedback = {} }) => {
      const feedback = userFeedback as Record<string, any>;
      feedback.safeCount = (feedback.safeCount || 0) + 1;
      feedback.lastSafe = Date.now();
      chrome.storage.local.set({ userFeedback: feedback });
    });
    sendResponse({ success: true });
    return false;
  }
  
  if (message.type === 'REPORT_SUSPICIOUS') {
    // Store user feedback
    chrome.storage.local.get(['userFeedback']).then(({ userFeedback = {} }) => {
      const feedback = userFeedback as Record<string, any>;
      feedback.reportCount = (feedback.reportCount || 0) + 1;
      feedback.lastReport = Date.now();
      chrome.storage.local.set({ userFeedback: feedback });
    });
    sendResponse({ success: true });
    return false;
  }
  
  if (message.type === 'MARK_SENDER_KNOWN') {
    const { senderId } = message;
    markSenderAsKnown(senderId).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  return false;
});

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  // Set default settings
  chrome.storage.local.set({
    apiEnabled: false,
    apiUrl: 'http://localhost:8000',
    debug: false,
  });
});
