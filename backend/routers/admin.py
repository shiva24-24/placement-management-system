from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database import get_db
from models.application import Application
from models.interview import Interview
from models.job import JobNotification
from models.student import Student
from models.user import User
from schemas.application import ApplicationStatusUpdate
from schemas.interview import InterviewCreate, InterviewResultUpdate
from schemas.job import JobCreate, JobUpdate
from utils.dependencies import get_admin_user

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/dashboard")
def admin_dashboard(
    current_user: User = Depends(get_admin_user),
):
    return {
        "message": "Admin access granted",
        "user_id": current_user.id,
        "username": current_user.username,
        "role": current_user.role,
    }


@router.get("/students")
def get_all_students(
    search: Optional[str] = None,
    branch: Optional[str] = None,
    min_cgpa: Optional[float] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    query = db.query(Student)

    if search:
        query = query.filter(
            (Student.full_name.ilike(f"%{search}%"))
            | (Student.roll_number.ilike(f"%{search}%"))
        )

    if branch:
        query = query.filter(Student.branch == branch)

    if min_cgpa is not None:
        query = query.filter(Student.cgpa >= min_cgpa)

    total_students = query.count()
    students = query.offset((page - 1) * limit).limit(limit).all()

    return {
        "total_students": total_students,
        "page": page,
        "limit": limit,
        "students": students,
    }


@router.get("/jobs")
def get_all_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    jobs = (
        db.query(JobNotification)
        .order_by(JobNotification.created_at.desc(), JobNotification.id.desc())
        .all()
    )
    return {
        "total_jobs": len(jobs),
        "jobs": jobs,
    }


@router.post("/jobs")
def create_job(
    data: JobCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    new_job = JobNotification(
        company_name=data.company_name,
        job_role=data.job_role,
        description=data.description,
        package_lpa=data.package_lpa,
        min_cgpa=data.min_cgpa,
        max_backlogs=data.max_backlogs,
        graduation_year=data.graduation_year,
        deadline=data.deadline,
        is_published=False,
    )

    db.add(new_job)
    db.commit()
    db.refresh(new_job)

    return {
        "message": "Job notification created successfully",
        "job_id": new_job.id,
        "company_name": new_job.company_name,
        "job_role": new_job.job_role,
        "is_published": new_job.is_published,
        "job": new_job,
    }


@router.put("/jobs/{job_id}")
def update_job(
    job_id: int,
    data: JobUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    job = db.query(JobNotification).filter(JobNotification.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job notification not found",
        )

    update_data = data.model_dump(exclude_unset=True)
    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided to update",
        )

    for field, value in update_data.items():
        setattr(job, field, value)

    db.commit()
    db.refresh(job)

    return {
        "message": "Job notification updated successfully",
        "job_id": job.id,
        "company_name": job.company_name,
        "job_role": job.job_role,
        "is_published": job.is_published,
        "job": job,
    }


@router.put("/jobs/{job_id}/publish")
def publish_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    job = db.query(JobNotification).filter(JobNotification.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job notification not found",
        )

    if job.is_published:
        raise HTTPException(
            status_code=400,
            detail="Job is already published",
        )

    job.is_published = True

    db.commit()
    db.refresh(job)

    return {
        "message": "Job published successfully",
        "job_id": job.id,
        "company_name": job.company_name,
        "job_role": job.job_role,
        "is_published": job.is_published,
    }


@router.delete("/jobs/{job_id}")
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    job = db.query(JobNotification).filter(JobNotification.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job notification not found",
        )

    try:
        application_ids = [
            row[0]
            for row in db.query(Application.id)
            .filter(Application.job_id == job_id)
            .all()
        ]

        if application_ids:
            db.query(Interview).filter(
                Interview.application_id.in_(application_ids)
            ).delete(synchronize_session=False)

            db.query(Application).filter(
                Application.job_id == job_id
            ).delete(synchronize_session=False)

        db.delete(job)
        db.commit()

        return {
            "message": "Job notification deleted successfully",
            "job_id": job_id,
        }
    except Exception:
        db.rollback()
        raise


@router.get("/jobs/{job_id}/applications")
def get_job_applications(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    job = db.query(JobNotification).filter(JobNotification.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job notification not found",
        )

    applications = (
        db.query(Application, Student)
        .join(Student, Application.student_id == Student.id)
        .filter(Application.job_id == job_id)
        .all()
    )

    result = [
        {
            "application_id": application.id,
            "student_id": student.id,
            "full_name": student.full_name,
            "roll_number": student.roll_number,
            "branch": student.branch,
            "cgpa": student.cgpa,
            "backlogs": student.backlogs,
            "graduation_year": student.graduation_year,
            "application_status": application.status,
            "applied_at": application.applied_at,
        }
        for application, student in applications
    ]

    return {
        "job_id": job.id,
        "company_name": job.company_name,
        "job_role": job.job_role,
        "total_applications": len(result),
        "applications": result,
    }


@router.put("/applications/{application_id}/status")
def update_application_status(
    application_id: int,
    data: ApplicationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    application = (
        db.query(Application).filter(Application.id == application_id).first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found",
        )

    student = db.query(Student).filter(Student.id == application.student_id).first()

    application.status = data.status

    db.commit()
    db.refresh(application)

    return {
        "message": "Application status updated successfully",
        "application_id": application.id,
        "student_id": application.student_id,
        "student_roll_number": student.roll_number if student else None,
        "Student_full_name": student.full_name if student else None,
        "job_id": application.job_id,
        "status": application.status,
    }


@router.post("/interviews")
def schedule_interview(
    data: InterviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    application = (
        db.query(Application).filter(Application.id == data.application_id).first()
    )

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found",
        )

    if application.status != "shortlisted":
        raise HTTPException(
            status_code=400,
            detail="Only shortlisted students can be scheduled",
        )

    interview = Interview(
        application_id=data.application_id,
        round_name=data.round_name,
        interview_date=data.interview_date,
        interview_mode=data.interview_mode,
        meeting_link=data.meeting_link,
    )

    db.add(interview)
    db.commit()
    db.refresh(interview)

    return {
        "message": "Interview scheduled successfully",
        "interview_id": interview.id,
    }


@router.put("/interviews/{interview_id}/result")
def update_interview_result(
    interview_id: int,
    data: InterviewResultUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    interview = db.query(Interview).filter(Interview.id == interview_id).first()

    if not interview:
        raise HTTPException(
            status_code=404,
            detail="Interview not found",
        )

    interview.status = data.status

    db.commit()
    db.refresh(interview)

    return {
        "message": "Interview result updated successfully",
        "interview_id": interview.id,
        "status": interview.status,
    }
