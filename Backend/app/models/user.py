from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db
from app.models.base import BaseModel, UTCDateTime
from app.models.roles import Role  # noqa: F401


class User(BaseModel):
    """A login. Admins, teachers and students all sign in with a username."""
    __tablename__ = "users"
    name = db.Column(db.String(150), nullable=False)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    email = db.Column(db.String(255))
    mobile = db.Column(db.String(30))
    password_hash = db.Column(db.String(255), nullable=False)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    # Incrementing this revokes every previously issued JWT for this account.
    token_version = db.Column(db.Integer, nullable=False, default=0)
    roles = db.relationship("Role", secondary="user_roles", lazy="select")

    @property
    def role_names(self):
        return [role.name for role in self.roles]

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        data = {key: getattr(self, key) for key in ("id", "name", "username", "email", "mobile", "is_active")}
        data["roles"] = self.role_names
        data["created_at"] = self.created_at.isoformat() if self.created_at else None
        return data


class TokenBlocklist(db.Model):
    __tablename__ = "token_blocklist"
    id = db.Column(db.Integer, primary_key=True)
    jti = db.Column(db.String(36), unique=True, nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    expires_at = db.Column(UTCDateTime, nullable=False)
