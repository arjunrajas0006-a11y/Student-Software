"""Image storage in the local upload folder."""
from pathlib import Path
from uuid import uuid4

from flask import current_app

SIGNATURES = {"png": b"\x89PNG\r\n\x1a\n", "jpg": b"\xff\xd8\xff", "gif": b"GIF8"}


def _image_type(head):
    """Decide from the file's contents; its name can say anything."""
    for extension, signature in SIGNATURES.items():
        if head.startswith(signature):
            return extension
    return "webp" if head[:4] == b"RIFF" and head[8:12] == b"WEBP" else None


def save_image(file_storage, subfolder):
    if not file_storage or not file_storage.filename:
        raise ValueError("No file selected")
    extension = _image_type(file_storage.stream.read(12))
    file_storage.stream.seek(0)
    if not extension:
        raise ValueError("Choose a JPG, PNG, WEBP or GIF image")
    folder = Path(current_app.config["UPLOAD_FOLDER"]) / subfolder
    folder.mkdir(parents=True, exist_ok=True)
    name = f"{uuid4().hex}.{extension}"
    file_storage.save(folder / name)
    return f"{subfolder}/{name}"
