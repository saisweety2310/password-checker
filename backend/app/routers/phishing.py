from fastapi import APIRouter, UploadFile, File, Form, Depends
from typing import Optional
from pydantic import BaseModel
from datetime import datetime
import re
import uuid

from app.database import db
from app.core.ai import generate_cyber_insight
from app.routers.auth import get_current_user

router = APIRouter(prefix="/scans/phishing", tags=["Phishing Email Detector"])

class PhishingRequest(BaseModel):
    content: str
    sender: Optional[str] = None

def extract_links(text: str) -> list:
    return re.findall(r'https?://[^\s<>"]+|www\.[^\s<>"]+', text)

def analyze_email_heuristics(content: str, sender: Optional[str] = None) -> dict:
    reasons = []
    score = 10
    
    # 1. Check for urgency and panic-inducing language
    urgency_keywords = [
        r'\burgent\b', r'\bimmediate\b', r'\baction required\b', r'\bsuspend(ed)?\b', 
        r'\bdeactivate(d)?\b', r'\bcompromise(d)?\b', r'\bsecurity alert\b', r'\bverify your account\b',
        r'\blogin immediately\b', r'\bwithin \d+ hours\b', r'\bclose your account\b'
    ]
    urgency_count = 0
    for pattern in urgency_keywords:
        if re.search(pattern, content, re.IGNORECASE):
            urgency_count += 1
            
    if urgency_count > 0:
        score += min(urgency_count * 15, 30)
        reasons.append("Urgent or threatening language detected")

    # 2. Check for links
    links = extract_links(content)
    if links:
        score += 20
        reasons.append("Contains active hyperlinks")
        
        # Check for suspicious domains in links
        suspicious_link_patterns = [
            r'bit\.ly', r'tinyurl\.com', r'goo\.gl', r'login', r'signin', 
            r'verify', r'update', r'secure', r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}'
        ]
        susp_link_count = 0
        for link in links:
            for pattern in suspicious_link_patterns:
                if re.search(pattern, link, re.IGNORECASE):
                    susp_link_count += 1
                    
        if susp_link_count > 0:
            score += min(susp_link_count * 15, 30)
            reasons.append("Contains suspicious or shortened URLs")

    # 3. Check for credential/financial requests
    cred_keywords = [
        r'\bpassword\b', r'\bpin\b', r'\bcredit card\b', r'\bssn\b', r'\bsocial security\b', 
        r'\bcredential\b', r'\bbank account\b', r'\brouting number\b', r'\bsecurity questions\b'
    ]
    cred_count = 0
    for keyword in cred_keywords:
        if re.search(keyword, content, re.IGNORECASE):
            cred_count += 1
            
    if cred_count > 0:
        score += min(cred_count * 15, 25)
        reasons.append("Asks for sensitive credentials or financial details")

    # 4. Sender reputation
    if sender:
        free_domains = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com"]
        sender_domain = sender.split("@")[-1].lower() if "@" in sender else ""
        if sender_domain in free_domains and ("bank" in content.lower() or "support" in content.lower() or "security" in content.lower()):
            score += 15
            reasons.append("Official looking message sent from a public domain")
            
        # Check for numeric sender domain
        if re.match(r'^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$', sender_domain):
            score += 20
            reasons.append("Sender domain is a raw IP address")

    # Limit score to 100
    score = min(score, 99)
    if not reasons:
        score = max(score - 5, 0)
        reasons.append("No obvious threat indicators found")

    threat_level = "LOW"
    if score >= 75:
        threat_level = "HIGH"
    elif score >= 40:
        threat_level = "MEDIUM"

    return {
        "score": score,
        "threat_level": threat_level,
        "reasons": reasons,
        "links_found": len(links)
    }

async def process_phishing_analysis(content: str, sender: Optional[str] = None, user_id: Optional[str] = None):
    # Run heuristics
    heuristics = analyze_email_heuristics(content, sender)
    
    # Prompt Gemini for detailed analysis
    prompt = f"""
    You are an expert Cybersecurity Phishing Analyst.
    Analyze the following email content and details for phishing risk:
    Sender: {sender or 'Unknown'}
    
    Email Content:
    ---
    {content}
    ---
    
    The heuristic scanner detected the following indicators: {', '.join(heuristics['reasons'])}
    Calculated threat score is {heuristics['score']}% (Threat Level: {heuristics['threat_level']}).
    
    Provide a professional, clear explanation in Markdown of:
    1. A summary of the threat level.
    2. Specific elements in the email that are suspicious.
    3. The potential impact if the user interacts with this email.
    4. Practical, step-by-step mitigation recommendations for the user.
    Keep the explanation crisp and actionable.
    """
    
    ai_explanation = await generate_cyber_insight(
        prompt=prompt,
        fallback_type="phishing",
        context={
            "score": heuristics["score"],
            "reasons": heuristics["reasons"]
        }
    )
    
    scan_result = {
        "id": str(uuid.uuid4()),
        "scan_type": "phishing",
        "timestamp": datetime.utcnow().isoformat(),
        "user_id": user_id,
        "input_summary": content[:100] + ("..." if len(content) > 100 else ""),
        "metadata": {
            "sender": sender,
            "char_count": len(content),
            "links_count": heuristics["links_found"]
        },
        "score": heuristics["score"],
        "threat_level": heuristics["threat_level"],
        "reasons": heuristics["reasons"],
        "ai_explanation": ai_explanation
    }
    
    # Save scan to database
    await db.insert_one("scans", scan_result)
    
    # Add to ThreatHistory for dashboard
    await db.insert_one("threat_history", {
        "id": str(uuid.uuid4()),
        "scan_id": scan_result["id"],
        "scan_type": "phishing",
        "threat_level": scan_result["threat_level"],
        "score": scan_result["score"],
        "timestamp": scan_result["timestamp"]
    })
    
    return scan_result

@router.post("/text")
async def scan_text(
    req: PhishingRequest, 
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    return await process_phishing_analysis(req.content, req.sender, user_id)

@router.post("/file")
async def scan_file(
    file: UploadFile = File(...),
    sender: Optional[str] = Form(None),
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    # Read file content
    contents = await file.read()
    email_text = contents.decode("utf-8", errors="ignore")
    
    # Extract sender from file if not explicitly provided
    if not sender:
        from_match = re.search(r'^From:\s*(.*)$', email_text, re.MULTILINE | re.IGNORECASE)
        if from_match:
            sender = from_match.group(1).strip()
            
    return await process_phishing_analysis(email_text, sender, user_id)
