/**
 * Metadata analysis (sender, reply-to, first-contact detection)
 */

const STORAGE_KEY_SENDERS = 'known_senders';

/**
 * Hash a string (simple hash for MVP)
 */
function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * Create sender identifier hash
 */
export function createSenderId(senderEmail?: string, senderName?: string, domain?: string): string {
  const parts: string[] = [];
  if (senderEmail) parts.push(senderEmail.toLowerCase().trim());
  if (senderName) parts.push(senderName.toLowerCase().trim());
  if (domain) parts.push(domain.toLowerCase().trim());
  
  if (parts.length === 0) return '';
  
  return hashString(parts.join('|'));
}

/**
 * Check if sender is first-time contact
 */
export async function isFirstTimeSender(senderId: string): Promise<boolean> {
  if (!senderId) return false;
  
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY_SENDERS);
    const knownSenders = result[STORAGE_KEY_SENDERS] || {};
    return !knownSenders[senderId];
  } catch (error) {
    console.error('Error checking sender:', error);
    return false;
  }
}

/**
 * Mark sender as known
 */
export async function markSenderAsKnown(senderId: string): Promise<void> {
  if (!senderId) return;
  
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY_SENDERS);
    const knownSenders = result[STORAGE_KEY_SENDERS] || {};
    knownSenders[senderId] = Date.now();
    await chrome.storage.local.set({ [STORAGE_KEY_SENDERS]: knownSenders });
  } catch (error) {
    console.error('Error marking sender as known:', error);
  }
}

/**
 * Check for reply-to mismatch
 */
export function checkReplyToMismatch(senderEmail?: string, replyTo?: string): boolean {
  if (!senderEmail || !replyTo) return false;
  
  // Normalize emails (extract domain)
  const senderDomain = senderEmail.toLowerCase().split('@')[1]?.trim();
  const replyDomain = replyTo.toLowerCase().split('@')[1]?.trim();
  
  return senderDomain && replyDomain && senderDomain !== replyDomain;
}

export interface MetadataFeatures {
  isFirstTimeSender: boolean;
  replyToMismatch: boolean;
  hasReplyTo: boolean;
}

/**
 * Analyze metadata features
 */
export async function analyzeMetadata(
  senderEmail?: string,
  senderName?: string,
  replyTo?: string
): Promise<MetadataFeatures> {
  const senderId = createSenderId(senderEmail, senderName);
  const isFirstTime = await isFirstTimeSender(senderId);
  const replyToMismatch = checkReplyToMismatch(senderEmail, replyTo);
  
  return {
    isFirstTimeSender: isFirstTime,
    replyToMismatch,
    hasReplyTo: !!replyTo,
  };
}
