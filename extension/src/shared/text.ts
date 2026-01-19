/**
 * Text analysis and stylometry features
 */

import { containsPhrases, URGENCY_PHRASES, CREDENTIAL_REQUEST_PHRASES, FINANCIAL_REQUEST_PHRASES, IMPERATIVE_VERBS } from './phrases';

export interface StylometryFeatures {
  tokenCount: number;
  wordCount: number;
  uniqueWordCount: number;
  typeTokenRatio: number;
  avgSentenceLength: number;
  sentenceLengthStdDev: number;
  avgWordLength: number;
  punctuationCount: number;
  repeatedPunctuationPatterns: number;
  uppercaseRatio: number;
  digitRatio: number;
  linkDensity: number;
  urgencyPhraseCount: number;
  credentialPhraseCount: number;
  financialPhraseCount: number;
  imperativeVerbCount: number;
}

/**
 * Split text into sentences
 */
export function splitSentences(text: string): string[] {
  // Simple sentence splitting: split on . ! ? followed by space or newline
  const sentences = text
    .split(/([.!?]+[\s\n]+)/)
    .filter(s => s.trim().length > 0)
    .map(s => s.trim());
  
  // Merge fragments that don't end with punctuation
  const merged: string[] = [];
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].match(/[.!?]$/)) {
      merged.push(sentences[i]);
    } else if (merged.length > 0) {
      merged[merged.length - 1] += ' ' + sentences[i];
    } else {
      merged.push(sentences[i]);
    }
  }
  
  return merged.filter(s => s.length > 0);
}

/**
 * Tokenize text into words (split on whitespace, strip punctuation)
 */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 0);
}

/**
 * Extract stylometry features from email body text
 */
export function extractStylometryFeatures(bodyText: string, linkCount: number = 0): StylometryFeatures {
  const sentences = splitSentences(bodyText);
  const tokens = tokenize(bodyText);
  const words = tokens.filter(t => /^[a-z]+$/i.test(t));
  
  const wordCount = words.length;
  const uniqueWords = new Set(words);
  const uniqueWordCount = uniqueWords.size;
  const typeTokenRatio = wordCount > 0 ? uniqueWordCount / wordCount : 0;
  
  const sentenceLengths = sentences.map(s => tokenize(s).length).filter(l => l > 0);
  const avgSentenceLength = sentenceLengths.length > 0
    ? sentenceLengths.reduce((a, b) => a + b, 0) / sentenceLengths.length
    : 0;
  
  const sentenceVariance = sentenceLengths.length > 0
    ? sentenceLengths.reduce((sum, len) => sum + Math.pow(len - avgSentenceLength, 2), 0) / sentenceLengths.length
    : 0;
  const sentenceLengthStdDev = Math.sqrt(sentenceVariance);
  
  const avgWordLength = words.length > 0
    ? words.reduce((sum, w) => sum + w.length, 0) / words.length
    : 0;
  
  // Punctuation counts
  const punctuationCount = (bodyText.match(/[!?,;:]/g) || []).length;
  
  // Repeated punctuation patterns
  const repeatedPunctuationPatterns = (bodyText.match(/[!?]{2,}|[!?][!?]/g) || []).length;
  
  // Uppercase ratio
  const uppercaseChars = (bodyText.match(/[A-Z]/g) || []).length;
  const uppercaseRatio = bodyText.length > 0 ? uppercaseChars / bodyText.length : 0;
  
  // Digit ratio
  const digitChars = (bodyText.match(/\d/g) || []).length;
  const digitRatio = bodyText.length > 0 ? digitChars / bodyText.length : 0;
  
  // Link density
  const linkDensity = wordCount > 0 ? linkCount / wordCount : 0;
  
  // Phrase counts
  const urgencyPhraseCount = containsPhrases(bodyText, URGENCY_PHRASES);
  const credentialPhraseCount = containsPhrases(bodyText, CREDENTIAL_REQUEST_PHRASES);
  const financialPhraseCount = containsPhrases(bodyText, FINANCIAL_REQUEST_PHRASES);
  const imperativeVerbCount = containsPhrases(bodyText, IMPERATIVE_VERBS);
  
  return {
    tokenCount: tokens.length,
    wordCount,
    uniqueWordCount,
    typeTokenRatio,
    avgSentenceLength,
    sentenceLengthStdDev,
    avgWordLength,
    punctuationCount,
    repeatedPunctuationPatterns,
    uppercaseRatio,
    digitRatio,
    linkDensity,
    urgencyPhraseCount,
    credentialPhraseCount,
    financialPhraseCount,
    imperativeVerbCount,
  };
}
