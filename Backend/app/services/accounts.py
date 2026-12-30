from app.extensions import db
from app.models import Role, User

ROLES = ("admin", "teacher", "student")


def ensure_roles():
    existing = {role.name for role in Role.query.all()}
    db.session.add_all(Role(name=name) for name in ROLES if name not in existing)
    db.session.flush()


def username_taken(username, user=None):
    found = User.query.filter_by(username=username).first()
    return found is not None and found is not user


def create_user(role, *, password, **values):
    if username_taken(values["username"]):
        raise ValueError(f"The username “{values['username']}” is already used. Choose another.")
    ensure_roles()
    user = User(**values)
    user.set_password(password)
    user.roles.append(Role.query.filter_by(name=role).one())
    db.session.add(user)
    db.session.flush()
    return user


def update_user(user, values):
    """Apply changes. A new password or a deactivation ends the user's sessions."""
    values = dict(values)
    if username_taken(values["username"], user):
        raise ValueError(f"The username “{values['username']}” is already used. Choose another.")
    password = values.pop("password", None)
    if password:
        user.set_password(password)
    if password or not values.get("is_active", True):
        user.token_version += 1
    for key, value in values.items():
        setattr(user, key, value)
