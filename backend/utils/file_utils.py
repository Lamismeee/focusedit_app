from pathlib import Path
from uuid import uuid4

from flask import current_app
from PIL import Image, UnidentifiedImageError
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename


ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG"}


def allowed_file(filename: str) -> bool:
    """Return True when a filename has a supported image extension."""
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def generate_unique_filename(filename: str) -> str:
    """Create a safe filename prefixed by a random UUID."""
    safe_name = secure_filename(filename)
    extension = Path(safe_name).suffix.lower()
    stem = Path(safe_name).stem[:80] or "image"
    return f"{uuid4().hex}_{stem}{extension}"


def validate_image_content(file: FileStorage) -> bool:
    """Inspect file bytes so a renamed non-image cannot be uploaded."""
    try:
        file.stream.seek(0)
        with Image.open(file.stream) as image:
            image.verify()
            is_valid = image.format in ALLOWED_IMAGE_FORMATS
        file.stream.seek(0)
        return is_valid
    except (UnidentifiedImageError, OSError, ValueError):
        file.stream.seek(0)
        return False


def save_uploaded_file(file: FileStorage) -> str:
    """Save an uploaded image and return its generated filename."""
    filename = generate_unique_filename(file.filename or "image.png")
    file.save(get_upload_path(filename))
    return filename


def get_upload_path(filename: str) -> Path:
    """Resolve a trusted basename inside the uploads directory."""
    return Path(current_app.config["UPLOAD_FOLDER"]) / Path(filename).name


def get_result_path(filename: str) -> Path:
    """Resolve a trusted basename inside the results directory."""
    return Path(current_app.config["RESULT_FOLDER"]) / Path(filename).name
