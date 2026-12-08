
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from database import Base


class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True, index=True)

    application_id = Column(
        Integer,
        ForeignKey("applications.id"),
        nullable=False
    )

    round_name = Column(String(100), nullable=False)
    interview_date = Column(DateTime, nullable=False)
    interview_mode = Column(String(50), nullable=False)
    meeting_link = Column(String(255), nullable=True)

    status = Column(String(30), default="scheduled")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
