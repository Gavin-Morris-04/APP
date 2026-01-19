"""
FastAPI server for ML-based email phishing detection
MVP implementation with deterministic scoring (TODO: integrate RoBERTa/perplexity model)
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import re

app = FastAPI(title="Phishing Detector API")

# CORS middleware to allow extension to call API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to chrome-extension://* and localhost
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class LinkRequest(BaseModel):
    text: Optional[str] = None
    href: str

class ScoreEmailRequest(BaseModel):
    subject: str
    body_redacted: str
    links: List[LinkRequest]
    stylometry: Dict[str, float]
    metadata: Dict[str, Any]

class HighlightResponse(BaseModel):
    sentence: str
    score: float

class ScoreEmailResponse(BaseModel):
    ml_score: float
    phishing_score: float
    reasons: List[str]
    highlights: List[HighlightResponse]

# Brand domains for lookalike detection (same as extension)
BRAND_DOMAINS = [
    'paypal.com', 'google.com', 'microsoft.com', 'apple.com', 'chase.com',
    'amazon.com', 'ebay.com', 'facebook.com', 'twitter.com', 'instagram.com',
]

# Urgency phrases
URGENCY_PHRASES = [
    'urgent', 'immediately', 'asap', 'action required', 'final notice',
    'expires today', 'expires soon', 'limited time', 'act now', 'don\'t delay',
]

# Credential phrases
CREDENTIAL_PHRASES = [
    'password', 'login', 'verify', 'verify your account', 'confirm identity',
    'account locked', 'account suspended', 'update your account',
]

# Financial phrases
FINANCIAL_PHRASES = [
    'wire transfer', 'wire', 'invoice', 'payment', 'gift cards', 'bitcoin',
    'refund', 'tax refund', 'irs', 'bank account', 'credit card',
]

def contains_phrases(text: str, phrases: List[str]) -> int:
    """Count how many phrases appear in text"""
    text_lower = text.lower()
    count = 0
    for phrase in phrases:
        if phrase.lower() in text_lower:
            count += 1
    return count

def check_lookalike_domain(domain: str) -> Optional[str]:
    """Check if domain looks like a brand domain"""
    domain_lower = domain.lower()
    for brand in BRAND_DOMAINS:
        if domain_lower != brand.lower() and brand.lower() in domain_lower:
            return brand
        # Simple Levenshtein-like check (simplified)
        if len(domain_lower) == len(brand.lower()):
            diff = sum(c1 != c2 for c1, c2 in zip(domain_lower, brand.lower()))
            if diff <= 2:
                return brand
    return None

def extract_sentences(text: str) -> List[str]:
    """Extract sentences from text"""
    sentences = re.split(r'[.!?]+\s+', text)
    return [s.strip() for s in sentences if s.strip()]

def score_sentence(sentence: str) -> float:
    """Score a sentence for suspiciousness"""
    score = 0.0
    sentence_lower = sentence.lower()
    
    if contains_phrases(sentence_lower, URGENCY_PHRASES) > 0:
        score += 0.3
    if contains_phrases(sentence_lower, CREDENTIAL_PHRASES) > 0:
        score += 0.4
    if contains_phrases(sentence_lower, FINANCIAL_PHRASES) > 0:
        score += 0.3
    if 'http' in sentence_lower:
        score += 0.2
    if re.search(r'[!?]{2,}', sentence):
        score += 0.2
    
    return min(1.0, score)

@app.post("/score_email", response_model=ScoreEmailResponse)
async def score_email(request: ScoreEmailRequest):
    """
    Score email for phishing risk using deterministic heuristics.
    TODO: Replace with RoBERTa/perplexity-based ML model.
    """
    ml_score = 0.2  # Base score
    
    reasons = []
    
    # Analyze stylometry features
    urgency_count = request.stylometry.get('urgencyPhraseCount', 0)
    credential_count = request.stylometry.get('credentialPhraseCount', 0)
    financial_count = request.stylometry.get('financialPhraseCount', 0)
    link_density = request.stylometry.get('linkDensity', 0)
    
    if urgency_count > 0:
        ml_score += min(0.1, urgency_count * 0.02)
        reasons.append(f"Contains {urgency_count} urgency phrase(s)")
    
    if credential_count > 0:
        ml_score += min(0.15, credential_count * 0.03)
        reasons.append(f"Contains {credential_count} credential request phrase(s)")
    
    if financial_count > 0:
        ml_score += min(0.1, financial_count * 0.02)
        reasons.append(f"Contains {financial_count} financial phrase(s)")
    
    if link_density > 0.1:
        ml_score += min(0.15, (link_density - 0.1) * 2)
        reasons.append("High link density")
    
    # Analyze links
    risky_links = []
    for link in request.links:
        domain_match = re.search(r'https?://(?:www\.)?([^/]+)', link.href)
        if domain_match:
            domain = domain_match.group(1).lower()
            lookalike = check_lookalike_domain(domain)
            if lookalike:
                ml_score += 0.2
                reasons.append(f"Link domain looks like {lookalike}")
                risky_links.append(link.href)
    
    # Analyze body text
    body_lower = request.body_redacted.lower()
    if contains_phrases(body_lower, URGENCY_PHRASES) > 0:
        ml_score += 0.05
    if contains_phrases(body_lower, CREDENTIAL_PHRASES) > 0:
        ml_score += 0.1
    
    # Clamp score
    ml_score = min(1.0, ml_score)
    
    # Generate highlights (suspicious sentences)
    sentences = extract_sentences(request.body_redacted)
    highlights = []
    for sentence in sentences:
        score = score_sentence(sentence)
        if score > 0.2:
            highlights.append(HighlightResponse(sentence=sentence, score=score))
    
    # Sort by score and take top 3
    highlights.sort(key=lambda x: x.score, reverse=True)
    highlights = highlights[:3]
    
    # Limit reasons
    reasons = reasons[:5]
    
    return ScoreEmailResponse(
        ml_score=ml_score,
        phishing_score=ml_score,  # Same as ml_score for MVP
        reasons=reasons,
        highlights=highlights,
    )

@app.get("/")
async def root():
    return {"message": "Phishing Detector API", "version": "1.0.0"}

@app.get("/health")
async def health():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
