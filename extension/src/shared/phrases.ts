/**
 * Phrase lists for detecting suspicious email patterns
 */

export const URGENCY_PHRASES = [
  'urgent',
  'immediately',
  'asap',
  'as soon as possible',
  'action required',
  'final notice',
  'expires today',
  'expires soon',
  'limited time',
  'act now',
  'don\'t delay',
  'time sensitive',
  'deadline',
  'expiring',
  'last chance',
  'immediate action',
  'respond immediately',
  'reply immediately',
];

export const CREDENTIAL_REQUEST_PHRASES = [
  'password',
  'login',
  'verify',
  'verify your account',
  'confirm identity',
  'account locked',
  'account suspended',
  'account disabled',
  'update your account',
  'verify your email',
  'confirm your email',
  'click to verify',
  'verify now',
  'unlock account',
  'reset password',
  'change password',
  'update password',
  'security alert',
  'suspicious activity',
  'unauthorized access',
];

export const FINANCIAL_REQUEST_PHRASES = [
  'wire transfer',
  'wire',
  'invoice',
  'payment',
  'gift cards',
  'gift card',
  'bitcoin',
  'cryptocurrency',
  'crypto',
  'pay now',
  'overdue',
  'outstanding balance',
  'refund',
  'tax refund',
  'irs',
  'irs refund',
  'social security',
  'bank account',
  'credit card',
  'debit card',
];

export const IMPERATIVE_VERBS = [
  'click',
  'verify',
  'confirm',
  'update',
  'review',
  'activate',
  'reactivate',
  'unlock',
  'reset',
  'change',
  'secure',
  'protect',
  'validate',
];

/**
 * Check if text contains any phrases from a list (case-insensitive)
 */
export function containsPhrases(text: string, phrases: string[]): number {
  const lowerText = text.toLowerCase();
  let count = 0;
  for (const phrase of phrases) {
    if (lowerText.includes(phrase.toLowerCase())) {
      count++;
    }
  }
  return count;
}
