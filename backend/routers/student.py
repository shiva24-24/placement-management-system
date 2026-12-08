from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models.application import Application
from models.interview import Interview
from models.job import JobNotification
from models.student import Student
from models.user import User
from utils.dependencies import get_student_user

router = APIRouter(tags=["Student"])


@router.get("/studentsdata")
def get_student_data(db: Session = Depends(get_db)):
    return db.query(Student).all()


@router.get("/student/profile")
def student_profile(
    current_user: User = Depends(get_student_user),
):
    return {
        "message": "Student access granted",
        "user_id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "role": current_user.role,
    }


@router.get("/student/jobs")
def get_available_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_student_user),
):
    jobs = (
        db.query(JobNotification)
        .filter(
            JobNotification.is_published == True,  # noqa: E712
            JobNotification.deadline >= date.today(),
        )
        .all()
    )

    return {
        "total_jobs": len(jobs),
        "jobs": jobs,
    }


@router.post("/student/jobs/{job_id}/apply")
def apply_for_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_student_user),
):
    job = (
        db.query(JobNotification)
        .filter(
            JobNotification.id == job_id,
            JobNotification.is_published == True,  # noqa: E712
        )
        .first()
    )

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found or not published",
        )

    if job.deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Application deadline has passed",
        )

    student = db.query(Student).filter(Student.user_id == current_user.id).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found",
        )

    reasons = []
    if student.cgpa < job.min_cgpa:
        reasons.append("Minimum CGPA requirement not satisfied")
    if student.backlogs > job.max_backlogs:
        reasons.append("Backlog requirement not satisfied")
    if student.graduation_year != job.graduation_year:
        reasons.append("Graduation year requirement not satisfied")

    if reasons:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "You are not eligible for this job",
                "reasons": reasons,
            },
        )

    existing_application = (
        db.query(Application)
        .filter(
            Application.student_id == student.id,
            Application.job_id == job.id,
        )
        .first()
    )

    if existing_application:
        raise HTTPException(
            status_code=400,
            detail="You have already applied for this job",
        )

    new_application = Application(
        student_id=student.id,
        job_id=job.id,
        status="applied",
    )

    db.add(new_application)
    db.commit()
    db.refresh(new_application)

    return {
        "message": "Job application submitted successfully",
        "application_id": new_application.id,
        "job_id": job.id,
        "company_name": job.company_name,
        "status": new_application.status,
    }


@router.get("/student/my-applications")
def get_my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_student_user),
):
    student = db.query(Student).filter(Student.user_id == current_user.id).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found",
        )

    applications = (
        db.query(Application, JobNotification)
        .join(JobNotification, Application.job_id == JobNotification.id)
        .filter(Application.student_id == student.id)
        .order_by(Application.applied_at.desc())
        .all()
    )

    result = [
        {
            "application_id": application.id,
            "job_id": job.id,
            "company_name": job.company_name,
            "job_role": job.job_role,
            "package_lpa": job.package_lpa,
            "status": application.status,
            "applied_at": application.applied_at,
        }
        for application, job in applications
    ]

    return {
        "total_applications": len(result),
        "applications": result,
    }


@router.get("/student/my-interviews")
def get_my_interviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_student_user),
):
    student = db.query(Student).filter(Student.user_id == current_user.id).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found",
        )

    interviews = (
        db.query(Interview, Application, JobNotification)
        .join(Application, Interview.application_id == Application.id)
        .join(JobNotification, Application.job_id == JobNotification.id)
        .filter(Application.student_id == student.id)
        .order_by(Interview.interview_date.asc())
        .all()
    )

    result = [
        {
            "interview_id": interview.id,
            "company_name": job.company_name,
            "job_role": job.job_role,
            "round_name": interview.round_name,
            "interview_date": interview.interview_date,
            "interview_mode": interview.interview_mode,
            "meeting_link": interview.meeting_link,
            "status": interview.status,
        }
        for interview, _application, job in interviews
    ]

    return {
        "total_interviews": len(result),
        "interviews": result,
    }


@router.get("/student/my-interview-results")
def get_my_interview_results(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_student_user),
):
    student = db.query(Student).filter(Student.user_id == current_user.id).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found",
        )

    results = (
        db.query(Interview, Application, JobNotification)
        .join(Application, Interview.application_id == Application.id)
        .join(JobNotification, Application.job_id == JobNotification.id)
        .filter(Application.student_id == student.id)
        .order_by(Interview.interview_date.asc())
        .all()
    )

    interview_results = [
        {
            "company_name": job.company_name,
            "job_role": job.job_role,
            "round_name": interview.round_name,
            "interview_date": interview.interview_date,
            "status": interview.status,
        }
        for interview, _application, job in results
    ]

    return {
        "total_rounds": len(interview_results),
        "results": interview_results,
    }
