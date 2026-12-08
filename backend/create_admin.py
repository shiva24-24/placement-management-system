
from database import SessionLocal
from models.user import User
from utils.security import hash_password

db = SessionLocal()

try:
    admin = User(
        username="admin",
        email="admin@example.com",
        password=hash_password("Admin@12345"),
        role="admin"
    )

    db.add(admin)
    db.commit()

    print("Admin account created successfully!")

except Exception as e:
    db.rollback()
    print("Error:", e)

finally:
    db.close()
