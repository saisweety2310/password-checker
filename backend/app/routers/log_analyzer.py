from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from datetime import datetime
from typing import Optional
import re
import uuid
from typing import List, Dict, Any

from app.database import db
from app.core.ai import generate_cyber_insight
from app.routers.auth import get_current_user

router = APIRouter(prefix="/scans/logs", tags=["Server Log Analyzer"])

# Regular expressions for log patterns
# Standard Apache/Nginx Combined Log Format: 
# 127.0.0.1 - - [10/Oct/2000:13:55:36 -0700] "GET /index.html HTTP/1.0" 200 2326
COMBINED_LOG_REGEX = re.compile(
    r'(?P<ip>\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\s+\S+\s+\S+\s+\[(?P<time>[^\]]+)\]\s+"(?P<method>\S+)\s+(?P<url>\S+)\s+(?P<protocol>[^"]+)"\s+(?P<status>\d{3})\s+(?P<bytes>\S+)'
)

def parse_log_line(line: str) -> Optional[Dict[str, Any]]:
    # Try standard combined log parsing
    match = COMBINED_LOG_REGEX.match(line)
    if match:
        return match.groupdict()
        
    # Fallback to simple parser for syslog/auth.log or unstructured logs
    # e.g., "Jul 27 19:15:21 server sshd[1234]: Failed password for invalid user admin from 192.168.1.100 port 54321 ssh2"
    ip_match = re.search(r'(?P<ip>\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})', line)
    if ip_match:
        ip = ip_match.group("ip")
        # Try to infer if failed login
        is_failure = "fail" in line.lower() or "invalid" in line.lower() or "error" in line.lower()
        method = "SSH" if "sshd" in line.lower() else "UNK"
        status = "401" if is_failure else "200"
        return {
            "ip": ip,
            "time": datetime.utcnow().strftime("%d/%b/%Y:%H:%M:%S +0000"),
            "method": method,
            "url": "SSHD / System Auth",
            "protocol": "N/A",
            "status": status,
            "bytes": "0",
            "raw": line
        }
    return None

def analyze_logs_heuristics(lines: List[str]) -> Dict[str, Any]:
    total_scanned = 0
    failed_logins = 0
    blocked_ips = set()
    alerts = []
    
    # Track statistics per IP
    ip_stats = {} # IP -> {requests: int, failures: int, malicious_requests: int}
    
    # Detection criteria
    # SQLi strings in URL
    sqli_pattern = re.compile(r'(union\s+select)|(select\s+.*\s+from)|(concat\()|(\'\s+or\s+\'\d+\'\s*=\s*\'\d+)|(order\s+by)', re.IGNORECASE)
    # XSS strings
    xss_pattern = re.compile(r'(<script>)|(%3Cscript%3E)|(javascript:)|(onerror=)|(onload=)', re.IGNORECASE)
    # Directory Traversal
    traversal_pattern = re.compile(r'(\.\.\/)|(\.\.\\)|(etc/passwd)|(win\.ini)|(boot\.ini)', re.IGNORECASE)

    for idx, line in enumerate(lines):
        line = line.strip()
        if not line:
            continue
            
        parsed = parse_log_line(line)
        if not parsed:
            continue
            
        total_scanned += 1
        ip = parsed["ip"]
        status = parsed["status"]
        url = parsed["url"]
        
        # Initialize IP stats
        if ip not in ip_stats:
            ip_stats[ip] = {"requests": 0, "failures": 0, "attacks": 0}
            
        ip_stats[ip]["requests"] += 1
        
        # 1. Check Login Failures
        # 401 Unauthorized or 403 Forbidden or custom failed strings
        is_login_failure = (status in ["401", "403"]) or ("/login" in url.lower() and status == "200" and "fail" in line.lower())
        if is_login_failure or "failed password" in line.lower():
            failed_logins += 1
            ip_stats[ip]["failures"] += 1
            
            # Check for Brute Force (>= 5 failures from single IP)
            if ip_stats[ip]["failures"] == 5:
                blocked_ips.add(ip)
                alerts.append({
                    "type": "Brute Force Attempt",
                    "ip": ip,
                    "timestamp": parsed["time"],
                    "description": f"IP {ip} performed 5+ consecutive failed authentication attempts.",
                    "severity": "High"
                })

        # 2. Check Web Attacks in URL query parameters
        attack_type = None
        if sqli_pattern.search(url) or sqli_pattern.search(line):
            attack_type = "SQL Injection Payload"
        elif xss_pattern.search(url) or xss_pattern.search(line):
            attack_type = "Cross-Site Scripting (XSS)"
        elif traversal_pattern.search(url) or traversal_pattern.search(line):
            attack_type = "Path Traversal Probe"
            
        if attack_type:
            ip_stats[ip]["attacks"] += 1
            blocked_ips.add(ip)
            alerts.append({
                "type": attack_type,
                "ip": ip,
                "timestamp": parsed["time"],
                "description": f"IP {ip} targeted '{url}' with signature pattern.",
                "severity": "Critical"
            })
            
        # 3. Check DDoS / Volumetric Pattern (> 50 requests from a single IP)
        if ip_stats[ip]["requests"] == 60:
            blocked_ips.add(ip)
            alerts.append({
                "type": "Potential DDoS/Spam Vector",
                "ip": ip,
                "timestamp": parsed["time"],
                "description": f"IP {ip} exceeded volumetric rate threshold (>50 requests).",
                "severity": "Medium"
            })

    # Timeline bucketing (create standard line graph points)
    timeline_points = []
    # Take up to 10 parsed log timestamps to distribute in charts
    timeline_data = {}
    for idx, line in enumerate(lines[:100]): # Limit scan search for chart plotting
        parsed = parse_log_line(line)
        if parsed:
            time_str = parsed["time"].split(" ")[0] # extract timestamp
            timeline_data[time_str] = timeline_data.get(time_str, 0) + 1
            
    for t_str, count in sorted(timeline_data.items()):
        timeline_points.append({"time": t_str, "requests": count})

    return {
        "total_scanned": total_scanned,
        "failed_logins": failed_logins,
        "blocked_ips_count": len(blocked_ips),
        "blocked_ips": list(blocked_ips),
        "alerts": alerts,
        "timeline": timeline_points,
        "ip_breakdown": [{"ip": k, **v} for k, v in ip_stats.items() if v["failures"] > 0 or v["attacks"] > 0]
    }

