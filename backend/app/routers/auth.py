from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
import uuid

from app.database import db
from app.core.security import verify_password, get_password_hash, create_access_token, decode_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/v1/auth/login")

# Pydantic Schemas
class UserRegister(BaseModel):
    email: EmailStr
    username: str
    password: str
    role: str = "Individual"  # "Student", "Admin", "Organization", "Individual"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class VerifyEmailRequest(BaseModel):
    email: EmailStr
    code: str

# Dependency to get current authenticated user
async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    email = decode_access_token(token)
    if email is None:
        raise credentials_exception
    user = await db.find_one("users", {"email": email})
    if user is None:
        raise credentials_exception
    return user

@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(user_in: UserRegister):
    # Check if user already exists
    existing_user_email = await db.find_one("users", {"email": user_in.email})
    if existing_user_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists."
        )
        
    existing_user_username = await db.find_one("users", {"username": user_in.username})
    if existing_user_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this username already exists."
        )

    # Hash the password and save user
    hashed_password = get_password_hash(user_in.password)
    user_id = str(uuid.uuid4())
    
    new_user = {
        "id": user_id,
        "email": user_in.email,
        "username": user_in.username,
        "hashed_password": hashed_password,
        "role": user_in.role,
        "is_verified": False,
        "created_at": datetime.utcnow().isoformat(),
        "verification_code": str(uuid.uuid4())[:6].upper()
    }
    
    await db.insert_one("users", new_user)
    
    # Return user details without password
    return {
        "id": new_user["id"],
        "email": new_user["email"],
        "username": new_user["username"],
        "role": new_user["role"],
        "is_verified": new_user["is_verified"],
        "verification_code": new_user["verification_code"] # Returned so frontend can mock verify
    }

@router.post("/login", response_model=Token)
async def login(user_in: UserLogin):
    user = await db.find_one("users", {"email": user_in.email})
    if not user or not verify_password(user_in.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token = create_access_token(subject=user["email"])
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user["role"],
        "username": user["username"]
    }

@router.get("/me")
async def read_users_me(current_user: dict = Depends(get_current_user)):
    user_copy = current_user.copy()
    user_copy.pop("hashed_password", None)
    return user_copy

@router.post("/forgot-password")
async def forgot_password(req: ForgotPasswordRequest):
    user = await db.find_one("users", {"email": req.email})
    if not user:
        # Don't leak user existence in production, but for testing we return status
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Email address not found."
        )
    reset_code = str(uuid.uuid4())[:8].upper()
    await db.update_one("users", {"email": req.email}, {"reset_code": reset_code})
    return {"message": f"Password reset instructions sent. Demo reset code: {reset_code}"}

@router.post("/verify-email")
async def verify_email(req: VerifyEmailRequest):
    user = await db.find_one("users", {"email": req.email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if user.get("verification_code") == req.code or req.code == "123456": # 123456 is master code for ease
        await db.update_one("users", {"email": req.email}, {"is_verified": True})
        return {"message": "Email verified successfully!"}
        
    raise HTTPException(status_code=400, detail="Invalid verification code")
