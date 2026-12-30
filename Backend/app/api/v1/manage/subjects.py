from flask import Blueprint

from app.extensions import db
from app.models import Chapter, SchoolClass, Subject, Test
from app.utils import validators
from app.utils.crud import register_crud_routes

bp = Blueprint("subjects", __name__, url_prefix="/subjects")


def build(data, existing):
    class_id = validators.integer(data.get("class_id") or 0, "Class", 0, 2**31 - 1)
    if not db.session.get(SchoolClass, class_id):
        raise ValueError("Choose a class")
    if existing and existing.class_id != class_id and (
            Chapter.query.filter_by(subject_id=existing.id).first() or Test.query.filter_by(subject_id=existing.id).first()):
        raise ValueError("The class cannot be changed because this subject already has chapters or tests")
    name = validators.text(data, "name", "Subject name", 120, required=True)
    for subject in Subject.query.filter_by(class_id=class_id):
        if subject is not existing and subject.name.casefold() == name.casefold():
            raise ValueError("This subject is already added to the class")
    return {"class_id": class_id, "name": name}


register_crud_routes(bp, Subject, build, search=(Subject.name, SchoolClass.name), joins=(Subject.school_class,),
                     filters={"class_id": Subject.class_id}, order_by=(SchoolClass.name, Subject.name),
                     labels=("class_name",), duplicate="This subject is already added to the class")
