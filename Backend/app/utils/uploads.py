"""Image storage: Cloudinary when it is configured, otherwise the local upload folder."""
from pathlib import Path
from uuid import uuid4

import cloudinary.uploader
from flask import current_app

from app.config import ON_VERCEL

SIGNATURES = {"png": b"\x89PNG\r\n\x1a\n", "jpg": b"\xff\xd8\xff", "gif": b"GIF8"}


def _image_type(head):
    """Decide from the file's contents; its name can say anything."""
    for extension, signature in SIGNATURES.items():
        if head.startswith(signature):
            return extension
    return "webp" if head[:4] == b"RIFF" and head[8:12] == b"WEBP" else None


def _cloudinary_account():
    """The account settings, or None. Setting only some of them is a mistake."""
    config = current_app.config
    account = {"cloud_name": config["CLOUDINARY_CLOUD_NAME"], "api_key": config["CLOUDINARY_API_KEY"],
               "api_secret": config["CLOUDINARY_API_SECRET"]}
    if all(account.values()):
        return account
    if any(account.values()) or ON_VERCEL:
        raise ValueError("Image storage is not set up. Add the three CLOUDINARY settings.")
    return None


def is_cloudinary_configured():
    return _cloudinary_account() is not None


def save_image(file_storage, subfolder):
    """Return a full Cloudinary address, or a path served by /uploads."""
    if not file_storage or not file_storage.filename:
        raise ValueError("No file selected")
    extension = _image_type(file_storage.stream.read(12))
    file_storage.stream.seek(0)
    if not extension:
        raise ValueError("Choose a JPG, PNG, WEBP or GIF image")
    account = _cloudinary_account()
    if account:
        try:
            result = cloudinary.uploader.upload(file_storage.stream, resource_type="image", timeout=25, **account,
                                                folder=f"{current_app.config['CLOUDINARY_FOLDER']}/{subfolder}")
        except cloudinary.exceptions.Error as exc:
            current_app.logger.error("Cloudinary upload failed: %s", exc)
            raise ValueError("The image could not be stored. Please try again.") from exc
        return result["secure_url"]
    folder = Path(current_app.config["UPLOAD_FOLDER"]) / subfolder
    folder.mkdir(parents=True, exist_ok=True)
    name = f"{uuid4().hex}.{extension}"
    file_storage.save(folder / name)
    return f"{subfolder}/{name}"
