from flask import Flask, jsonify, send_from_directory
from werkzeug.exceptions import HTTPException

from .config import Config
from .extensions import cors, db, jwt, limiter, migrate
from app.api import api_bp


def create_app(config_object=Config):
    app = Flask(__name__)
    app.config.from_object(config_object)
    missing = [name for name in ("SECRET_KEY", "JWT_SECRET_KEY") if not app.config[name]]
    if missing:
        raise RuntimeError(f"{' and '.join(missing)} is missing. Set it in Backend/.env, or in Vercel under Settings > Environment Variables, then redeploy.")
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    limiter.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": [
        app.config["FRONTEND_ORIGIN"], "http://localhost:5174", "http://127.0.0.1:5174",
    ]}})
    from . import models  # noqa: F401
    app.register_blueprint(api_bp)

    @jwt.token_in_blocklist_loader
    def is_token_revoked(_jwt_header, jwt_payload):
        from app.models import TokenBlocklist
        return TokenBlocklist.query.filter_by(jti=jwt_payload.get("jti")).first() is not None

    def session_error(*_):
        return jsonify({"success": False, "message": "Session expired. Please log in again."}), 401

    for register in (jwt.unauthorized_loader, jwt.invalid_token_loader,
                     jwt.expired_token_loader, jwt.revoked_token_loader):
        register(session_error)

    @app.get("/")
    @app.get("/api/v1/health")
    def health():
        return jsonify({"success": True, "service": "student-software-api"})

    @app.get("/uploads/<path:filename>")
    def uploaded_file(filename):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    messages = {404: "Resource not found", 413: "The file is too large (4 MB is the limit).",
                429: "Too many attempts. Please wait a minute and try again."}

    @app.errorhandler(HTTPException)
    def http_error(error):
        return jsonify({"success": False, "message": messages.get(error.code, error.description)}), error.code

    @app.errorhandler(Exception)
    def server_error(error):
        db.session.rollback()
        app.logger.exception("Unhandled error", exc_info=error)
        return jsonify({"success": False, "message": "Something went wrong on the server. Please try again."}), 500

    return app
