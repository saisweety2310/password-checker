from fastapi import APIRouter, Depends
from typing import Optional
from pydantic import BaseModel
import re
import math
import uuid
from datetime import datetime

from app.database import db
from app.routers.auth import get_current_user

router = APIRouter(prefix="/scans/password", tags=["Password Analyzer"])

class PasswordRequest(BaseModel):
    password: str

# Small common password dictionary for fast matching
DICTIONARY_WORDS = {
    "password", "123456", "12345678", "123456789", "12345", "qwerty", "admin", 
    "welcome", "letmein", "hello", "shadow", "monkey", "dragon", "security", 
    "cyber", "shield", "root", "guest", "iloveyou", "password123", "football"
}

def calculate_password_strength(password: str) -> dict:
    suggestions = []
    
    # 1. Base Character Pools
    has_upper = bool(re.search(r'[A-Z]', password))
    has_lower = bool(re.search(r'[a-z]', password))
    has_digit = bool(re.search(r'\d', password))
    has_symbol = bool(re.search(r'[^A-Za-z0-9]', password))
    
    pool_size = 0
    if has_lower: pool_size += 26
    if has_upper: pool_size += 26
    if has_digit: pool_size += 10
    if has_symbol: pool_size += 33 # Standard special chars
    
    if pool_size == 0:
        pool_size = 1 # Fallback
        
    length = len(password)
    
    # Calculate Entropy: E = L * log2(R)
    entropy = length * math.log2(pool_size) if length > 0 else 0
    
    # 2. Check Dictionary Match
    lower_pw = password.lower()
    in_dictionary = False
    
    # Exact match
    if lower_pw in DICTIONARY_WORDS:
        in_dictionary = True
        suggestions.append("Password is a common dictionary word. Avoid using dictionary words.")
        
    # Substring dictionary check
    else:
        for word in DICTIONARY_WORDS:
            if len(word) >= 4 and word in lower_pw:
                in_dictionary = True
                suggestions.append(f"Contains common dictionary word sequence: '{word}'.")
                break

    # 3. Add Suggestions
    if length < 8:
        suggestions.append("Increase length to at least 8 characters (16+ recommended).")
    elif length < 16:
        suggestions.append("Consider using 16+ characters for quantum-safe security.")
        
    if not has_upper:
        suggestions.append("Include uppercase letters (A-Z).")
    if not has_lower:
        suggestions.append("Include lowercase letters (a-z).")
    if not has_digit:
        suggestions.append("Include numbers (0-9).")
    if not has_symbol:
        suggestions.append("Include special symbols (e.g. @, #, $, %, etc.).")

    # 4. Strength Classification based on Entropy
    # Penalize heavily if in dictionary
    effective_entropy = entropy
    if in_dictionary:
        effective_entropy = max(effective_entropy - 30, 10)
        
    strength = "Weak"
    score = 0 # 0-100 scale
    
    if length == 0:
        strength = "Empty"
        score = 0
    elif effective_entropy < 30:
        strength = "Weak"
        score = int(effective_entropy * 1.3)
    elif effective_entropy < 55:
        strength = "Medium"
        score = int(35 + (effective_entropy - 30) * 1.2)
    elif effective_entropy < 80:
        strength = "Strong"
        score = int(65 + (effective_entropy - 55) * 1.0)
    else:
        strength = "Very Strong"
        score = min(int(90 + (effective_entropy - 80) * 0.4), 100)

    # Make sure score stays in range
    score = max(0, min(score, 100))

    # 5. Crack Time Estimation
    # Guesses per second
    # Online attack (rate limited): 100 guesses/sec
    # Offline attack (fast hash cracking like bcrypt/md5 with hardware): 10^10 guesses/sec
    guesses_to_crack = 2**(entropy - 1) if entropy > 0 else 0
    if in_dictionary:
        # If dictionary matching, cracking is nearly instantaneous
        guesses_to_crack = min(guesses_to_crack, 1000)

    online_sec = guesses_to_crack / 100
    offline_sec = guesses_to_crack / 10**10

    def format_time(seconds: float) -> str:
        if seconds <= 0:
            return "Instant"
        elif seconds < 1:
            return "Under a second"
        elif seconds < 60:
            return f"{int(seconds)} seconds"
        elif seconds < 3600:
            return f"{int(seconds / 60)} minutes"
        elif seconds < 86400:
            return f"{int(seconds / 3600)} hours"
        elif seconds < 31536000:
            return f"{int(seconds / 86400)} days"
        elif seconds < 31536000 * 1000:
            return f"{int(seconds / 31536000)} years"
        else:
            # Century / Millennium
            years = seconds / 31536000
            if years < 10**6:
                return f"{int(years/1000)}k years"
            elif years < 10**9:
                return f"{int(years/10**6)} million years"
            else:
                return f"{int(years/10**9)} billion years"

    crack_time_online = format_time(online_sec)
    crack_time_offline = format_time(offline_sec)

    return {
        "length": length,
        "entropy_bits": round(entropy, 2),
        "strength": strength,
        "score": score,
        "pool_size": pool_size,
        "has_upper": has_upper,
        "has_lower": has_lower,
        "has_digit": has_digit,
        "has_symbol": has_symbol,
        "in_dictionary": in_dictionary,
        "crack_time_online": crack_time_online,
        "crack_time_offline": crack_time_offline,
        "suggestions": suggestions if suggestions else ["Password meets standard security requirements."]
    }

@router.post("")
async def scan_password(
    req: PasswordRequest,
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    
    analysis = calculate_password_strength(req.password)
    
    # Save a record of the password audit (NEVER SAVE THE PLAIN PASSWORD FOR SECURITY!)
    # We save only the length, strength, score, and complexity metadata.
    # This is a critical security rule: never save raw audited passwords.
    scan_result = {
        "id": str(uuid.uuid4()),
        "scan_type": "password",
        "timestamp": datetime.utcnow().isoformat(),
        "user_id": user_id,
        "input_summary": f"Password strength check (Length: {analysis['length']})",
        "metadata": {
            "length": analysis["length"],
            "entropy_bits": analysis["entropy_bits"],
            "strength": analysis["strength"],
            "score": analysis["score"]
        },
        # For password analyzer, high score is good (safe), so threat_level is inversely proportional
        "score": 100 - analysis["score"], # Risk score = 100 - Safe score
        "threat_level": "LOW" if analysis["score"] >= 80 else ("MEDIUM" if analysis["score"] >= 45 else "HIGH"),
        "reasons": analysis["suggestions"],
        "ai_explanation": (
            f"Your password has a strength level of **{analysis['strength']}** ({analysis['entropy_bits']} bits of entropy). "
            f"In an online scenario (100 guesses/sec), it would take approximately **{analysis['crack_time_online']}** to crack. "
            f"In an offline scenario (10,000,000,000 guesses/sec), it would take **{analysis['crack_time_offline']}** to crack. "
            f"Suggestions to improve: {', '.join(analysis['suggestions'])}"
        )
    }
    
    await db.insert_one("scans", scan_result)
    
    # Add to threat history
    await db.insert_one("threat_history", {
        "id": str(uuid.uuid4()),
        "scan_id": scan_result["id"],
        "scan_type": "password",
        "threat_level": scan_result["threat_level"],
        "score": scan_result["score"],
        "timestamp": scan_result["timestamp"]
    })
    
    return {
        "analysis": analysis,
        "scan_record": {
            "id": scan_result["id"],
            "timestamp": scan_result["timestamp"]
        }
    }
