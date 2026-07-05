from pathlib import Path
from typing import Callable

import numpy as np
from flask import Blueprint, current_app, jsonify, request, url_for

from services.image_service import (
    blur_background,
    blur_region,
    build_result_filename,
    mosaic_region,
    read_image,
    save_image,
    sharpen_region,
    validate_region,
)
from utils.file_utils import (
    allowed_file,
    get_result_path,
    get_upload_path,
    save_uploaded_file,
    validate_image_content,
)


image_routes = Blueprint("image_routes", __name__)
Processor = Callable[[np.ndarray, tuple[int, int, int, int]], np.ndarray]


@image_routes.get("/api/health")
def health_check():
    return jsonify(status="ok", message="Backend FocusEdit đang chạy")


@image_routes.post("/api/images/upload")
def upload_image():
    if "image" not in request.files:
        return error_response("Không có file ảnh được gửi lên", 400)

    file = request.files["image"]
    if not file or not file.filename:
        return error_response("Chưa chọn file ảnh", 400)
    if not allowed_file(file.filename) or not validate_image_content(file):
        return error_response("Định dạng file không hợp lệ", 400)

    try:
        filename = save_uploaded_file(file)
        image_url = url_for("uploaded_file", filename=filename, _external=True)
        return jsonify(success=True, filename=filename, imageUrl=image_url), 201
    except OSError:
        current_app.logger.exception("Could not save uploaded image")
        return error_response("Không thể lưu ảnh đã tải lên", 500)


@image_routes.post("/api/images/blur-region")
def blur_selected_region():
    return process_request("blur", "Đã làm mờ vùng chọn", blur_region)


@image_routes.post("/api/images/sharpen-region")
def sharpen_selected_region():
    return process_request("sharpen", "Đã làm nét vùng chọn", sharpen_region)


@image_routes.post("/api/images/mosaic-region")
def mosaic_selected_region():
    return process_request("mosaic", "Đã mosaic vùng chọn", mosaic_region)


@image_routes.post("/api/images/blur-background")
def blur_image_background():
    return process_request("background_blur", "Đã làm mờ nền", blur_background)


def process_request(prefix: str, operation: str, processor: Processor):
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("Yêu cầu phải có phần thân JSON", 400)

    filename = payload.get("filename")
    if not isinstance(filename, str) or not filename:
        return error_response("Thiếu tên file", 400)
    if Path(filename).name != filename:
        return error_response("Tên file không hợp lệ", 400)

    region = parse_region(payload)
    if region is None:
        return error_response("Vùng chọn không hợp lệ", 400)

    upload_path = get_upload_path(filename)
    if not upload_path.is_file():
        return error_response("Không tìm thấy ảnh đã tải lên", 404)

    try:
        image = read_image(upload_path)
        image_height, image_width = image.shape[:2]
        if not validate_region(region, image_width, image_height):
            return error_response("Vùng chọn không hợp lệ", 400)

        result = processor(image, region)
        result_filename = build_result_filename(prefix, filename)
        save_image(result, get_result_path(result_filename))
        result_url = url_for("result_file", filename=result_filename, _external=True)
        return jsonify(
            success=True,
            resultFilename=result_filename,
            resultUrl=result_url,
            operation=operation,
        )
    except ValueError as error:
        return error_response(str(error), 400)
    except (OSError, RuntimeError):
        current_app.logger.exception("Image processing failed")
        return error_response("Đã xảy ra lỗi khi xử lý ảnh", 500)


def parse_region(payload: dict) -> tuple[int, int, int, int] | None:
    values = []
    for key in ("x", "y", "width", "height"):
        value = payload.get(key)
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return None
        if not float(value).is_integer():
            return None
        values.append(int(value))
    return tuple(values)  # type: ignore[return-value]


def error_response(message: str, status_code: int):
    return jsonify(success=False, message=message), status_code
