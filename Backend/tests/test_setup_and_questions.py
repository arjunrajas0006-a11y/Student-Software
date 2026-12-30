"""Checklist T01-T11."""
from datetime import datetime
from io import BytesIO

import cloudinary.uploader
from flask_jwt_extended import decode_token
from openpyxl import Workbook, load_workbook
from sqlalchemy import event, insert

from app.extensions import db
from app.models import TokenBlocklist, utcnow
from app.services.excel_import import COLUMNS


def upload(api, rows, name="questions.xlsx", header=COLUMNS, status=200):
    book = Workbook()
    book.active.append(header)
    for row in rows:
        book.active.append(row)
    stream = BytesIO()
    book.save(stream)
    return send(api, stream.getvalue(), name, status)


def send(api, content, name, status):
    return api.call("POST", "/manage/questions/import", status, data={"file": (BytesIO(content), name)})


PLACE = ["Class 8", "Science", "Light"]
GOOD = [
    PLACE + ["Source of light?", "Multiple choice", "Moon", "Sun", 3, 4.0, "B", 1],
    PLACE + ["Light is fast", "True or false", None, None, None, None, True, 2],
    ["class 8 ", "SCIENCE", "light", "Splitting is ____", "Fill in the blank", None, None, None, None, "dispersion", 1.5],
]


def test_t01_t02_login(login, add_student):
    add_student("ravi")
    assert login("admin").get("/auth/me")["data"]["roles"] == ["admin"]
    me = login("RAVI").get("/auth/me")["data"]
    assert me["roles"] == ["student"] and me["class_name"] == "Class 8"


def test_t03_wrong_password(client):
    for body in ({"username": "admin", "password": "nope"}, {"username": "nobody", "password": "nope"}):
        assert client.post("/api/v1/auth/login", json=body).status_code == 401
    for body in ({}, [], {"username": "admin", "password": 5}):
        assert client.post("/api/v1/auth/login", json=body).status_code == 400


def test_t04_student_blocked_from_admin(login, add_student, app, client):
    add_student("ravi")
    student = login("ravi")
    checked = 0
    for rule in app.url_map.iter_rules():
        if any(part in rule.rule for part in ("/manage", "/dashboard", "/v1/uploads")):
            for method in rule.methods - {"HEAD", "OPTIONS"}:
                path = rule.rule.removeprefix("/api/v1")
                for argument in rule.arguments:
                    path = path.replace(f"<int:{argument}>", "1")
                student.call(method, path, 403)
                assert client.open(f"/api/v1{path}", method=method).status_code == 401
                checked += 1
    assert checked > 35


def test_staff_and_teacher_limits(login, admin):
    teacher = login("teacher")
    teacher.get("/student/tests", 403)
    teacher.get("/manage/teachers", 403)
    created = admin.post("/manage/teachers", {"name": "New", "username": "new.t", "password": "password123"}, 201)["data"]
    assert {t["username"] for t in admin.get("/manage/teachers")["data"]} == {"teacher", "new.t"}
    admin.delete("/manage/teachers/1", 409)  # an admin account
    admin.delete(f"/manage/teachers/{created['id']}")


def test_t05_setup_lists(admin):
    admin.post("/manage/classes", {"name": "Class 10"}, 201)
    admin.post("/manage/classes", {"name": "class 10"}, 400)
    subject = admin.post("/manage/subjects", {"name": "Maths", "class_id": 3}, 201)["data"]
    chapter = admin.post("/manage/chapters", {"name": "Algebra", "subject_id": subject["id"]}, 201)["data"]
    assert chapter["class_name"] == "Class 10" and chapter["subject_name"] == "Maths"
    assert "Class 10" in [c["name"] for c in admin.get("/manage/classes")["data"]]
    assert [c["name"] for c in admin.get(f"/manage/chapters?class_id=3")["data"]] == ["Algebra"]
    admin.delete("/manage/classes/3", 409)
    admin.delete(f"/manage/chapters/{chapter['id']}")


def test_t06_t07_students(admin, login, add_student):
    student = add_student("ravi", email="r@x.com", mobile="99")["data"]
    login("ravi")
    assert "already used" in add_student("ravi", status=400, roll_number="2")["message"]
    assert "Roll number" in add_student("other", status=400, roll_number="ravi")["message"]
    add_student("x y", status=400)
    add_student("short", status=400, password="123")
    session = login("ravi")
    body = {**student, "password": "newpassword"}
    admin.put(f"/manage/students/{student['id']}", body)
    session.get("/auth/me", 401)
    login("ravi", "newpassword")
    admin.put(f"/manage/students/{student['id']}", {**student, "is_active": False})
    response = admin.client.post("/api/v1/auth/login", json={"username": "ravi", "password": "newpassword"})
    assert response.status_code == 403
    admin.delete(f"/manage/students/{student['id']}")


def test_password_and_logout(login, add_student):
    add_student("ravi")
    student = login("ravi")
    student.post("/auth/change-password", {"current_password": "bad", "new_password": "newpassword"}, 400)
    student.post("/auth/change-password", {"current_password": "password123", "new_password": "newpassword"})
    student.get("/auth/me", 401)
    student = login("ravi", "newpassword")
    student.post("/auth/logout")
    student.get("/auth/me", 401)


def test_two_logouts_at_the_same_time(admin):
    """The second request passes the token check before the first one is saved."""
    jti = decode_token(admin.headers["Authorization"].split()[1])["jti"]

    def other_request_wins(session, *_):
        session.connection().execute(insert(TokenBlocklist).values(jti=jti, user_id=1, expires_at=utcnow()))

    event.listen(db.session, "before_flush", other_request_wins, once=True)
    admin.post("/auth/logout")


