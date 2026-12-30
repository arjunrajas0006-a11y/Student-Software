from flask import Blueprint
from app.api.v1.auth.auth import bp as auth_bp
from app.api.v1.dashboard.dashboard import bp as dashboard_bp
from app.api.v1.manage import bp as manage_bp
from app.api.v1.student.student import bp as student_bp
from app.api.v1.uploads.uploads import bp as uploads_bp

v1_bp = Blueprint("v1", __name__)
v1_bp.register_blueprint(auth_bp, url_prefix="/auth")
v1_bp.register_blueprint(dashboard_bp, url_prefix="/dashboard")
v1_bp.register_blueprint(manage_bp, url_prefix="/manage")
v1_bp.register_blueprint(student_bp, url_prefix="/student")
v1_bp.register_blueprint(uploads_bp, url_prefix="/uploads")
