import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "CyberShield AI"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = "9a4891fc9ba16c14828b80989ef3c0f4f9f7431e21b069d2f2d91f24d08b3a0e"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    
    # Databases
    MONGODB_URI: Optional[str] = None
    SQLITE_DB_FILE: str = "cybershield.db"
    
    # API Keys
    GEMINI_API_KEY: Optional[str] = None
    VIRUSTOTAL_API_KEY: Optional[str] = None
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

settings = Settings()
