from flask import Blueprint, request

from app.utils.crud import STAFF
from app.utils.decorators import roles_required
from app.utils.responses import failure, success
from app.utils.uploads import save_image

bp = Blueprint("uploads", __name__)
FOLDERS = {"questions", "students"}


@bp.post("")
@roles_required(*STAFF)
def upload():
    folder = request.form.get("folder")
    if folder not in FOLDERS:
        return failure("Unknown upload folder", 400)
    try:
        return success({"file_path": save_image(request.files.get("file"), folder)}, "Uploaded", 201)
    except ValueError as exc:
        return failure(str(exc), 400)
