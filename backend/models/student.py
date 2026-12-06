
from sqlalchemy import Column, Integer, String, Float, ForeignKey
from database import Base

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(Integer, ForeignKey("users.id"), unique=True)

    full_name = Column(String(150), nullable=False)
    roll_number = Column(String(50), unique=True)
    branch = Column(String(100))
    graduation_year = Column(Integer)
    cgpa = Column(Float)
    backlogs = Column(Integer, default=0)
