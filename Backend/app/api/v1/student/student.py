from functools import wraps

from flask import Blueprint, request

from app.extensions import db
from app.models import Attempt, Student, Test, utcnow
from app.services import attempts as service
from app.utils.decorators import current_user, roles_required
from app.utils.responses import failure, success

bp = Blueprint("student", __name__)


def student_route(fn):
    """Require a student login and pass the student to the view."""
    @wraps(fn)
    @roles_required("student")
    def wrapped(*args, **kwargs):
        student = Student.query.filter_by(user_id=current_user().id).first()
        if not student:
            return failure("Student record not found", 403)
        try:
            return fn(student, *args, **kwargs)
        except service.AttemptError as exc:
            db.session.rollback()
            return failure(str(exc), 409)
    return wrapped


def _result(attempt):
    data = attempt.to_dict()
    for key in ("deadline_at", "student_id", "updated_at"):
        data.pop(key)
    return data


def _summary(test, attempts):
    """A test card. Attempts are this student's own attempts at the test."""
    now = utcnow()
    submitted = [attempt for attempt in attempts if attempt.status == "submitted"]
    active = next((attempt for attempt in attempts if attempt.status == "in_progress"), None)
    reason = None if active else service.why_not_start(test, attempts, now)
    if test.status == "published" and now < test.start_at:
        group = "upcoming"
    elif reason is None:
        group = "open"
    else:
        group = "completed"
    data = {key: value for key, value in test.to_dict().items()
            if key in {"id", "name", "subject_name", "class_name", "duration_minutes", "start_at", "end_at", "instructions",
                       "questions_count", "total_marks", "pass_mark", "max_attempts"}}
    data.update(group=group, attempts_used=len(attempts), active_attempt_id=active.id if active else None,
                can_start=reason is None, blocked_reason=reason,
                results=[_result(attempt) for attempt in submitted])
    return data


def _visible_test(student, test_id):
    """Published tests of the student's class, and any test they have already taken."""
    test = db.session.get(Test, test_id)
    if not test or test.status == "draft":
        return None, []
    attempts = service.student_attempts(test, student)
    return (test, attempts) if test.class_id == student.class_id or attempts else (None, [])


@bp.get("/tests")
@student_route
def tests(student):
    service.finish_expired(student_id=student.id)
    mine = {}
    for attempt in Attempt.query.filter_by(student_id=student.id).order_by(Attempt.attempt_no):
        mine.setdefault(attempt.test_id, []).append(attempt)
    rows = Test.query.filter(Test.status != "draft", db.or_(Test.class_id == student.class_id, Test.id.in_(mine)))
    return success([_summary(test, mine.get(test.id, [])) for test in rows.order_by(Test.start_at.desc())])


@bp.get("/tests/<int:test_id>")
@student_route
def test_detail(student, test_id):
    service.finish_expired(student_id=student.id, test_id=test_id)
    test, attempts = _visible_test(student, test_id)
    return success(_summary(test, attempts)) if test else failure("Test not found", 404)


@bp.post("/tests/<int:test_id>/start")
@student_route
def start(student, test_id):
    test, _ = _visible_test(student, test_id)
    if not test:
        return failure("Test not found", 404)
    return success({"attempt_id": service.start(test, student).id}, "Test started")


def _open_attempt(student, attempt_id):
    attempt = service.lock_attempt(attempt_id, student)
    if attempt and attempt.status != "in_progress":
        raise service.AttemptError("This test is already submitted.")
    return attempt


@bp.get("/attempts/<int:attempt_id>")
@student_route
def attempt_detail(student, attempt_id):
    """The test screen. Contains no correct answers."""
    attempt = _open_attempt(student, attempt_id)
    if not attempt:
        return failure("Test not found", 404)
    return success({
        "id": attempt.id, "test_id": attempt.test_id, "test_name": attempt.test.name,
        "subject_name": attempt.test.subject.name, "seconds_left": service.seconds_left(attempt),
        "questions": [question.for_student() for question in attempt.test.questions],
        "answers": {answer.question_id: answer.answer for answer in attempt.answers},
    })


@bp.put("/attempts/<int:attempt_id>/answers")
@student_route
def save_answer(student, attempt_id):
    attempt = _open_attempt(student, attempt_id)
    if not attempt:
        return failure("Test not found", 404)
    data = request.get_json(silent=True) or {}
    service.save_answer(attempt, data.get("question_id"), data.get("answer"))
    return success({"seconds_left": service.seconds_left(attempt)}, "Saved")


@bp.post("/attempts/<int:attempt_id>/submit")
@student_route
def submit(student, attempt_id):
    attempt = _open_attempt(student, attempt_id)
    if not attempt:
        return failure("Test not found", 404)
    time_up = (request.get_json(silent=True) or {}).get("time_up") is True
    service.finish(attempt, utcnow(), auto=time_up)
    db.session.commit()
    return success({"attempt_id": attempt.id}, "Test submitted")


@bp.get("/results")
@student_route
def results(student):
    service.finish_expired(student_id=student.id)
    rows = Attempt.query.filter_by(student_id=student.id, status="submitted").order_by(Attempt.submitted_at.desc())
    return success([_result(attempt) for attempt in rows])


@bp.get("/results/<int:attempt_id>")
@student_route
def result(student, attempt_id):
    attempt = service.lock_attempt(attempt_id, student)
    if not attempt or attempt.status != "submitted":
        return failure("Result not found", 404)
    test = attempt.test
    data = _result(attempt)
    # Held back while this student could still take the test again.
    can_retake = service.why_not_start(test, service.student_attempts(test, student)) is None
    data["answers_visible"] = test.show_correct_answers and not can_retake
    data["answers_later"] = test.show_correct_answers and can_retake
    if data["answers_visible"]:
        data["review"] = service.review(attempt, with_correct=True)
    return success(data)
