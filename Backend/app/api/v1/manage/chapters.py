from flask import Blueprint

from app.extensions import db
from app.models import Chapter, Question, Subject
from app.utils import validators
from app.utils.crud import register_crud_routes

bp = Blueprint("chapters", __name__, url_prefix="/chapters")


def build(data, existing):
    subject_id = validators.integer(data.get("subject_id") or 0, "Subject", 0, 2**31 - 1)
    if not db.session.get(Subject, subject_id):
        raise ValueError("Choose a subject")
    if existing and existing.subject_id != subject_id and Question.query.filter_by(chapter_id=existing.id).first():
        raise ValueError("The subject cannot be changed because this chapter already has questions")
    name = validators.text(data, "name", "Chapter name", 150, required=True)
    for chapter in Chapter.query.filter_by(subject_id=subject_id):
        if chapter is not existing and chapter.name.casefold() == name.casefold():
            raise ValueError("This chapter is already added to the subject")
    return {"subject_id": subject_id, "name": name}


register_crud_routes(bp, Chapter, build, search=(Chapter.name, Subject.name), joins=(Chapter.subject,),
                     filters={"subject_id": Chapter.subject_id, "class_id": Subject.class_id},
                     labels=("subject_name", "class_id", "class_name"),
                     duplicate="This chapter is already added to the subject")
