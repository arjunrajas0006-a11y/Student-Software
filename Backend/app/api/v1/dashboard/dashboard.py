from datetime import datetime, time, timedelta, timezone

from flask import Blueprint
from sqlalchemy import func

from app.extensions import db
from app.models import Attempt, Chapter, Question, Role, SchoolClass, Student, Subject, Test, User, utcnow
from app.services.attempts import finish_expired
from app.utils.crud import STAFF
from app.utils.decorators import roles_required
from app.utils.responses import success

bp = Blueprint("dashboard", __name__)

INDIA = timezone(timedelta(hours=5, minutes=30))
ACTIVITY_DAYS = 14


def _class_overview():
    """Students, questions, tests and average result of each class."""
    students = dict(db.session.query(Student.class_id, func.count(Student.id)).group_by(Student.class_id).all())
    tests = dict(db.session.query(Test.class_id, func.count(Test.id)).group_by(Test.class_id).all())
    questions = dict(db.session.query(Subject.class_id, func.count(Question.id)).select_from(Question)
                     .join(Question.chapter).join(Chapter.subject).group_by(Subject.class_id).all())
    results = {class_id: (count, average) for class_id, count, average in
               db.session.query(Test.class_id, func.count(Attempt.id), func.avg(Attempt.percentage)).select_from(Attempt)
               .join(Attempt.test).filter(Attempt.status == "submitted").group_by(Test.class_id)}
    rows = []
    for item in SchoolClass.query.order_by(SchoolClass.name):
        submitted, average = results.get(item.id, (0, None))
        rows.append({"id": item.id, "name": item.name, "students": students.get(item.id, 0),
                     "questions": questions.get(item.id, 0), "tests": tests.get(item.id, 0), "submitted": submitted,
                     "average": None if average is None else round(float(average), 1)})
    return rows


def _activity(now):
    """Tests submitted on each of the last days, counted by the date in India."""
    today = now.astimezone(INDIA).date()
    first = today - timedelta(days=ACTIVITY_DAYS - 1)
    totals = {first + timedelta(days=number): 0 for number in range(ACTIVITY_DAYS)}
    since = datetime.combine(first, time.min, INDIA).astimezone(timezone.utc)
    for (submitted_at,) in db.session.query(Attempt.submitted_at).filter(Attempt.status == "submitted", Attempt.submitted_at >= since):
        day = submitted_at.astimezone(INDIA).date()
        if day in totals:
            totals[day] += 1
    return [{"date": day.isoformat(), "submitted": count} for day, count in totals.items()]


@bp.get("")
@roles_required(*STAFF)
def dashboard():
    finish_expired()
    now = utcnow()
    published = Test.query.filter_by(status="published")
    submitted = Attempt.query.filter_by(status="submitted")
    return success({
        "counts": {
            "classes": SchoolClass.query.count(), "students": Student.query.count(),
            "questions": Question.query.count(), "tests": Test.query.count(),
            "drafts": Test.query.filter_by(status="draft").count(), "submitted": submitted.count(),
            "passed": submitted.filter(Attempt.passed.is_(True)).count(),
            "teachers": User.query.join(User.roles).filter(Role.name == "teacher").count(),
            "writing_now": Attempt.query.filter_by(status="in_progress").count(),
        },
        "open_tests": [test.to_dict() for test in published.filter(Test.start_at <= now, Test.end_at > now)
                       .order_by(Test.end_at).limit(6)],
        "upcoming_tests": [test.to_dict() for test in published.filter(Test.start_at > now)
                           .order_by(Test.start_at).limit(6)],
        "draft_tests": [test.to_dict() for test in Test.query.filter_by(status="draft")
                        .order_by(Test.updated_at.desc()).limit(6)],
        "classes": _class_overview(),
        "activity": _activity(now),
        "recent_results": [item.to_dict() for item in submitted.order_by(Attempt.submitted_at.desc()).limit(6)],
    })
