"""Vercel starts the API from this file. On your computer, use run.py."""
import logging

from flask import Flask, jsonify


def _load():
    """The API, or a page that names the wrong setting when it cannot start."""
    try:
        from app import create_app
        return create_app()
    except Exception as exc:
        logging.exception("The API could not start")
        # Only our own messages are shown; others could contain private details.
        message = str(exc) if type(exc) is RuntimeError else "The API could not start. See the project logs in Vercel."
    broken = Flask(__name__)

    @broken.route("/", defaults={"path": ""})
    @broken.route("/<path:path>")
    def explain(path):
        return jsonify({"success": False, "message": message}), 500

    return broken


app = _load()
