from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    """Request body schema for user login."""
    email: EmailStr
    password: str
