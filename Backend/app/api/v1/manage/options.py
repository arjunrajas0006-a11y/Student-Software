from flask import Blueprint

from app.models import Chapter, SchoolClass, Subject
from app.utils.crud import STAFF
from app.utils.decorators import roles_required
from app.utils.responses import success

bp = Blueprint("options", __name__, url_prefix="/options")


@bp.get("")
@roles_required(*STAFF)
def options():
    """Every class, subject and chapter, for the linked drop-down lists."""
    return success({
        "classes": [{"id": c.id, "name": c.name} for c in SchoolClass.query.order_by(SchoolClass.name)],
        "subjects": [{"id": s.id, "name": s.name, "class_id": s.class_id} for s in Subject.query.order_by(Subject.name)],
        "chapters": [{"id": c.id, "name": c.name, "subject_id": c.subject_id} for c in Chapter.query.order_by(Chapter.name)],
    })
