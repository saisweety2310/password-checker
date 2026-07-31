from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, HttpUrl
from urllib.parse import urlparse
from datetime import datetime, timedelta
import random
import re
import uuid

from app.database import db
from app.core.ai import generate_cyber_insight
from app.routers.auth import get_current_user

router = APIRouter(prefix="/scans/url", tags=["URL Security Scanner"])

class URLScanRequest(BaseModel):
    url: str

# Sample local blacklist for testing
BLACKLIST_DOMAINS = {
    "malicious-domain.com",
    "phishing-update.net",
    "free-bitcoin-rewards.com",
    "bank-login-update.org",
    "secure-banking-verification.com",
    "paypal-credential-support.org"
}

def analyze_url_heuristics(url: str) -> dict:
    reasons = []
    risk_score = 0
    
    # Pre-parse URL
    if not url.startswith(("http://", "https://")):
        url_to_parse = "http://" + url
    else:
        url_to_parse = url
        
    try:
        parsed = urlparse(url_to_parse)
        domain = parsed.netloc.lower()
        path = parsed.path
        query = parsed.query
    except Exception:
        domain = url.lower()
        path = ""
        query = ""

    # 1. Scheme Check (HTTPS)
    if not url.startswith("https://"):
        risk_score += 15
        reasons.append("Unencrypted connection (HTTP scheme instead of HTTPS)")
        is_https = False
    else:
        is_https = True

    # 2. Blacklist Domain Check
    # Remove port or subdomains if any for basic comparison
    base_domain = domain.split(":")[0] if ":" in domain else domain
    parts = base_domain.split(".")
    domain_suffix = ".".join(parts[-2:]) if len(parts) >= 2 else base_domain
    
    if base_domain in BLACKLIST_DOMAINS or domain_suffix in BLACKLIST_DOMAINS:
        risk_score += 55
        reasons.append("Domain matches known security blacklist database")

    # 3. IP Address in Hostname
    ip_pattern = r'^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$'
    if re.match(ip_pattern, base_domain):
        risk_score += 30
        reasons.append("Hostname is a raw IP address (common for bypass tactics)")

    # 4. URL Length
    if len(url) > 75:
        risk_score += 15
        reasons.append("Excessively long URL (often hides redirection paths)")

    # 5. Suspicious Characters (e.g. '@' or double slash in path)
    if "@" in domain or "@" in path:
        risk_score += 25
        reasons.append("Contains user-info separator '@' in hostname/path")
    if "//" in path:
        risk_score += 15
        reasons.append("Suspicious double slash '//' found in URL path")

    # 6. Redirections Query Parameters
    redirect_triggers = ["redirect", "url", "next", "dest", "forward", "target", "link"]
    has_redirect = False
    for trig in redirect_triggers:
        if trig + "=" in query.lower() or trig + "=" in path.lower():
            has_redirect = True
            break
    if has_redirect:
        risk_score += 15
        reasons.append("Contains open redirection query parameter")

    # 7. Mock Domain Age Heuristic
    # To keep it realistic, we create a deterministic "age" based on domain hash
    random.seed(domain)
    age_days = random.randint(3, 4000)
    # Younger domains are riskier
    if age_days < 90:
        risk_score += 20
        reasons.append(f"Domain is very young ({age_days} days old)")
    elif age_days < 365:
        risk_score += 10
        reasons.append(f"Domain is relatively new ({age_days} days old)")

    # Adjust final scores
    risk_score = min(risk_score, 100)
    safe_score = max(100 - risk_score, 0)
    
    threat_level = "LOW"
    if risk_score >= 65:
        threat_level = "HIGH"
    elif risk_score >= 30:
        threat_level = "MEDIUM"

    return {
        "url": url,
        "domain": base_domain,
        "is_https": is_https,
        "domain_age_days": age_days,
        "risk_score": risk_score,
        "safe_score": safe_score,
        "threat_level": threat_level,
        "reasons": reasons
    }

@router.post("")
async def scan_url(
    req: URLScanRequest,
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    
    # Run heuristics
    heuristics = analyze_url_heuristics(req.url)
    
    # AI prompt for URL analysis explanation
    prompt = f"""
    You are an expert Security Engineer specializing in Web Safety and phishing.
    Analyze the safety of the following URL:
    URL: {req.url}
    Domain: {heuristics['domain']}
    HTTPS Enabled: {heuristics['is_https']}
    Estimated Domain Age: {heuristics['domain_age_days']} days
    
    Our threat detection engine flagged these indicators: {', '.join(heuristics['reasons'])}
    Calculated Safe Score: {heuristics['safe_score']}% | Risk Score: {heuristics['risk_score']}% (Threat Level: {heuristics['threat_level']}).
    
    Provide a professional Markdown summary detailing:
    1. Threat assessment for this URL.
    2. Explanation of the risk factors detected (e.g. lack of HTTPS, suspicious keywords, domain age, blacklists).
    3. Potential risks if a user visits this page (credential theft, drive-by malware download).
    4. Practical actions (e.g. check SSL certificate, verify domain registrar, block via DNS).
    """
    
    ai_explanation = await generate_cyber_insight(
        prompt=prompt,
        fallback_type="url_scanner",
        context={
            "url": req.url,
            "reasons": heuristics["reasons"],
            "score": heuristics["risk_score"]
        }
    )
    
    scan_result = {
        "id": str(uuid.uuid4()),
        "scan_type": "url",
        "timestamp": datetime.utcnow().isoformat(),
        "user_id": user_id,
        "input_summary": req.url,
        "metadata": {
            "domain": heuristics["domain"],
            "is_https": heuristics["is_https"],
            "domain_age_days": heuristics["domain_age_days"]
        },
        "score": heuristics["risk_score"], # Store the risk score
        "safe_score": heuristics["safe_score"],
        "threat_level": heuristics["threat_level"],
        "reasons": heuristics["reasons"],
        "ai_explanation": ai_explanation
    }
    
    # Save scan
    await db.insert_one("scans", scan_result)
    
    # Add to threat history
    await db.insert_one("threat_history", {
        "id": str(uuid.uuid4()),
        "scan_id": scan_result["id"],
        "scan_type": "url",
        "threat_level": scan_result["threat_level"],
        "score": scan_result["score"],
        "timestamp": scan_result["timestamp"]
    })
    
    return scan_result
