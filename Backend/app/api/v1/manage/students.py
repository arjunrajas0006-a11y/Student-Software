from flask import Blueprint

from app.extensions import db
from app.models import Attempt, SchoolClass, Student, User
from app.services.accounts import create_user, update_user
from app.utils import validators
from app.utils.crud import register_crud_routes

bp = Blueprint("students", __name__, url_prefix="/students")


def account_values(data, existing):
    """Login fields shared by students and teachers."""
    values = {
        "name": validators.text(data, "name", "Name", 150, required=True),
        "username": validators.username(data.get("username")),
        "email": validators.email(data),
        "mobile": validators.text(data, "mobile", "Mobile", 30),
        "is_active": validators.boolean(data.get("is_active", True), "Active"),
    }
    if data.get("password") or not existing:
        values["password"] = validators.password(data.get("password"))
    return values


def build(data, existing):
    class_id = validators.integer(data.get("class_id") or 0, "Class", 0, 2**31 - 1)
    if not db.session.get(SchoolClass, class_id):
        raise ValueError("Choose a class")
    roll_number = validators.text(data, "roll_number", "Roll number", 30, required=True)
    same = Student.query.filter_by(class_id=class_id, roll_number=roll_number).first()
    if same and same is not existing:
        raise ValueError(f"Roll number {roll_number} is already used in this class")
    return {
        "user": account_values(data, existing),
        "student": {"class_id": class_id, "roll_number": roll_number,
                    "photo": validators.text(data, "photo", "Photo", 255)},
    }


def create(values):
    user = create_user("student", **values["user"])
    student = Student(user_id=user.id, **values["student"])
    db.session.add(student)
    return student


def update(student, values):
    update_user(student.user, values["user"])
    for key, value in values["student"].items():
        setattr(student, key, value)


def delete(student):
    if Attempt.query.filter_by(student_id=student.id).first():
        raise ValueError("This student has test results. Turn off “Active” instead of deleting.")
    user = student.user
    db.session.delete(student)
    db.session.flush()
    db.session.delete(user)


register_crud_routes(bp, Student, build, joins=(Student.user,),
                     search=(User.name, User.username, Student.roll_number),
                     filters={"class_id": Student.class_id}, create=create, update=update, delete=delete,
                     duplicate="This username or roll number is already used")
