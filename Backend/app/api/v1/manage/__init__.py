from flask import Blueprint
from app.api.v1.manage.classes import bp as classes_bp
from app.api.v1.manage.subjects import bp as subjects_bp
from app.api.v1.manage.chapters import bp as chapters_bp
from app.api.v1.manage.options import bp as options_bp
from app.api.v1.manage.students import bp as students_bp
from app.api.v1.manage.teachers import bp as teachers_bp
from app.api.v1.manage.questions import bp as questions_bp
from app.api.v1.manage.tests import bp as tests_bp
from app.api.v1.manage.results import bp as results_bp

bp = Blueprint("manage", __name__)
for child in (classes_bp, subjects_bp, chapters_bp, options_bp, students_bp, teachers_bp, questions_bp, tests_bp, results_bp):
    bp.register_blueprint(child)
