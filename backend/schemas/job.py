from datetime import date
from typing import Optional
from pydantic import BaseModel, Field


class JobCreate(BaseModel):
    company_name: str
    job_role: str
    description: str
    package_lpa: float = Field(gt=0)
    min_cgpa: float = Field(ge=0, le=10)
    max_backlogs: int = Field(ge=0)
    graduation_year: int
    deadline: date


class JobUpdate(BaseModel):
    company_name: Optional[str] = None
    job_role: Optional[str] = None
    description: Optional[str] = None
    package_lpa: Optional[float] = Field(default=None, gt=0)
    min_cgpa: Optional[float] = Field(default=None, ge=0, le=10)
    max_backlogs: Optional[int] = Field(default=None, ge=0)
    graduation_year: Optional[int] = None
    deadline: Optional[date] = None
    is_published: Optional[bool] = None
