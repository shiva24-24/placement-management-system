# PlaceTrack — Placement Management System

A full-stack Campus Placement Management System built with **FastAPI**, **PostgreSQL**, and **React (Vite + Tailwind CSS)**. It enables college placement cells (admins) to manage student cohorts, publish and maintain recruitment drives, shortlist candidates, and coordinate interviews—while students can browse eligible openings, apply, and track application & interview statuses in real time.

---

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy ORM, Pydantic, PostgreSQL (`psycopg`), JWT (`PyJWT`), `pwdlib`
- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide React

---

## Project Structure

```text
placement-management-system/
├── backend/
│   ├── main.py                 # FastAPI app initialization, CORS & router registration
│   ├── database.py             # SQLAlchemy engine, session & Base configuration
│   ├── create_admin.py         # Seed script for creating an admin account
│   ├── models/                 # SQLAlchemy ORM models (User, Student, JobNotification, Application, Interview)
│   ├── schemas/                # Pydantic request validation schemas
│   ├── routers/                # Modular API route handlers
│   │   ├── auth.py             # /register, /login
│   │   ├── student.py          # /studentsdata, /student/*
│   │   └── admin.py            # /admin/*
│   └── utils/                  # JWT security helpers & role-based auth dependencies
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── App.jsx             # Routes & role-protected portal layout
        ├── services/api.js     # Axios instance with Bearer token & 401 interceptors
        ├── context/            # AuthContext & ToastContext
        ├── components/         # DashboardLayout, ProtectedRoute, Modal, StatusBadge, EmptyState
        ├── pages/
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   ├── student/        # StudentDashboard, StudentJobs, StudentApplications, StudentInterviews, StudentProfile
        │   └── admin/          # AdminDashboard, AdminStudents, AdminJobs, AdminApplications, AdminInterviews
        └── utils/              # Error parser, formatters & local cache helpers
```

---

## Key Features

### Student Portal (`/student/*`)
- **Registration & Login**: Student sign-up with academic details (Roll Number, Branch, Graduation Year, CGPA, Backlogs) and JWT authentication.
- **Dashboard**: Academic profile summary, open job count, application stats, and upcoming interviews.
- **Job Openings**: Browse published recruitment drives, filter by eligibility/search/package/deadline, and apply with automated eligibility checks.
- **Applications & Interviews**: Track status (`applied`, `shortlisted`, `selected`, `rejected`), view scheduled interview rounds with meeting links, and check round results (`scheduled`, `cleared`, `not_cleared`).

### Admin Portal (`/admin/*`)
- **Overview**: Campus student metrics and branch-wise cohort distribution.
- **Students Directory**: Search by name or roll number, filter by branch and minimum CGPA, with server-side pagination.
- **Jobs Management**: Create draft drives, edit job details, publish jobs to students, and delete jobs (safely cascading linked applications and interviews).
- **Applications & Shortlisting**: Inspect applicants per job and update candidate statuses (`shortlisted`, `selected`, `rejected`).
- **Interviews & Results**: Schedule interview rounds for shortlisted applicants and record outcomes (`scheduled`, `cleared`, `not_cleared`).

---

## API Endpoints

| Group | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **General** | `GET` | `/` | Health / welcome message |
| **Auth** | `POST` | `/register` | Register a new student account & academic profile |
| **Auth** | `POST` | `/login` | Authenticate user and return JWT bearer token |
| **Student** | `GET` | `/studentsdata` | List student academic records |
| **Student** | `GET` | `/student/profile` | Get logged-in student account info |
| **Student** | `GET` | `/student/jobs` | List published jobs with open deadlines |
| **Student** | `POST` | `/student/jobs/{job_id}/apply` | Apply to a published job (validates eligibility & duplicates) |
| **Student** | `GET` | `/student/my-applications` | View student's submitted applications |
| **Student** | `GET` | `/student/my-interviews` | View student's scheduled interview rounds |
| **Student** | `GET` | `/student/my-interview-results` | View student's interview round outcomes |
| **Admin** | `GET` | `/admin/dashboard` | Verify admin access & account summary |
| **Admin** | `GET` | `/admin/students` | Paginated, searchable & filterable student directory |
| **Admin** | `GET` | `/admin/jobs` | List all job drives (drafts and published) |
| **Admin** | `POST` | `/admin/jobs` | Create a new draft job drive |
| **Admin** | `PUT` | `/admin/jobs/{job_id}` | Edit an existing job drive |
| **Admin** | `PUT` | `/admin/jobs/{job_id}/publish` | Publish a draft job drive |
| **Admin** | `DELETE` | `/admin/jobs/{job_id}` | Delete a job drive and linked records |
| **Admin** | `GET` | `/admin/jobs/{job_id}/applications` | View all applicants for a job |
| **Admin** | `PUT` | `/admin/applications/{application_id}/status` | Update application status (`shortlisted`, `rejected`, `selected`) |
| **Admin** | `POST` | `/admin/interviews` | Schedule an interview for a shortlisted application |
| **Admin** | `PUT` | `/admin/interviews/{interview_id}/result` | Update interview result (`scheduled`, `cleared`, `not_cleared`) |

---

## Local Setup

### 1. Backend (`backend/`)

1. Create a `.env` file inside `backend/` with your PostgreSQL and JWT settings:
   ```env
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=placement_db
   JWT_SECRET_KEY=your_secret_key
   JWT_ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=30
   ```
2. Activate the virtual environment and start FastAPI:
   ```powershell
   cd backend
   .\myenv\Scripts\Activate.ps1
   uvicorn main:app --reload
   ```
3. *(Optional)* Seed an admin account (check/update credentials in `create_admin.py` first):
   ```powershell
   python create_admin.py
   ```
   API runs at `http://127.0.0.1:8000` (Swagger docs at `http://127.0.0.1:8000/docs`).

### 2. Frontend (`frontend/`)

1. Install dependencies and start the Vite dev server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Frontend runs at `http://localhost:5173`.
