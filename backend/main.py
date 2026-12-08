from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import models  # noqa: F401 - ensures all SQLAlchemy models are registered before create_all
from database import Base, engine
from routers import admin, auth, student

app = FastAPI(title="Placement Management System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)


@app.get("/")
def home():
    return {"message": "Placement Management System"}


app.include_router(auth.router)
app.include_router(student.router)
app.include_router(admin.router)
