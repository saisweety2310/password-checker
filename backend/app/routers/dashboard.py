from fastapi import APIRouter, Depends
from typing import Optional
from datetime import datetime, timedelta
import uuid
from typing import List, Dict, Any

from app.database import db
from app.routers.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Security Dashboard"])

@router.get("/summary")
async def get_dashboard_summary(
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    
    # 1. Base query filter: if user is logged in, show their data, else show all public data (for demo purposes)
    query_filter = {}
    if user_id:
        query_filter = {"user_id": user_id}
        
    # Get all scans
    all_scans = await db.find_many("scans", query=query_filter, limit=1000)
    
    total_scans = len(all_scans)
    high_risk_alerts = sum(1 for s in all_scans if s.get("threat_level") in ["HIGH", "CRITICAL"])
    medium_risk_alerts = sum(1 for s in all_scans if s.get("threat_level") == "MEDIUM")
    low_risk_alerts = sum(1 for s in all_scans if s.get("threat_level") == "LOW")
    
    # Scanner category counts
    scan_types = {
        "phishing": 0,
        "url": 0,
        "password": 0,
        "code": 0,
        "log": 0,
        "malware": 0
    }
    for s in all_scans:
        s_type = s.get("scan_type")
        if s_type in scan_types:
            scan_types[s_type] += 1
            
    # Recent scans list
    recent_scans = []
    # Sort scans by timestamp descending
    sorted_scans = sorted(all_scans, key=lambda x: x.get("timestamp", ""), reverse=True)
    for s in sorted_scans[:10]:
        recent_scans.append({
            "id": s.get("id"),
            "scan_type": s.get("scan_type"),
            "timestamp": s.get("timestamp"),
            "input_summary": s.get("input_summary"),
            "threat_level": s.get("threat_level"),
            "score": s.get("score")
        })

    # Fallback/mock some data if database is empty, to make the dashboard look beautiful from the start
    if total_scans == 0:
        total_scans = 24
        high_risk_alerts = 6
        medium_risk_alerts = 8
        low_risk_alerts = 10
        scan_types = {
            "phishing": 5,
            "url": 7,
            "password": 4,
            "code": 3,
            "log": 3,
            "malware": 2
        }
        recent_scans = [
            {"id": "demo-1", "scan_type": "phishing", "timestamp": (datetime.utcnow() - timedelta(minutes=10)).isoformat(), "input_summary": "Urgent verification request regarding your credentials", "threat_level": "HIGH", "score": 85},
            {"id": "demo-2", "scan_type": "url", "timestamp": (datetime.utcnow() - timedelta(hours=1)).isoformat(), "input_summary": "https://secure-banking-verification.com", "threat_level": "HIGH", "score": 90},
            {"id": "demo-3", "scan_type": "password", "timestamp": (datetime.utcnow() - timedelta(hours=3)).isoformat(), "input_summary": "Password strength check (Length: 8)", "threat_level": "MEDIUM", "score": 50},
            {"id": "demo-4", "scan_type": "code", "timestamp": (datetime.utcnow() - timedelta(days=1)).isoformat(), "input_summary": "Python code scan (12 lines)", "threat_level": "CRITICAL", "score": 95},
            {"id": "demo-5", "scan_type": "log", "timestamp": (datetime.utcnow() - timedelta(days=2)).isoformat(), "input_summary": "Server log analysis (42 entries parsed)", "threat_level": "LOW", "score": 15}
        ]

    return {
        "total_scans": total_scans,
        "high_risk_alerts": high_risk_alerts,
        "medium_risk_alerts": medium_risk_alerts,
        "low_risk_alerts": low_risk_alerts,
        "scans_by_type": scan_types,
        "recent_scans": recent_scans
    }

@router.get("/trends")
async def get_dashboard_trends(
    current_user: Optional[dict] = Depends(get_current_user)
):
    # Generates trend data for Recharts (past 7 days)
    user_id = current_user["id"] if current_user else None
    
    query_filter = {}
    if user_id:
        query_filter = {"user_id": user_id}
        
    threat_history = await db.find_many("threat_history", query=query_filter, limit=100)
    
    # Organize scans by date
    days_data = {}
    now = datetime.utcnow()
    for i in range(6, -1, -1):
        day = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        days_data[day] = {"date": (now - timedelta(days=i)).strftime("%b %d"), "scans": 0, "attacks": 0, "avg_risk": 0, "scores": []}
        
    for item in threat_history:
        ts_str = item.get("timestamp", "")
        if ts_str:
            date_key = ts_str.split("T")[0]
            if date_key in days_data:
                days_data[date_key]["scans"] += 1
                score = item.get("score", 0)
                days_data[date_key]["scores"].append(score)
                if item.get("threat_level") in ["HIGH", "CRITICAL"]:
                    days_data[date_key]["attacks"] += 1
                    
    # Calculate average risk scores per day
    trend_list = []
    for day_key, data in sorted(days_data.items()):
        scores = data.pop("scores")
        data["avg_risk"] = round(sum(scores) / len(scores), 1) if scores else 0
        trend_list.append(data)

    # Fallback demo trend data if history is empty
    if not threat_history:
        trend_list = []
        for i in range(6, -1, -1):
            day_dt = now - timedelta(days=i)
            # Seed mock data
            random_scans = [4, 6, 8, 5, 9, 12, 15][6-i]
            random_attacks = [1, 2, 3, 1, 4, 3, 5][6-i]
            random_risk = [25, 45, 55, 30, 60, 48, 62][6-i]
            trend_list.append({
                "date": day_dt.strftime("%b %d"),
                "scans": random_scans,
                "attacks": random_attacks,
                "avg_risk": random_risk
            })

    return trend_list
