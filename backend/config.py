import os
import re

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


def _database_uri():
    """Use DATABASE_URL (e.g. a Render Postgres database) when it is set,
    otherwise fall back to the local SQLite file for development."""
    url = os.environ.get("DATABASE_URL")
    if url:
        # Render gives postgres://..., SQLAlchemy needs postgresql://...
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql://", 1)
        return url

    return "sqlite:///" + os.path.join(
        BASE_DIR,
        "instance",
        "students.db"
    ).replace("\\", "/")


def _cors_origins():
    """Frontends that are allowed to call this API from the browser."""
    origins = [
        # Local development (Vite)
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        # Production frontend on Vercel
        "https://student-records-management-1qxs.vercel.app",
        # Vercel deployment/preview URLs of the same project
        re.compile(
            r"^https://student-records-management-1qxs-[a-z0-9]+-bishop5\.vercel\.app$"
        ),
    ]

    # Optional extra origin, set FRONTEND_URL in Render if you add a custom domain
    extra = os.environ.get("FRONTEND_URL")
    if extra:
        origins.append(extra.rstrip("/"))

    return origins


class Config:

    # Application security (set SECRET_KEY in Render's environment variables)
    SECRET_KEY = os.environ.get(
        "SECRET_KEY",
        "student-management-development-key"
    )

    # Database location: hosted database if DATABASE_URL is set, else SQLite
    SQLALCHEMY_DATABASE_URI = _database_uri()

    # Disable unnecessary modification tracking
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Database debugging
    SQLALCHEMY_ECHO = False

    # CORS: allowed frontend origins
    CORS_ORIGINS = _cors_origins()