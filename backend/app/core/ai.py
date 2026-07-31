import os
import json
from typing import Dict, Any, List
import google.generativeai as genai
from app.core.config import settings

# Initialize Gemini if key is provided
if settings.GEMINI_API_KEY:
    try:
        genai.configure(api_key=settings.GEMINI_API_KEY)
        print("Gemini API configured successfully.")
    except Exception as e:
        print(f"Error configuring Gemini API: {e}")
else:
    print("No GEMINI_API_KEY found. Running in heuristic/fallback AI mode.")

async def generate_cyber_insight(prompt: str, fallback_type: str, context: Dict[str, Any] = None) -> str:
    """
    Calls Gemini API to generate explanation or feedback.
    Falls back to a structured rule-based generator if key is missing.
    """
    if settings.GEMINI_API_KEY:
        try:
            # Using the fast & stable gemini-1.5-flash model
            model = genai.GenerativeModel("gemini-1.5-flash")
            response = model.generate_content(prompt)
            if response and response.text:
                return response.text.strip()
        except Exception as e:
            print(f"Gemini API invocation failed: {e}. Using fallback generator...")

    # HEURISTIC FALLBACKS
    context = context or {}
    if fallback_type == "phishing":
        score = context.get("score", 50)
        reasons = context.get("reasons", [])
        reasons_str = ", ".join(reasons)
        return (
            f"Based on heuristic security analysis, this email has a threat score of {score}%. "
            f"Key risk triggers detected: {reasons_str}. "
            "The content exhibits common phishing characteristics such as suspicious links, urgency patterns, "
            "or credentials inquiry. We recommend verification of the sender through secondary channels. "
            "Do not click any embedded links or provide sensitive credentials."
        )
        
    elif fallback_type == "url_scanner":
        url = context.get("url", "")
        reasons = context.get("reasons", [])
        score = context.get("score", 50)
        reasons_str = ", ".join(reasons) if reasons else "Generic characteristics"
        return (
            f"The scanner evaluated '{url}' and estimated a risk score of {score}%. "
            f"Identified indicators: {reasons_str}. "
            "Always inspect redirect chains, verify HTTPS certificates, and look for homograph spoofing "
            "(e.g., Cyrillic characters mimicking standard domain letters) which are common tactics for credential stealing."
        )
        
    elif fallback_type == "code_scanner":
        vulns = context.get("vulns", [])
        if not vulns:
            return "No obvious security vulnerabilities were detected in this code snippet. However, practice safe coding guidelines."
        
        remedy_text = "### Code Vulnerability Report (Heuristic Fallback)\n\n"
        for v in vulns:
            remedy_text += (
                f"#### Vulnerability: {v['name']}\n"
                f"- **Severity**: {v['severity']}\n"
                f"- **Location**: Line {v['line']}\n"
                f"- **Risk Description**: The code matches pattern '{v['pattern']}'. This could allow attackers to bypass security layers.\n"
                f"- **Mitigation**: Use parameterized queries, sanitize inputs, use secure cryptography libraries, and perform regular audits.\n\n"
            )
        return remedy_text
        
    elif fallback_type == "log_analyzer":
        alerts = context.get("alerts", [])
        return (
            f"Log Analysis Summary: Scanned server access records. "
            f"Detected {len(alerts)} suspicious behaviors including failed logins and potential brute force attempts. "
            "Recommendation: Enable rate limiting, restrict access to management ports, block offending IPs on the firewall, and configure MFA."
        )
        
    elif fallback_type == "assistant":
        query = context.get("query", "")
        return (
            f"Here is information regarding your query: '{query}'.\n\n"
            "This concept is highly relevant to security. Common defense-in-depth principles advise:\n"
            "1. Validate all inputs at the API/App boundary.\n"
            "2. Implement least privilege access model.\n"
            "3. Maintain updated dependencies and scan for CVEs.\n"
            "4. For reference, review the OWASP Top Ten security guides."
        )
        
    return "CyberShield AI security analyzer fallback explanation. Please check your GEMINI_API_KEY configuration for deep AI capabilities."
