import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
# Load Backend/.env before resolving environment-backed settings.
load_dotenv(BACKEND_DIR / ".env")
INSTANCE_DIR = BACKEND_DIR / "instance"
INSTANCE_DIR.mkdir(exist_ok=True)


def _database_url():
    """Accept the address exactly as Neon shows it, and use the installed driver."""
    url = (os.getenv("DATABASE_URL") or "").strip()
    if not url:
        return f"sqlite:///{(INSTANCE_DIR / 'student_software.db').as_posix()}"
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")
    SQLALCHEMY_DATABASE_URI = _database_url()
    # Neon closes idle connections: check each one before use. Its pooler shares
    # connections between requests, so statements are not prepared on them.
    SQLALCHEMY_ENGINE_OPTIONS = (
        {"pool_pre_ping": True, "pool_recycle": 280, "connect_args": {"prepare_threshold": None}}
        if SQLALCHEMY_DATABASE_URI.startswith("postgresql") else {}
    )
    # Longer than the longest allowed test, so a session does not end in the middle of one.
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_MINUTES") or "480"))
    FRONTEND_ORIGIN = (os.getenv("FRONTEND_ORIGIN") or "http://localhost:5174").strip().rstrip("/")
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024
    # A relative path is taken from the Backend folder.
    UPLOAD_FOLDER = str(BACKEND_DIR / (os.getenv("UPLOAD_FOLDER") or "instance/uploads"))
    # No default request limit: a whole school shares one internet address, so a
    # per-address limit would stop students saving answers. Login has its own limit.
    RATELIMIT_STORAGE_URI = "memory://"
