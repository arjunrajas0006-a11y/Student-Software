from functools import wraps
from flask import g
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required
from app.extensions import db
from app.models.user import User
from app.utils.responses import failure


def roles_required(*allowed_roles):
    """Authenticate a request and require at least one of the supplied roles."""
    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapped(*args, **kwargs):
            identity = get_jwt_identity()
            try:
                user_id = int(identity)
            except (TypeError, ValueError):
                return failure("Invalid token identity", 401)
            user = db.session.get(User, user_id)
            if not user or not user.is_active:
                return failure("User account is unavailable", 401)
            if get_jwt().get("token_version") != user.token_version:
                return failure("Session expired. Please log in again.", 401)
            if allowed_roles and not set(allowed_roles).intersection(user.role_names):
                return failure("You do not have permission to access this resource", 403)
            g.current_user = user
            return fn(*args, **kwargs)
        return wrapped
    return decorator


def current_user():
    return getattr(g, "current_user", None)
