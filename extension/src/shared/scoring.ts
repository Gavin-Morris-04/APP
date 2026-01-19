/**
 * Score fusion and risk calculation
 */

import { StylometryFeatures } from './text';
import { UrlRiskSignals } from './url';
import { MetadataFeatures } from './metadata';
import { URGENCY_PHRASES, CREDENTIAL_REQUEST_PHRASES, FINANCIAL_REQUEST_PHRASES } from './phrases';

export interface SubScores {
  stylometryScore: number;
  urlScore: number;
  metadataScore: number;
  mlScore: number;
}

export interface AnalysisResult {
  finalScore0to100: number;
  label: 'Low' | 'Medium' | 'High';
  subScores: SubScores;
  reasons: string[];
  linkFindings: Array<{
    href: string;
    text?: string;
    domain: string;
    signals: string[];
    riskScore0to1: number;
  }>;
  highlights: Array<{
    sentence: string;
    score: number;
  }>;
  debug?: any;
}

/**
 * Compute stylometry score from features
 */
export function computeStylometryScore(features: StylometryFeatures): number {
  let score = 0;
  
  // Urgency phrases (high weight)
  if (features.urgencyPhraseCount > 0) {
    score += Math.min(0.3, features.urgencyPhraseCount * 0.05);
  }
  
  // Credential request phrases (very high weight)
  if (features.credentialPhraseCount > 0) {
    score += Math.min(0.4, features.credentialPhraseCount * 0.08);
  }
  
  // Financial request phrases
  if (features.financialPhraseCount > 0) {
    score += Math.min(0.25, features.financialPhraseCount * 0.06);
  }
  
  // Imperative verbs
  if (features.imperativeVerbCount > 2) {
    score += Math.min(0.15, (features.imperativeVerbCount - 2) * 0.03);
  }
  
  // Link density (high link density is suspicious)
  if (features.linkDensity > 0.1) {
    score += Math.min(0.2, (features.linkDensity - 0.1) * 2);
  }
  
  // Repeated punctuation
  if (features.repeatedPunctuationPatterns > 0) {
    score += Math.min(0.15, features.repeatedPunctuationPatterns * 0.05);
  }
  
  // Low sentence length variance (AI-generated text often has uniform sentence length)
  if (features.sentenceLengthStdDev < 3 && features.avgSentenceLength > 0) {
    score += 0.1;
  }
  
  // High uppercase ratio
  if (features.uppercaseRatio > 0.1) {
    score += Math.min(0.1, (features.uppercaseRatio - 0.1) * 2);
  }
  
  // Low type-token ratio (repetitive text)
  if (features.typeTokenRatio < 0.5 && features.wordCount > 20) {
    score += 0.1;
  }
  
  return Math.min(1.0, score);
}

/**
 * Compute URL score from link findings
 */
export function computeUrlScore(linkFindings: Array<{ riskScore0to1: number }>): number {
  if (linkFindings.length === 0) return 0;
  
  // Take the maximum risk score among links
  const maxRisk = Math.max(...linkFindings.map(l => l.riskScore0to1));
  
  // Also consider if multiple risky links
  const riskyLinkCount = linkFindings.filter(l => l.riskScore0to1 > 0.3).length;
  const multiLinkBonus = riskyLinkCount > 1 ? Math.min(0.2, (riskyLinkCount - 1) * 0.1) : 0;
  
  return Math.min(1.0, maxRisk + multiLinkBonus);
}

/**
 * Compute metadata score
 */
export function computeMetadataScore(metadata: MetadataFeatures): number {
  let score = 0;
  
  if (metadata.isFirstTimeSender) {
    score += 0.3;
  }
  
  if (metadata.replyToMismatch) {
    score += 0.4;
  }
  
  return Math.min(1.0, score);
}

/**
 * Generate reasons from analysis
 */
