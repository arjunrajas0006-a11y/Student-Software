from datetime import datetime
from decimal import Decimal, InvalidOperation

from flask import Blueprint

from app.extensions import db
from app.models import Attempt, Question, Subject, Test, TestQuestion, utcnow
from app.services.attempts import deadline_for, finish, finish_expired
from app.utils import validators
from app.utils.crud import STAFF, register_crud_routes
from app.utils.decorators import roles_required
from app.utils.responses import failure, success

bp = Blueprint("manage_tests", __name__, url_prefix="/tests")


def _moment(data, key, label):
    try:
        value = datetime.fromisoformat(str(data.get(key) or ""))
        if value.tzinfo is None:
            raise ValueError
        return value
    except ValueError:
        raise ValueError(f"{label} is required, with a time zone") from None


def _questions(data, subject):
    ids = data.get("question_ids")
    if not isinstance(ids, list) or not all(type(item) is int for item in ids):
        raise ValueError("question_ids must be a list")
    if len(set(ids)) != len(ids):
        raise ValueError("A question is picked twice")
    found = {question.id: question for question in Question.query.filter(Question.id.in_(ids))}
    if len(found) != len(ids) or any(q.chapter.subject_id != subject.id for q in found.values()):
        raise ValueError("Pick questions from the subject of this test")
    return [found[item] for item in ids]


def _check_ready(questions, pass_mark):
    if not questions:
        raise ValueError("Pick at least one question before publishing")
    total = sum(question.marks for question in questions)
    if pass_mark > total:
        raise ValueError(f"The pass mark is {float(pass_mark):g}, but the questions in this test add up to only {float(total):g}. "
                         f"Edit the test: lower the pass mark to {float(total):g} or less, or add more questions")


def build(data, existing):
    subject = db.session.get(Subject, validators.integer(data.get("subject_id") or 0, "Subject", 0, 2**31 - 1))
    if not subject or subject.class_id != data.get("class_id"):
        raise ValueError("Choose a class and one of its subjects")
    try:
        pass_mark = Decimal(str(data.get("pass_mark")))
        if not pass_mark.is_finite() or not 0 <= pass_mark < 1_000_000 or pass_mark != round(pass_mark, 2):
            raise InvalidOperation
    except InvalidOperation:
        raise ValueError("Pass mark must be a number, 0 or more") from None
    start_at, end_at = _moment(data, "start_at", "Start date"), _moment(data, "end_at", "End date")
    if end_at <= start_at:
        raise ValueError("The end date must be after the start date")
    values = {
        "name": validators.text(data, "name", "Test name", 150, required=True),
        "class_id": subject.class_id, "subject_id": subject.id,
        "duration_minutes": validators.integer(data.get("duration_minutes"), "Duration", 1, 300),
        "pass_mark": pass_mark, "start_at": start_at, "end_at": end_at,
        "instructions": validators.text(data, "instructions", "Rules", 5000),
        "show_correct_answers": validators.boolean(data.get("show_correct_answers", False), "Show correct answers"),
        "max_attempts": validators.integer(data.get("max_attempts", 1), "Attempts allowed", 1, 20),
    }
    questions = _questions(data, subject)
    if existing:
        if existing.status == "closed":
            # Only what students see afterwards may still change.
            locked = set(values) - {"name", "show_correct_answers"}
            why = "This test is closed"
        elif Attempt.query.filter_by(test_id=existing.id).first():
            locked = {"class_id", "subject_id", "duration_minutes", "pass_mark"}
            why = "Students have already started this test"
        else:
            locked = set()
        changed = any(values[key] != getattr(existing, key) for key in locked)
        if locked and (changed or [q.id for q in questions] != [q.id for q in existing.questions]):
            raise ValueError(f"{why}, so its questions, marks and time cannot be changed")
        if existing.status == "published":
            _check_ready(questions, pass_mark)
    return {**values, "questions": questions}


def _apply(test, values):
    questions = values.pop("questions")
    if test.id and test.end_at != values["end_at"]:
        finish_expired(test_id=test.id)
    for key, value in values.items():
        setattr(test, key, value)
    if [q.id for q in questions] != [item.question_id for item in test.items]:
        test.items.clear()
        db.session.flush()
        test.items.extend(TestQuestion(question=q, position=i) for i, q in enumerate(questions, 1))
    if test.id:
        for attempt in Attempt.query.filter_by(test_id=test.id, status="in_progress"):
            attempt.deadline_at = deadline_for(test, attempt.started_at)


def create(values):
    questions = values.pop("questions")
    test = Test(**values)
    test.items.extend(TestQuestion(question=q, position=i) for i, q in enumerate(questions, 1))
    db.session.add(test)
    db.session.flush()
    return test


def delete(test):
    if Attempt.query.filter_by(test_id=test.id).first():
        raise ValueError("Students have taken this test, so it cannot be deleted. Close it instead.")
    db.session.delete(test)


register_crud_routes(bp, Test, build, search=(Test.name,),
                     filters={"status": Test.status, "class_id": Test.class_id, "subject_id": Test.subject_id},
                     create=create, update=_apply, delete=delete)


@bp.get("/<int:test_id>/questions")
@roles_required(*STAFF)
def test_questions(test_id):
    return success([question.to_dict() for question in db.get_or_404(Test, test_id).questions])


@bp.post("/<int:test_id>/publish")
@roles_required(*STAFF)
def publish(test_id):
    test = db.get_or_404(Test, test_id)
    if test.status != "draft":
        return failure("Only a draft test can be published", 409)
    try:
        _check_ready(test.questions, test.pass_mark)
    except ValueError as exc:
        return failure(str(exc), 400)
    if test.end_at <= utcnow():
        return failure("The end date has already passed. Change it before publishing.", 400)
    test.status = "published"
    db.session.commit()
    return success(test.to_dict(), "Test published")


@bp.post("/<int:test_id>/close")
@roles_required(*STAFF)
def close(test_id):
    test = db.get_or_404(Test, test_id)
    if test.status != "published":
        return failure("Only a published test can be closed", 409)
    finish_expired(test_id=test.id)
    for attempt in Attempt.query.filter_by(test_id=test.id, status="in_progress").with_for_update(of=Attempt).all():
        finish(attempt, utcnow(), auto=True)
    test.status = "closed"
    db.session.commit()
    return success(test.to_dict(), "Test closed")
