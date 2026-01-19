/**
 * URL risk analysis and normalization
 */

// Brand domains to check for lookalikes
export const BRAND_DOMAINS = [
  'paypal.com',
  'google.com',
  'microsoft.com',
  'apple.com',
  'chase.com',
  'amazon.com',
  'ebay.com',
  'facebook.com',
  'twitter.com',
  'instagram.com',
  'linkedin.com',
  'netflix.com',
  'spotify.com',
  'dropbox.com',
  'adobe.com',
  'bankofamerica.com',
  'wellsfargo.com',
  'citibank.com',
  'usbank.com',
];

// Known URL shorteners
export const URL_SHORTENERS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'buff.ly',
  'short.link',
  'is.gd',
  'v.gd',
  'cutt.ly',
  'rebrand.ly',
];

// Suspicious TLDs (configurable)
export const SUSPICIOUS_TLDS = [
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
  '.xyz',
  '.top',
  '.click',
  '.download',
  '.stream',
];

/**
 * Levenshtein distance between two strings
 */
export function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + 1
        );
      }
    }
  }
  
  return dp[m][n];
}

/**
 * Check for visually similar character substitutions (I vs l, rn vs m, etc.)
 */
export function hasLookalikeCharacters(domain: string, brandDomain: string): boolean {
  const lookalikeMap: Record<string, string[]> = {
    'i': ['l', '1', '|'],
    'l': ['i', '1', '|'],
    '1': ['i', 'l', '|'],
    'o': ['0'],
    '0': ['o'],
    'rn': ['m'],
    'm': ['rn'],
    'vv': ['w'],
    'w': ['vv'],
  };
  
  if (domain.length !== brandDomain.length) return false;
  
  for (let i = 0; i < domain.length; i++) {
    const dChar = domain[i];
    const bChar = brandDomain[i];
    
    if (dChar !== bChar) {
      const lookalikes = lookalikeMap[dChar.toLowerCase()] || [];
      if (!lookalikes.includes(bChar.toLowerCase())) {
        // Check for multi-char lookalikes (rn vs m)
        if (i < domain.length - 1) {
          const twoChar = domain.substring(i, i + 2);
          const lookalikeTwo = lookalikeMap[twoChar.toLowerCase()];
          if (lookalikeTwo && lookalikeTwo.includes(bChar.toLowerCase())) {
            continue;
          }
        }
        return false;
      }
    }
  }
  
  return domain.toLowerCase() !== brandDomain.toLowerCase();
}

/**
 * Normalize a URL to extract domain information
 */
export function normalizeUrl(urlString: string): {
  normalized: string;
  domain: string;
  host: string;
  isPunycode: boolean;
  isIpAddress: boolean;
  subdomainDepth: number;
} {
  try {
    // Handle relative URLs
    if (!urlString.startsWith('http://') && !urlString.startsWith('https://') && !urlString.startsWith('mailto:')) {
      urlString = 'https://' + urlString;
    }
    
    const url = new URL(urlString);
    let host = url.hostname.toLowerCase();
    
    // Remove leading www.
    if (host.startsWith('www.')) {
      host = host.substring(4);
    }
    
    // Decode percent-encoding
    try {
      host = decodeURIComponent(host);
    } catch {
      // Ignore decode errors
    }
    
    // Check for punycode
    const isPunycode = host.includes('xn--');
    
    // Check if IP address
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    const isIpAddress = ipRegex.test(host);
    
    // Count subdomain depth
    const parts = host.split('.');
    const subdomainDepth = parts.length > 2 ? parts.length - 2 : 0;
    
    // Normalized domain (without subdomains for comparison)
    const domain = parts.length >= 2 
      ? parts.slice(-2).join('.')
      : host;
    
    return {
      normalized: host,
      domain,
      host,
      isPunycode,
      isIpAddress,
      subdomainDepth,
    };
  } catch (error) {
    // Fallback for invalid URLs
    return {
      normalized: urlString.toLowerCase(),
      domain: urlString.toLowerCase(),
      host: urlString.toLowerCase(),
      isPunycode: false,
      isIpAddress: false,
      subdomainDepth: 0,
    };
  }
}

/**
 * Extract URLs from text using regex
 */
export function extractUrlsFromText(text: string): string[] {
  const urlRegex = /(https?:\/\/[^\s<>"{}|\\^`\[\]]+|www\.[^\s<>"{}|\\^`\[\]]+|[a-z0-9.-]+\.[a-z]{2,}[^\s<>"{}|\\^`\[\]]*)/gi;
  const matches = text.match(urlRegex) || [];
  return matches.map(url => url.trim());
}

export interface UrlRiskSignals {
  signals: string[];
  riskScore: number;
  lookalikeBrand?: string;
}

/**
 * Analyze URL for risk signals
 */
export function analyzeUrlRisk(urlString: string, displayText?: string): UrlRiskSignals {
  const signals: string[] = [];
  let riskScore = 0;
  let lookalikeBrand: string | undefined;
  
  const normalized = normalizeUrl(urlString);
  
  // Punycode detection
  if (normalized.isPunycode) {
    signals.push('Contains punycode (xn--)');
    riskScore += 0.3;
  }
  
  // IP address
  if (normalized.isIpAddress) {
    signals.push('Uses IP address instead of domain');
    riskScore += 0.4;
  }
  
  // Suspicious TLD
  for (const tld of SUSPICIOUS_TLDS) {
    if (normalized.domain.endsWith(tld)) {
      signals.push(`Suspicious TLD: ${tld}`);
      riskScore += 0.2;
      break;
    }
  }
  
  // URL shortener
  for (const shortener of URL_SHORTENERS) {
    if (normalized.host.includes(shortener)) {
      signals.push(`URL shortener: ${shortener}`);
      riskScore += 0.25;
      break;
    }
  }
  
  // Excessive subdomains
  if (normalized.subdomainDepth > 3) {
    signals.push(`Excessive subdomains (${normalized.subdomainDepth})`);
    riskScore += 0.15;
  }
  
  // @ in URL
  if (urlString.includes('@')) {
    signals.push('Contains @ symbol');
    riskScore += 0.1;
  }
  
  // Lookalike detection
  for (const brandDomain of BRAND_DOMAINS) {
    const brandNormalized = normalizeUrl(brandDomain);
    const distance = levenshteinDistance(normalized.domain, brandNormalized.domain);
    const maxDistance = Math.max(2, Math.floor(brandNormalized.domain.length * 0.2));
    
    if (distance <= maxDistance && normalized.domain !== brandNormalized.domain) {
      if (hasLookalikeCharacters(normalized.domain, brandNormalized.domain) || distance <= 2) {
        signals.push(`Domain looks like ${brandDomain} (distance: ${distance})`);
        lookalikeBrand = brandDomain;
        riskScore += 0.5;
        break;
      }
    }
  }
  
  // Display text vs href mismatch
  if (displayText) {
    const displayNormalized = normalizeUrl(displayText);
    if (displayNormalized.domain && normalized.domain && 
        displayNormalized.domain !== normalized.domain &&
        displayNormalized.domain.length > 3) {
      signals.push(`Display text domain (${displayNormalized.domain}) differs from link (${normalized.domain})`);
      riskScore += 0.3;
    }
  }
  
  // Clamp risk score
  riskScore = Math.min(1.0, riskScore);
  
  return {
    signals,
    riskScore,
    lookalikeBrand,
  };
}
