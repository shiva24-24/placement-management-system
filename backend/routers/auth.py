from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models.student import Student
from models.user import User
from schemas.auth import LoginRequest
from schemas.student import StudentRegister
from utils.security import create_access_token, hash_password, verify_password

router = APIRouter(tags=["Authentication"])


@router.post("/register")
def register_student(
    data: StudentRegister,
    db: Session = Depends(get_db),
):
    existing_user = db.query(User).filter(
        (User.email == data.email) | (User.username == data.username)
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email or username already exists",
        )

    existing_roll = db.query(Student).filter(
        Student.roll_number == data.roll_number
    ).first()

    if existing_roll:
        raise HTTPException(
            status_code=400,
            detail="Roll number already exists",
        )

    try:
        new_user = User(
            username=data.username,
            email=data.email,
            password=hash_password(data.password),
            role="student",
        )

        db.add(new_user)
        db.flush()

        new_student = Student(
            user_id=new_user.id,
            full_name=data.full_name,
            roll_number=data.roll_number,
            branch=data.branch,
            graduation_year=data.graduation_year,
            cgpa=data.cgpa,
            backlogs=data.backlogs,
        )

        db.add(new_student)
        db.commit()

        return {
            "message": "Student registered successfully",
            "user_id": new_user.id,
            "student_id": new_student.id,
        }

    except Exception:
        db.rollback()
        raise


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()

    if not user or not verify_password(data.password, user.password):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
        )

    token = create_access_token({
        "sub": str(user.id),
        "role": user.role,
    })

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
    }
