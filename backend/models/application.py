
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func

from database import Base


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.id"),
        nullable=False
    )

    job_id = Column(
        Integer,
        ForeignKey("job_notifications.id"),
        nullable=False
    )

    status = Column(
        String(30),
        default="applied",
        nullable=False
    )

    applied_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    # A student can apply only once for each job
    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "job_id",
            name="unique_student_job_application"
        ),
    )
