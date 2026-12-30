import os

import click

from app import create_app
from app.extensions import db
from app.models import User
from app.services.accounts import create_user, ensure_roles

app = create_app()


@app.cli.command("seed-admin")
def seed_admin():
    """Create the first admin from environment variables; never hardcode credentials."""
    username = (os.getenv("INITIAL_ADMIN_USERNAME") or "admin").strip().lower()
    password = os.getenv("INITIAL_ADMIN_PASSWORD", "")
    if len(password) < 12:
        raise click.ClickException("Set INITIAL_ADMIN_PASSWORD (12+ characters) in .env.")
    ensure_roles()
    if User.query.filter_by(username=username).first():
        db.session.commit()
        click.echo("An account with this username already exists.")
        return
    create_user("admin", name="School Administrator", username=username, password=password)
    db.session.commit()
    click.echo(f"Admin account created: {username}")


@app.cli.command("seed-demo")
def seed_demo():
    """Add sample classes, students, questions and tests for trying the software."""
    from scripts.seed_demo import run
    run()


if __name__ == "__main__":
    app.run(port=int(os.getenv("PORT") or 5001))