def test_t08_question_types(admin, add_question):
    add_question()
    add_question(type="true_false", option_a="", option_b="", correct_answer="true")
    add_question(type="fill_blank", option_a=None, option_b=None, correct_answer="lens", marks="2.5")
    assert admin.get("/manage/questions?class_id=1&type=fill_blank")["data"][0]["marks"] == 2.5
    assert admin.get("/manage/questions")["meta"]["total"] == 3
    for bad in ({"correct_answer": "D"}, {"marks": 0}, {"marks": "NaN"}, {"marks": "x"}, {"question": " "},
                {"option_b": "sun"}, {"type": "written"}, {"chapter_id": 99}, {"chapter_id": None}):
        add_question(400, **bad)


def test_t09_excel_all_correct(admin):
    assert upload(admin, GOOD)["data"] == {"saved": 3, "failed": 0, "errors": []}
    answers = {q["question"]: q["correct_answer"] for q in admin.get("/manage/questions")["data"]}
    assert answers == {"Source of light?": "B", "Light is fast": "True", "Splitting is ____": "dispersion"}
    assert upload(admin, GOOD)["data"]["saved"] == 0  # the same file twice adds nothing


def test_t10_excel_wrong_rows(admin):
    bad = [
        PLACE + ["No answer", "Multiple choice", "a", "b", "c", "d", None, 1],
        ["Class 8", "Science", "Sound", "Q", "True or false", None, None, None, None, "True", "two"],
        PLACE + ["Date", "Fill in the blank", None, None, None, None, datetime(2026, 1, 2), 1],
        PLACE + ["Essay", "Written answer", None, None, None, None, "x", 1],
    ]
    result = upload(admin, [GOOD[0], bad[0], [None] * 11, GOOD[1], *bad[1:]])["data"]
    assert result["saved"] == 2
    assert [error["row"] for error in result["errors"]] == [3, 6, 7, 8]
    assert result["errors"][0]["reasons"] == ["Correct Answer is empty"]
    assert "Sound" in result["errors"][1]["reasons"][0] and len(result["errors"][1]["reasons"]) == 2
    assert "date" in result["errors"][2]["reasons"][0]
    assert "not available" in result["errors"][3]["reasons"][0]


def test_t11_not_excel(admin):
    send(admin, b"hello", "notes.txt", 400)
    send(admin, b"hello", "fake.xlsx", 400)
    upload(admin, GOOD, header=["Wrong"] + COLUMNS[1:], status=400)
    upload(admin, [], status=400)
    admin.call("POST", "/manage/questions/import", 400)


def test_sample_file_uploads_as_it_is(admin):
    response = admin.client.get("/api/v1/manage/questions/sample", headers=admin.headers)
    sheet = load_workbook(BytesIO(response.data)).worksheets[0]
    assert [cell.value for cell in sheet[1]] == COLUMNS
    assert send(admin, response.data, "sample.xlsx", 200)["data"]["saved"] == 3


def test_image_upload(admin, client):
    png = b"\x89PNG\r\n\x1a\n" + b"0" * 20
    path = admin.call("POST", "/uploads", 201, data={"folder": "questions", "file": (BytesIO(png), "a.png")})["data"]["file_path"]
    assert client.get(f"/uploads/{path}").status_code == 200
    admin.call("POST", "/uploads", 400, data={"folder": "questions", "file": (BytesIO(b"<script>"), "a.png")})
    admin.call("POST", "/uploads", 400, data={"folder": "../x", "file": (BytesIO(png), "a.png")})


def test_email_validation(add_student, admin):
    for number, bad in enumerate(("ravi", "ravi@", "@gmail.com", "ravi@gmail", "a@b..com", "ravi kumar@gmail.com", "a@@b.com", ".a@gmail.com")):
        assert "not a valid email" in add_student(f"bad{number}", status=400, email=bad)["message"], bad
    assert add_student("ravi", email="  Ravi.K+school@GMAIL.com ")["data"]["email"] == "Ravi.K+school@gmail.com"
    assert add_student("meena", email="")["data"]["email"] is None
    body = {"name": "T", "username": "new.t", "password": "password123", "email": "wrong@"}
    admin.post("/manage/teachers", body, 400)


def test_cloud_image_upload(admin, app, monkeypatch):
    png = b"\x89PNG\r\n\x1a\n" + b"0" * 20
    calls = []

    def fake_upload(stream, **options):
        calls.append(options)
        assert stream.read() == png  # the whole file, from its beginning
        return {"secure_url": "https://res.cloudinary.com/demo/a.png"}

    def send(status, content=png):
        return admin.call("POST", "/uploads", status, data={"folder": "students", "file": (BytesIO(content), "a.png")})

    monkeypatch.setattr(cloudinary.uploader, "upload", fake_upload)
    monkeypatch.setitem(app.config, "CLOUDINARY_CLOUD_NAME", "demo")
    assert "not set up" in send(400)["message"]  # only one of the three settings
    monkeypatch.setitem(app.config, "CLOUDINARY_API_KEY", "key")
    monkeypatch.setitem(app.config, "CLOUDINARY_API_SECRET", "secret")
    assert send(201)["data"]["file_path"] == "https://res.cloudinary.com/demo/a.png"
    assert calls[0]["folder"] == "student_software/students"
    send(400, b"not an image")
    assert len(calls) == 1

    def fail(*_, **__):
        raise cloudinary.exceptions.Error("secret detail")

    monkeypatch.setattr(cloudinary.uploader, "upload", fail)
    assert send(400)["message"] == "The image could not be stored. Please try again."
