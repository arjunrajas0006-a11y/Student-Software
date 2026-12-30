"""Tests use a throwaway in-memory database, never the real one.

These must be set before app.config is imported; load_dotenv never replaces
variables that already exist, so Backend/.env cannot leak into a test run.
"""
import os

# TEST_DATABASE_URL must be a database or schema kept only for tests: its tables are dropped.
os.environ.update({"DATABASE_URL": os.getenv("TEST_DATABASE_URL") or "sqlite:///:memory:", "SECRET_KEY": "test-secret-key-that-is-long-enough",
                   "CLOUDINARY_CLOUD_NAME": "", "CLOUDINARY_API_KEY": "", "CLOUDINARY_API_SECRET": "",
                   "JWT_SECRET_KEY": "test-jwt-key-that-is-long-enough-too"})

from datetime import timedelta

import pytest
from werkzeug.security import generate_password_hash

import app.models.user as user_module
from app import create_app
from app.config import Config
from app.extensions import db
from app.models import Chapter, SchoolClass, Subject, utcnow
from app.services.accounts import create_user, ensure_roles

PASSWORD = "password123"
# Real password hashing is slow on purpose; one round keeps the tests quick.
user_module.generate_password_hash = lambda value: generate_password_hash(value, "pbkdf2:sha256:1")


class TestConfig(Config):
    TESTING = True
    RATELIMIT_ENABLED = False


@pytest.fixture
def app(tmp_path):
    TestConfig.UPLOAD_FOLDER = str(tmp_path)
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        ensure_roles()
        create_user("admin", name="Admin", username="admin", password=PASSWORD)
        create_user("teacher", name="Teacher", username="teacher", password=PASSWORD)
        for name in ("Class 8", "Class 9"):
            db.session.add(SchoolClass(name=name))
        db.session.flush()
        db.session.add(Subject(name="Science", class_id=1))
        db.session.flush()
        db.session.add(Chapter(name="Light", subject_id=1))
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


class Api:
    """A signed-in user."""
    def __init__(self, client, username, password=PASSWORD):
        self.client = client
        response = client.post("/api/v1/auth/login", json={"username": username, "password": password})
        self.headers = {"Authorization": f"Bearer {response.get_json()['data']['access_token']}"}

    def call(self, method, path, status=200, **kwargs):
        response = self.client.open(f"/api/v1{path}", method=method, headers=self.headers, **kwargs)
        assert response.status_code == status, response.get_data(as_text=True)
        return response.get_json()

    def get(self, path, status=200): return self.call("GET", path, status)
    def post(self, path, json=None, status=200): return self.call("POST", path, status, json=json or {})
    def put(self, path, json, status=200): return self.call("PUT", path, status, json=json)
    def delete(self, path, status=200): return self.call("DELETE", path, status)


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def login(client):
    return lambda username, password=PASSWORD: Api(client, username, password)


@pytest.fixture
def admin(login):
    return login("admin")


@pytest.fixture
def add_student(admin):
    def add(username, class_id=1, status=201, **extra):
        return admin.post("/manage/students", {"name": username.title(), "username": username, "password": PASSWORD,
                                               "roll_number": username, "class_id": class_id, **extra}, status)
    return add


@pytest.fixture
def add_question(admin):
    count = iter(range(1, 1000))

    def add(status=201, **extra):
        return admin.post("/manage/questions", {
            "chapter_id": 1, "type": "multiple_choice", "question": f"Question {next(count)}", "option_a": "Sun",
            "option_b": "Moon", "correct_answer": "A", "marks": 1, **extra}, status).get("data")
    return add


@pytest.fixture
def add_test(admin, add_question):
    def add(questions=2, publish=True, starts=-60, ends=60, **extra):
        """starts and ends are minutes from now."""
        now = utcnow()
        ids = [add_question()["id"] for _ in range(questions)]
        test = admin.post("/manage/tests", {
            "name": "Unit test", "class_id": 1, "subject_id": 1, "duration_minutes": 30, "pass_mark": 1,
            "start_at": (now + timedelta(minutes=starts)).isoformat(), "end_at": (now + timedelta(minutes=ends)).isoformat(),
            "question_ids": ids, **extra}, 201)["data"]
        if publish:
            admin.post(f"/manage/tests/{test['id']}/publish")
        return {**test, "question_ids": ids}
    return add
