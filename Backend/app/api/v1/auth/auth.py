from datetime import datetime, timezone

from flask import Blueprint, request
from flask_jwt_extended import create_access_token, get_jwt
from sqlalchemy.exc import IntegrityError

from app.extensions import db, limiter
from app.models import Student, TokenBlocklist, User, utcnow
from app.utils import validators
from app.utils.decorators import current_user, roles_required
from app.utils.responses import failure, success

bp = Blueprint("auth", __name__)


def _credentials():
    data = request.get_json(silent=True)
    data = data if isinstance(data, dict) else {}
    return str(data.get("username") or "").strip().lower(), data.get("password")


def _account(user):
    data = user.to_dict()
    if "student" in user.role_names:
        student = Student.query.filter_by(user_id=user.id).first()
        if student:
            data.update(class_name=student.school_class.name, roll_number=student.roll_number, photo=student.photo)
    return data


def _login_response(user, message):
    token = create_access_token(identity=str(user.id), additional_claims={"token_version": user.token_version})
    return success({"access_token": token, "token_type": "Bearer", "user": _account(user)}, message)


@bp.post("/login")
# Limited per username: a whole computer lab signs in from one address.
@limiter.limit("10 per minute", key_func=lambda: f"login:{_credentials()[0][:80]}")
@limiter.limit("300 per minute")
def login():
    username, password = _credentials()
    if not username or not isinstance(password, str) or not password:
        return failure("Enter your username and password", 400)
    user = User.query.filter_by(username=username).first()
    if not user or not user.check_password(password):
        return failure("Wrong username or password", 401)
    if not user.is_active:
        return failure("This account is turned off. Please contact your school.", 403)
    return _login_response(user, "Login successful")


@bp.post("/logout")
@roles_required()
def logout():
    claims = get_jwt()
    TokenBlocklist.query.filter(TokenBlocklist.expires_at < utcnow()).delete()
    db.session.add(TokenBlocklist(jti=claims["jti"], user_id=current_user().id,
                                  expires_at=datetime.fromtimestamp(claims["exp"], timezone.utc)))
    try:
        db.session.commit()
    except IntegrityError:  # Log out was pressed twice; the other request already did it.
        db.session.rollback()
    return success(message="Logged out")


@bp.get("/me")
@roles_required()
def me():
    return success(_account(current_user()))


@bp.post("/change-password")
@limiter.limit("20 per minute")
@roles_required()
def change_password():
    data = request.get_json(silent=True) or {}
    user = current_user()
    if not user.check_password(str(data.get("current_password") or "")):
        return failure("Your current password is wrong", 400)
    try:
        user.set_password(validators.password(data.get("new_password")))
    except ValueError as exc:
        return failure(str(exc), 400)
    user.token_version += 1  # Signs out other devices; this one gets a new token.
    db.session.commit()
    return _login_response(user, "Password changed")
