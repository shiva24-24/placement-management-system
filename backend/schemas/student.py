
from pydantic import BaseModel, EmailStr, Field

class StudentRegister(BaseModel):
    username: str
    email: EmailStr
    password: str = Field(min_length=8)

    full_name: str
    roll_number: str
    branch: str
    graduation_year: int
    cgpa: float
    backlogs: int = 0
