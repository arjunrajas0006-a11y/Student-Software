from flask import Blueprint, request
from sqlalchemy import case, func

from app.extensions import db
from app.models import Attempt, Student, Test, User
from app.services.attempts import finish_expired, review
from app.utils.crud import STAFF
from app.utils.decorators import roles_required
from app.utils.pagination import paginate_query
from app.utils.responses import failure, success

bp = Blueprint("results", __name__, url_prefix="/results")


@bp.get("")
@roles_required(*STAFF)
def results():
    """Submitted attempts, filtered by student name, test and class."""
    finish_expired()
    query = (Attempt.query.join(Attempt.test).join(Attempt.student).join(Student.user)
             .filter(Attempt.status == "submitted"))
    for name, column in (("test_id", Attempt.test_id), ("class_id", Test.class_id), ("student_id", Attempt.student_id)):
        value = request.args.get(name, type=int)
        if value:
            query = query.filter(column == value)
    term = request.args.get("search", "").strip()
    if term:
        query = query.filter(db.or_(User.name.icontains(term, autoescape=True), Student.roll_number.icontains(term, autoescape=True)))
    count, average, passed = query.with_entities(
        func.count(Attempt.id), func.avg(Attempt.percentage), func.sum(case((Attempt.passed, 1), else_=0))).one()
    items, meta = paginate_query(query.order_by(Attempt.submitted_at.desc(), Attempt.id.desc()))
    meta["summary"] = {"count": count, "average": round(float(average or 0), 1), "passed": int(passed or 0),
                       "failed": count - int(passed or 0)}
    return success([item.to_dict() for item in items], meta=meta)


@bp.get("/tests")
@roles_required(*STAFF)
def tests():
    """Published and closed tests, for the filter list."""
    query = Test.query.filter(Test.status != "draft")
    class_id = request.args.get("class_id", type=int)
    if class_id:
        query = query.filter_by(class_id=class_id)
    return success([{"id": test.id, "name": test.name, "class_name": test.school_class.name}
                    for test in query.order_by(Test.start_at.desc())])


@bp.get("/<int:attempt_id>")
@roles_required(*STAFF)
def result(attempt_id):
    attempt = db.get_or_404(Attempt, attempt_id)
    if attempt.status != "submitted":
        return failure("This student is still answering the test", 409)
    return success({**attempt.to_dict(), "answers_visible": True, "review": review(attempt, with_correct=True)})
