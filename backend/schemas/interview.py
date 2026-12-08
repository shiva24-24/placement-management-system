
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from typing import Optional, Literal



class InterviewCreate(BaseModel):
    application_id: int
    round_name: str
    interview_date: datetime
    interview_mode: str
    meeting_link: Optional[str] = None


class InterviewResultUpdate(BaseModel):
    status: Literal["scheduled", "cleared", "not_cleared"]
