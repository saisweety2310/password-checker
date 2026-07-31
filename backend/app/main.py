from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.routers import (
    auth,
    phishing,
    url_scanner,
    password,
    code_scanner,
    log_analyzer,
    malware,
    assistant,
    dashboard,
    reports
)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="CyberShield AI - Cybersecurity Platform Threat Analyzer Backend API",
    version="1.0.0",
)

# CORS configurations
# Allowing standard react dev ports and general localhost access
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8000",
    "*" # Dynamic fallback for varying development environments
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Router Modules under v1 namespace
api_prefix = settings.API_V1_STR
app.include_router(auth.router, prefix=api_prefix)
app.include_router(phishing.router, prefix=api_prefix)
app.include_router(url_scanner.router, prefix=api_prefix)
app.include_router(password.router, prefix=api_prefix)
app.include_router(code_scanner.router, prefix=api_prefix)
app.include_router(log_analyzer.router, prefix=api_prefix)
app.include_router(malware.router, prefix=api_prefix)
app.include_router(assistant.router, prefix=api_prefix)
app.include_router(dashboard.router, prefix=api_prefix)
app.include_router(reports.router, prefix=api_prefix)

@app.get("/", tags=["Health"])
async def root_health_check():
    return {
        "status": "online",
        "app": settings.PROJECT_NAME,
        "database_type": "MongoDB (Motor)" if hasattr(settings, 'MONGODB_URI') and settings.MONGODB_URI else "SQLite Local Fallback",
        "ai_module": "Gemini API (Loaded)" if settings.GEMINI_API_KEY else "Heuristics Fallback Engine Mode"
    }
