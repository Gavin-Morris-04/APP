/**
 * Redaction utilities for privacy (mask sensitive data before sending to API)
 */

/**
 * Redact email addresses
 */
function redactEmails(text: string): string {
  return text.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL]');
}

/**
 * Redact phone numbers
 */
function redactPhones(text: string): string {
  // Match various phone formats
  return text.replace(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, '[PHONE]');
}

/**
 * Redact long numbers (likely credit cards, SSN, etc.)
 */
function redactLongNumbers(text: string): string {
  // Match sequences of 10+ digits
  return text.replace(/\d{10,}/g, '[NUMBER]');
}

/**
 * Redact URLs
 */
function redactUrls(text: string): string {
  return text.replace(/https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi, '[URL]');
}

/**
 * Redact addresses (simple heuristic: numbers followed by street-like words)
 */
function redactAddresses(text: string): string {
  // This is a simple heuristic - may have false positives
  return text.replace(/\d+\s+[A-Za-z\s]+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd|Court|Ct|Place|Pl)/gi, '[ADDRESS]');
}

/**
 * Redact sensitive information from text
 */
export function redactText(text: string): string {
  let redacted = text;
  redacted = redactEmails(redacted);
  redacted = redactPhones(redacted);
  redacted = redactLongNumbers(redacted);
  redacted = redactUrls(redacted);
  redacted = redactAddresses(redacted);
  return redacted;
}
