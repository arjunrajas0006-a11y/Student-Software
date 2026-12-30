from flask import Blueprint, request, send_file

from app.extensions import db
from app.models import Attempt, Chapter, Question, Subject, TestQuestion
from app.services.excel_import import import_questions, sample_file
from app.services.questions import clean_question
from app.utils import validators
from app.utils.crud import STAFF, register_crud_routes
from app.utils.decorators import roles_required
from app.utils.responses import failure, success

bp = Blueprint("questions", __name__, url_prefix="/questions")


def build(data, existing):
    # Changing a question that students have answered would change their results.
    if existing and (db.session.query(Attempt.id).join(TestQuestion, TestQuestion.test_id == Attempt.test_id)
                     .filter(TestQuestion.question_id == existing.id).first()):
        raise ValueError("Students have already answered this question in a test, so it cannot be changed. Add a new question instead.")
    chapter = db.session.get(Chapter, validators.integer(data.get("chapter_id") or 0, "Chapter", 0, 2**31 - 1))
    if not chapter:
        raise ValueError("Choose a chapter")
    if existing and existing.chapter.subject_id != chapter.subject_id and TestQuestion.query.filter_by(question_id=existing.id).first():
        raise ValueError("The subject cannot be changed because this question is in a test")
    values, mistakes = clean_question(data)
    if mistakes:
        raise ValueError(". ".join(mistakes))
    return {**values, "chapter_id": chapter.id, "image": validators.text(data, "image", "Image", 255)}


def delete(question):
    if TestQuestion.query.filter_by(question_id=question.id).first():
        raise ValueError("This question is used in a test, so it cannot be deleted.")
    db.session.delete(question)


@bp.get("/sample")
@roles_required(*STAFF)
def sample():
    return send_file(sample_file(), as_attachment=True, download_name="question-upload-sample.xlsx",
                     mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")


@bp.post("/import")
@roles_required(*STAFF)
def upload_excel():
    try:
        result = import_questions(request.files.get("file"))
    except ValueError as exc:
        return failure(str(exc), 400)
    return success(result, f"{result['saved']} questions saved")


register_crud_routes(bp, Question, build, joins=(Question.chapter, Chapter.subject), search=(Question.question,),
                     filters={"chapter_id": Question.chapter_id, "subject_id": Chapter.subject_id,
                              "class_id": Subject.class_id, "type": Question.type}, delete=delete)
