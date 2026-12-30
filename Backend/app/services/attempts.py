"""Starting, saving, submitting and marking test attempts. The server owns the clock."""
from datetime import timedelta
from decimal import Decimal

from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Answer, Attempt, utcnow
from app.services.questions import normalize_answer


class AttemptError(Exception):
    """The student may not do this. The message is shown to them."""


def is_correct(question, answer):
    return normalize_answer(answer) == normalize_answer(question.correct_answer)


def deadline_for(test, started_at):
    return min(started_at + timedelta(minutes=test.duration_minutes), test.end_at)


def finish(attempt, when, auto=False):
    """Mark the answers and lock the attempt."""
    test = attempt.test
    answers = {answer.question_id: answer for answer in attempt.answers}
    score = Decimal(0)
    for question in test.questions:
        answer = answers.get(question.id)
        if answer is None:
            continue
        answer.is_correct = is_correct(question, answer.answer)
        answer.marks_awarded = question.marks if answer.is_correct else Decimal(0)
        score += answer.marks_awarded
    total = Decimal(test.total_marks)
    attempt.score = score
    attempt.total_marks = total
    attempt.pass_mark = test.pass_mark
    attempt.percentage = round(score * 100 / total, 2) if total else Decimal(0)
    attempt.passed = score >= test.pass_mark
    attempt.status = "submitted"
    attempt.submitted_at = when
    attempt.auto_submitted = auto


def finish_expired(**filters):
    """Submit attempts whose time ran out, even if the student closed the browser."""
    expired = Attempt.query.filter_by(status="in_progress", **filters).filter(Attempt.deadline_at <= utcnow())
    for attempt in expired.with_for_update(of=Attempt).all():
        finish(attempt, attempt.deadline_at, auto=True)
    db.session.commit()


def lock_attempt(attempt_id, student):
    """The student's own attempt, locked so that a save and a submit cannot overlap."""
    attempt = (Attempt.query.filter_by(id=attempt_id, student_id=student.id)
               .with_for_update(of=Attempt).populate_existing().first())
    if attempt and attempt.status == "in_progress" and attempt.deadline_at <= utcnow():
        finish(attempt, attempt.deadline_at, auto=True)
        db.session.commit()
    return attempt


def seconds_left(attempt):
    return max(0, int((attempt.deadline_at - utcnow()).total_seconds()))


def student_attempts(test, student):
    return Attempt.query.filter_by(test_id=test.id, student_id=student.id).order_by(Attempt.attempt_no).all()


def why_not_start(test, attempts, now=None):
    """The reason a new attempt is not allowed, or None."""
    now = now or utcnow()
    if test.status != "published" or now >= test.end_at:
        return "This test is closed."
    if now < test.start_at:
        return "This test has not started yet."
    if len(attempts) >= test.max_attempts:
        return "You have already submitted this test."
    return None


def start(test, student):
    """Continue the open attempt, or create the next one."""
    finish_expired(test_id=test.id, student_id=student.id)
    attempts = student_attempts(test, student)
    for attempt in attempts:
        if attempt.status == "in_progress":
            return attempt
    now = utcnow()
    reason = why_not_start(test, attempts, now)
    if reason:
        raise AttemptError(reason)
    attempt = Attempt(test_id=test.id, student_id=student.id, attempt_no=len(attempts) + 1,
                      started_at=now, deadline_at=deadline_for(test, now))
    db.session.add(attempt)
    try:
        db.session.commit()
    except IntegrityError:  # Start was pressed twice; use the attempt that won.
        db.session.rollback()
        return student_attempts(test, student)[-1]
    return attempt


def save_answer(attempt, question_id, value):
    question = next((q for q in attempt.test.questions if q.id == question_id), None)
    if question is None:
        raise AttemptError("This question is not in the test.")
    value = "" if value is None else str(value).strip()
    if value and question.options and value not in {option["key"] for option in question.options}:
        raise AttemptError("Choose one of the options.")
    if len(value) > 1000:
        raise AttemptError("The answer is too long.")
    saved = Answer.query.filter_by(attempt_id=attempt.id, question_id=question.id).first()
    if not value:
        if saved:
            db.session.delete(saved)
    elif saved:
        saved.answer = value
    else:
        db.session.add(Answer(attempt_id=attempt.id, question_id=question.id, answer=value))
    db.session.commit()


def review(attempt, with_correct):
    """Question by question result."""
    answers = {answer.question_id: answer for answer in attempt.answers}
    rows = []
    for question in attempt.test.questions:
        answer = answers.get(question.id)
        row = {**question.for_student(), "answer": answer.answer if answer else None}
        if with_correct:
            row.update(correct_answer=question.correct_answer, is_correct=bool(answer and answer.is_correct),
                       marks_awarded=float(answer.marks_awarded or 0) if answer else 0)
        rows.append(row)
    return rows
