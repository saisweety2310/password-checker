from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from pydantic import BaseModel
from datetime import datetime
import uuid
from typing import List, Dict, Any

from app.database import db
from app.core.ai import generate_cyber_insight
from app.routers.auth import get_current_user

router = APIRouter(prefix="/assistant", tags=["AI Cybersecurity Assistant"])

class ChatMessage(BaseModel):
    message: str
    session_id: Optional[str] = None

class ClearChatRequest(BaseModel):
    session_id: str

@router.post("/chat")
async def chat_with_assistant(
    req: ChatMessage,
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    session_id = req.session_id or str(uuid.uuid4())
    
    # 1. Fetch past conversation history
    # Search history by user_id or session_id
    query_filter = {"session_id": session_id}
    if user_id:
        query_filter = {"$or": [{"user_id": user_id}, {"session_id": session_id}]}
        
    chat_records = await db.find_many(
        "chat_history", 
        query=query_filter, 
        limit=20, 
        sort_key="timestamp", 
        sort_descing=False
    )
    
    # 2. Build conversational history prompt for Gemini
    history_context = ""
    for record in chat_records:
        history_context += f"User: {record['user_message']}\nAssistant: {record['assistant_message']}\n\n"
        
    # Append the new prompt
    persona_system_prompt = """
    You are CyberShield AI, a premier AI Cybersecurity Assistant.
    Your objective is to educate students, software developers, system administrators, and organizations about cybersecurity threats and defense-in-depth methodologies.
    
    When answering queries:
    1. Structure your answers in clear, readable Markdown with standard sub-headings.
    2. Provide a simple, conceptual explanation.
    3. Include a concrete, real-world example of the threat or exploit (e.g. an incident or a code-level exploit).
    4. Outline practical, actionable prevention methods.
    5. Offer secure coding tips or configuration snippets (e.g. Apache configs, python code, SQL parameters) where applicable.
    6. Reference official standards, specifically OWASP guidance (e.g., OWASP Top 10, ASVS), NIST, or CIS Controls.
    
    Keep answers informative, accurate, and direct.
    """
    
    full_prompt = f"""
    {persona_system_prompt}
    
    CONVERSATION HISTORY:
    {history_context}
    
    User New Query: {req.message}
    Assistant response:
    """
    
    # 3. Generate response using Gemini
    ai_response = await generate_cyber_insight(
        prompt=full_prompt,
        fallback_type="assistant",
        context={"query": req.message}
    )
    
    # 4. Save exchange to database
    record_id = str(uuid.uuid4())
    new_chat_record = {
        "id": record_id,
        "session_id": session_id,
        "user_id": user_id,
        "user_message": req.message,
        "assistant_message": ai_response,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    await db.insert_one("chat_history", new_chat_record)
    
    return {
        "session_id": session_id,
        "response": ai_response,
        "timestamp": new_chat_record["timestamp"]
    }

@router.get("/history")
async def get_chat_history(
    session_id: Optional[str] = None,
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    
    if not user_id and not session_id:
        return []
        
    # Filter by user if authenticated, otherwise session ID
    if user_id:
        query_filter = {"user_id": user_id}
    else:
        query_filter = {"session_id": session_id}
        
    chat_records = await db.find_many(
        "chat_history",
        query=query_filter,
        limit=50,
        sort_key="timestamp",
        sort_descing=False
    )
    
    return chat_records

@router.post("/clear")
async def clear_chat_history(
    req: ClearChatRequest,
    current_user: Optional[dict] = Depends(get_current_user)
):
    user_id = current_user["id"] if current_user else None
    
    if user_id:
        # Clear all records for authenticated user
        records = await db.find_many("chat_history", {"user_id": user_id})
        for r in records:
            await db.delete_one("chat_history", {"id": r["id"]})
    else:
        # Clear specific session
        records = await db.find_many("chat_history", {"session_id": req.session_id})
        for r in records:
            await db.delete_one("chat_history", {"id": r["id"]})
            
    return {"message": "Chat history cleared successfully."}
