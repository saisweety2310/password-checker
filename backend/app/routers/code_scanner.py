from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime
import re
import uuid

from app.database import db
from app.core.ai import generate_cyber_insight
from app.routers.auth import get_current_user

router = APIRouter(prefix="/scans/code", tags=["Secure Code Scanner"])

class CodeScanRequest(BaseModel):
    code: str
    language: str # "python", "javascript", "java", "cpp", "php"

# List of regex-based heuristic rules for each language
VULNERABILITY_RULES = [
    {
        "id": "SQLI",
        "name": "SQL Injection Risk",
        "severity": "Critical",
        "pattern": r'(select\s+.*\s+from\s+.*\s+where\s+.*[\+\%].*)|(execute\(\s*[\'\"].*where.*\s*\+\s*\w+\s*\))|(\.query\(\s*[\'\"].*where.*\s*\+\s*\w+\s*\))|(\$query\s*=\s*[\'\"].*where.*\s*\.\s*\$\w+)',
        "description": "Concatenating user inputs directly into database queries can allow SQL Injection, giving attackers read/write access to the database.",
        "fix": "Use parameterized/prepared statements instead of raw string formatting or concatenation."
    },
    {
        "id": "XSS",
        "name": "Cross-Site Scripting (XSS)",
        "severity": "High",
        "pattern": r'(innerHTML\s*=)|(document\.write\()|(dangerouslySetInnerHTML)|(echo\s+\$_GET)|(echo\s+\$_POST)|(print\(\s*request\.args)',
        "description": "Rendering untrusted inputs directly in the DOM or HTTP response allows injection of malicious scripts.",
        "fix": "Sanitize and HTML-encode all dynamic content, or use safe template bindings (e.g., textContent in JS, framework defaults)."
    },
    {
        "id": "HARDCODED_SECRETS",
        "name": "Hardcoded Credentials",
        "severity": "Critical",
        "pattern": r'(password|passwd|secret|api_key|token|private_key)\s*[:=]\s*[\'\"][a-zA-Z0-9_\-\@\#\$\%\^\&\*]{6,40}[\'\"]',
        "description": "Hardcoding credentials, connection strings, or API tokens exposes secrets to anyone with source code access.",
        "fix": "Load credentials securely at runtime via environment variables, secret vaults, or configuration servers."
    },
    {
        "id": "WEAK_HASHING",
        "name": "Weak Cryptographic Hashing",
        "severity": "Medium",
        "pattern": r'(md5\()|(sha1\()|(\.md5)|(hashlib\.md5)|(hashlib\.sha1)',
        "description": "Legacy hashing algorithms like MD5 or SHA-1 are cryptographically broken and vulnerable to collision attacks.",
        "fix": "Upgrade to secure hashing algorithms such as SHA-256, bcrypt, PBKDF2, or Argon2."
    },
    {
        "id": "DIR_TRAVERSAL",
        "name": "Path Traversal / Insecure File Open",
        "severity": "High",
        "pattern": r'(open\(\s*\w+\s*,\s*[\'\"]r[\'\"]\))|(file_get_contents\(\s*\$\w+\))|(system\()|(exec\()|(popen\()',
        "description": "Allowing file names or paths from user input without validation can lead to Path Traversal or remote command execution.",
        "fix": "Use safe path APIs, validate paths against an allowlist, or restrict file system permissions."
    }
]

def scan_code_heuristics(code: str, language: str) -> List[Dict[str, Any]]:
    findings = []
    lines = code.split("\n")
    
    for rule in VULNERABILITY_RULES:
        # We search line by line to locate line numbers
        for idx, line in enumerate(lines):
            # Ignore comment lines
            trimmed = line.strip()
            if trimmed.startswith(("#", "//", "/*", "*", "<?php //")) or trimmed == "":
                continue
                
            if re.search(rule["pattern"], line, re.IGNORECASE):
                findings.append({
                    "id": rule["id"],
                    "name": rule["name"],
                    "severity": rule["severity"],
                    "line": idx + 1,
                    "matched_code": trimmed[:120],
                    "description": rule["description"],
                    "fix": rule["fix"]
                })
                # Prevent duplicate listings of the same rule on the same line
    return findings

@router.post("")
async def scan_code(
    req: CodeScanRequest,
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    
    # Run heuristic scanning
    findings = scan_code_heuristics(req.code, req.language)
    
    # Calculate score
    if not findings:
        score = 0
        severity = "LOW"
    else:
        # Determine highest severity
        severities = [f["severity"] for f in findings]
        if "Critical" in severities:
            score = 95
            severity = "CRITICAL"
        elif "High" in severities:
            score = 75
            severity = "HIGH"
        else:
            score = 45
            severity = "MEDIUM"
            
    # Compile prompt for Gemini analysis
    findings_context = "\n".join([
        f"- Vuln: {f['name']} (Severity: {f['severity']}) on Line {f['line']}: '{f['matched_code']}'"
        for f in findings
    ])
    
    prompt = f"""
    You are an expert Application Security Engineer and Secure Code Auditor.
    Audit the following {req.language} code snippet for vulnerabilities:
    
    ```{req.language}
    {req.code}
    ```
    
    Our heuristic rules detected:
    {findings_context if findings else 'No obvious vulnerabilities detected.'}
    
    Please provide a thorough security analysis in Markdown:
    1. A summary of the security posture of this snippet.
    2. Deep-dive explanation for each vulnerability found, referencing line numbers. Explain why it is a threat (e.g., OWASP top 10).
    3. Refactored SECURE code: Show the exact code snippet corrected to be secure, with comments explaining the fixes.
    4. Best practices for secure development in {req.language}.
    """
    
    ai_explanation = await generate_cyber_insight(
        prompt=prompt,
        fallback_type="code_scanner",
        context={
            "vulns": [{
                "name": f["name"],
                "severity": f["severity"],
                "line": f["line"],
                "pattern": f["matched_code"]
            } for f in findings]
        }
    )
    
    scan_result = {
        "id": str(uuid.uuid4()),
        "scan_type": "code",
        "timestamp": datetime.utcnow().isoformat(),
        "user_id": user_id,
        "input_summary": f"{req.language.upper()} code scan ({len(req.code.splitlines())} lines)",
        "metadata": {
            "language": req.language,
            "line_count": len(req.code.splitlines()),
            "findings_count": len(findings)
        },
        "score": score, # Risk score
        "threat_level": severity,
        "reasons": [f"{f['name']} (Line {f['line']})" for f in findings] if findings else ["No code vulnerabilities detected"],
        "findings": findings,
        "ai_explanation": ai_explanation
    }
    
    await db.insert_one("scans", scan_result)
    
    # Save threat record
    await db.insert_one("threat_history", {
        "id": str(uuid.uuid4()),
        "scan_id": scan_result["id"],
        "scan_type": "code",
        "threat_level": scan_result["threat_level"],
        "score": scan_result["score"],
        "timestamp": scan_result["timestamp"]
    })
    
    return scan_result
