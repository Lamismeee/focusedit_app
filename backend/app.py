from pathlib import Path

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import RequestEntityTooLarge

from routes.image_routes import image_routes


BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
RESULT_DIR = BASE_DIR / "results"


def create_app() -> Flask:
    """Create and configure the FocusEdit Flask application."""
    app = Flask(__name__)
    app.config.update(
        MAX_CONTENT_LENGTH=10 * 1024 * 1024,
        UPLOAD_FOLDER=str(UPLOAD_DIR),
        RESULT_FOLDER=str(RESULT_DIR),
    )
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    RESULT_DIR.mkdir(parents=True, exist_ok=True)

    CORS(app, resources={r"/*": {"origins": "http://localhost:5173"}})
    app.register_blueprint(image_routes)

    @app.get("/uploads/<path:filename>")
    def uploaded_file(filename: str):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    @app.get("/results/<path:filename>")
    def result_file(filename: str):
        return send_from_directory(app.config["RESULT_FOLDER"], filename)

    @app.errorhandler(RequestEntityTooLarge)
    def handle_file_too_large(_error: RequestEntityTooLarge):
        return jsonify(success=False, message="Ảnh phải nhỏ hơn hoặc bằng 10 MB"), 413

    @app.errorhandler(404)
    def handle_not_found(_error):
        return jsonify(success=False, message="Không tìm thấy tài nguyên"), 404

    @app.errorhandler(500)
    def handle_server_error(_error):
        return jsonify(success=False, message="Lỗi máy chủ nội bộ"), 500

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