export function generateReasons(
  stylometryScore: number,
  urlScore: number,
  metadataScore: number,
  mlScore: number,
  features: StylometryFeatures,
  linkFindings: Array<{ signals: string[]; lookalikeBrand?: string }>,
  metadata: MetadataFeatures
): string[] {
  const reasons: string[] = [];
  
  // URL reasons (highest priority)
  if (urlScore > 0.3) {
    const topLink = linkFindings.find(l => l.signals.length > 0);
    if (topLink) {
      if (topLink.lookalikeBrand) {
        reasons.push(`Link domain looks like ${topLink.lookalikeBrand} but is different`);
      }
      if (topLink.signals.length > 0) {
        reasons.push(topLink.signals[0]);
      }
    }
    if (linkFindings.length > 1 && linkFindings.filter(l => l.signals.length > 0).length > 1) {
      reasons.push(`Multiple suspicious links detected`);
    }
  }
  
  // Stylometry reasons
  if (stylometryScore > 0.3) {
    if (features.credentialPhraseCount > 0) {
      reasons.push(`Contains credential request phrases (password, verify, etc.)`);
    }
    if (features.urgencyPhraseCount > 0 && features.credentialPhraseCount > 0) {
      reasons.push(`High urgency language combined with credential requests`);
    }
    if (features.financialPhraseCount > 0) {
      reasons.push(`Contains financial request phrases`);
    }
    if (features.linkDensity > 0.15) {
      reasons.push(`Unusually high link density`);
    }
    if (features.repeatedPunctuationPatterns > 0) {
      reasons.push(`Contains repeated punctuation patterns`);
    }
  }
  
  // Metadata reasons
  if (metadataScore > 0.3) {
    if (metadata.replyToMismatch) {
      reasons.push(`Reply-To address differs from sender address`);
    }
    if (metadata.isFirstTimeSender) {
      reasons.push(`First-time sender`);
    }
  }
  
  // ML reasons (if enabled)
  if (mlScore > 0.5) {
    reasons.push(`ML model indicates high phishing risk`);
  }
  
  // Fallback if no specific reasons
  if (reasons.length === 0) {
    if (stylometryScore + urlScore + metadataScore > 0.3) {
      reasons.push(`Multiple suspicious indicators detected`);
    } else {
      reasons.push(`Low risk - no major red flags`);
    }
  }
  
  return reasons.slice(0, 6); // Top 6 reasons
}

/**
 * Generate highlights (suspicious sentences)
 */
export function generateHighlights(
  sentences: string[],
  features: StylometryFeatures
): Array<{ sentence: string; score: number }> {
  const highlights: Array<{ sentence: string; score: number }> = [];
  
  for (const sentence of sentences) {
    let score = 0;
    const lowerSentence = sentence.toLowerCase();
    
    // Check for urgency phrases
    if (URGENCY_PHRASES.some(p => lowerSentence.includes(p.toLowerCase()))) {
      score += 0.3;
    }
    
    // Check for credential phrases
    if (CREDENTIAL_REQUEST_PHRASES.some(p => lowerSentence.includes(p.toLowerCase()))) {
      score += 0.4;
    }
    
    // Check for financial phrases
    if (FINANCIAL_REQUEST_PHRASES.some(p => lowerSentence.includes(p.toLowerCase()))) {
      score += 0.3;
    }
    
    // Check for links
    if (sentence.match(/https?:\/\//i)) {
      score += 0.2;
    }
    
    // Check for repeated punctuation
    if (sentence.match(/[!?]{2,}/)) {
      score += 0.2;
    }
    
    if (score > 0.2) {
      highlights.push({ sentence, score });
    }
  }
  
  // Sort by score descending and return top 5
  return highlights.sort((a, b) => b.score - a.score).slice(0, 5);
}

/**
 * Fuse scores with weights
 */
export function fuseScores(
  stylometryScore: number,
  urlScore: number,
  metadataScore: number,
  mlScore: number = 0,
  weights: {
    url: number;
    stylometry: number;
    metadata: number;
    ml: number;
  } = {
    url: 0.45,
    stylometry: 0.30,
    metadata: 0.15,
    ml: 0.10,
  }
): number {
  // Normalize weights
  const totalWeight = weights.url + weights.stylometry + weights.metadata + (mlScore > 0 ? weights.ml : 0);
  const normalizedWeights = {
    url: weights.url / totalWeight,
    stylometry: weights.stylometry / totalWeight,
    metadata: weights.metadata / totalWeight,
    ml: mlScore > 0 ? weights.ml / totalWeight : 0,
  };
  
  const fused = 
    stylometryScore * normalizedWeights.stylometry +
    urlScore * normalizedWeights.url +
    metadataScore * normalizedWeights.metadata +
    mlScore * normalizedWeights.ml;
  
  return Math.min(1.0, Math.max(0.0, fused));
}

/**
 * Map score to label
 */
export function scoreToLabel(score0to100: number): 'Low' | 'Medium' | 'High' {
  if (score0to100 < 30) return 'Low';
  if (score0to100 < 65) return 'Medium';
  return 'High';
}
