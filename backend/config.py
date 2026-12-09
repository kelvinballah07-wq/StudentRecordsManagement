
import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

class Config:

    # Application security
    SECRET_KEY = os.environ.get(
        "SECRET_KEY",
        "student-management-development-key"
    )

    # SQLite database location
    SQLALCHEMY_DATABASE_URI = (
        "sqlite:///" + os.path.join(
            BASE_DIR,
            "instance",
            "students.db"
        ).replace("\\", "/")
    )

    # Disable unnecessary modification tracking
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Database debugging
    SQLALCHEMY_ECHO = False