@router.post("")
async def analyze_log_file(
    file: UploadFile = File(...),
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    
    # Read file content
    contents = await file.read()
    log_content = contents.decode("utf-8", errors="ignore")
    lines = log_content.splitlines()
    
    if len(lines) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    # Run analysis
    results = analyze_logs_heuristics(lines)
    
    # Determine risk scoring
    risk_score = 0
    if len(results["alerts"]) > 0:
        severities = [a["severity"] for a in results["alerts"]]
        if "Critical" in severities:
            risk_score = 90
        elif "High" in severities:
            risk_score = 70
        else:
            risk_score = 40
            
    risk_score = min(risk_score + min(results["failed_logins"], 10), 100)
    threat_level = "LOW"
    if risk_score >= 70:
        threat_level = "HIGH"
    elif risk_score >= 35:
        threat_level = "MEDIUM"

    # Call Gemini to summarize findings
    alerts_context = "\n".join([
        f"- {a['type']} from {a['ip']} at {a['timestamp']}: {a['description']} (Severity: {a['severity']})"
        for a in results["alerts"][:15] # Limit context window sizing
    ])
    
    prompt = f"""
    You are an expert Security Operations Center (SOC) Lead Analyst.
    Summarize the findings of this server log scan:
    Total Scanned Lines: {results['total_scanned']}
    Total Failed Logins: {results['failed_logins']}
    Unique Blocked/Flagged IPs: {results['blocked_ips_count']} (Offending IPs: {', '.join(results['blocked_ips'][:10])})
    
    Critical Security Alerts Detected:
    {alerts_context if results['alerts'] else 'No anomalies or threat patterns detected.'}
    
    Please provide a concise Markdown executive SOC briefing containing:
    1. Threat Summary: Overview of the attack vectors identified (DDoS, Brute force, SQLi, etc.).
    2. Detailed Timeline analysis: Explain the pattern of these actions.
    3. Firewall rules & configuration settings recommendation (e.g. Fail2Ban rules, IP tables, reverse proxy rules, rate-limits) to mitigate these specific threats.
    4. Key recommendations for server hardening.
    """
    
    ai_explanation = await generate_cyber_insight(
        prompt=prompt,
        fallback_type="log_analyzer",
        context={
            "alerts": results["alerts"],
            "failed_logins": results["failed_logins"]
        }
    )
    
    scan_result = {
        "id": str(uuid.uuid4()),
        "scan_type": "log",
        "timestamp": datetime.utcnow().isoformat(),
        "user_id": user_id,
        "input_summary": f"Server log analysis ({results['total_scanned']} entries parsed)",
        "metadata": {
            "total_requests": results["total_scanned"],
            "failed_logins": results["failed_logins"],
            "flagged_ips": results["blocked_ips_count"]
        },
        "score": risk_score,
        "threat_level": threat_level,
        "reasons": [f"{a['type']} from {a['ip']}" for a in results["alerts"][:5]] if results["alerts"] else ["No server threats detected"],
        "analysis_data": results,
        "ai_explanation": ai_explanation
    }
    
    await db.insert_one("scans", scan_result)
    
    # Save threat history
    await db.insert_one("threat_history", {
        "id": str(uuid.uuid4()),
        "scan_id": scan_result["id"],
        "scan_type": "log",
        "threat_level": scan_result["threat_level"],
        "score": scan_result["score"],
        "timestamp": scan_result["timestamp"]
    })
    
    return scan_result
