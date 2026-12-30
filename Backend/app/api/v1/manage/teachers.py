from flask import Blueprint

from app.api.v1.manage.students import account_values
from app.extensions import db
from app.models import Role, User
from app.services.accounts import create_user, update_user
from app.utils.crud import register_crud_routes

bp = Blueprint("teachers", __name__, url_prefix="/teachers")


def only_teacher(user):
    """These routes must never reach an admin or student login."""
    if "teacher" not in user.role_names:
        raise ValueError("This account is not a teacher")


def build(data, existing):
    if existing:
        only_teacher(existing)
    return account_values(data, existing)


def delete(user):
    only_teacher(user)
    db.session.delete(user)


register_crud_routes(bp, User, build, roles=("admin",), joins=(User.roles,), search=(User.name, User.username),
                     create=lambda values: create_user("teacher", **values), update=update_user, delete=delete,
                     where=(Role.name == "teacher",), duplicate="This username is already used")
