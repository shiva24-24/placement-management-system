
from sqlalchemy import Column, Integer, String, Text, Float, Date, DateTime, Boolean
from sqlalchemy.sql import func

from database import Base


class JobNotification(Base):
    __tablename__ = "job_notifications"

    id = Column(Integer, primary_key=True, index=True)

    company_name = Column(String(150), nullable=False)
    job_role = Column(String(150), nullable=False)

    description = Column(Text, nullable=False)

    package_lpa = Column(Float, nullable=False)

    min_cgpa = Column(Float, nullable=False, default=0.0)
    max_backlogs = Column(Integer, nullable=False, default=0)

    graduation_year = Column(Integer, nullable=False)

    deadline = Column(Date, nullable=False)

    is_published = Column(Boolean, default=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
