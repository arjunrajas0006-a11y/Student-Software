"""Reusable CRUD route registration for admin resources.

Each resource supplies `build(data, existing)`, which validates the request and
returns the values to save, and raises ValueError to reject it.
"""
from flask import current_app, request
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.utils.decorators import roles_required
from app.utils.pagination import paginate_query
from app.utils.responses import failure, success

STAFF = ("admin", "teacher")


def register_crud_routes(bp, model, build, *, roles=STAFF, search=(), filters=None, order_by=None, joins=(),
                         where=(), labels=(), create=None, update=None, delete=None, duplicate="This record already exists"):
    """Attach GET/POST collection and GET/PUT/DELETE detail routes."""
    auth = roles_required(*roles)
    filters = filters or {}

    def serialize(item):
        return {**item.to_dict(), **{label: getattr(item, label) for label in labels}}

    def save(action, message, status=200):
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return failure("A JSON object is required", 400)
        try:
            item = action(data)
            db.session.commit()
            return success(serialize(item), message, status)
        except ValueError as exc:
            db.session.rollback()
            return failure(str(exc), 400)
        except IntegrityError:
            db.session.rollback()
            return failure(duplicate, 409)

    @bp.get("")
    @auth
    def list_items():
        query = model.query
        for target in joins:
            query = query.join(target)
        query = query.filter(*where)
        term = request.args.get("search", "").strip()
        if term and search:
            query = query.filter(or_(*(column.icontains(term, autoescape=True) for column in search)))
        for name, column in filters.items():
            if request.args.get(name):
                query = query.filter(column == request.args.get(name, type=column.type.python_type))
        query = query.order_by(*(order_by or (model.created_at.desc(), model.id.desc())))
        items, meta = paginate_query(query)
        return success([serialize(item) for item in items], meta=meta)

    @bp.post("")
    @auth
    def create_item():
        def action(data):
            values = build(data, None)
            if create:
                return create(values)
            item = model(**values)
            db.session.add(item)
            return item
        return save(action, "Created successfully", 201)

    @bp.get("/<int:item_id>")
    @auth
    def get_item(item_id):
        return success(serialize(db.get_or_404(model, item_id)))

    @bp.put("/<int:item_id>")
    @auth
    def update_item(item_id):
        item = db.get_or_404(model, item_id)

        def action(data):
            values = build(data, item)
            if update:
                update(item, values)
            else:
                for key, value in values.items():
                    setattr(item, key, value)
            return item
        return save(action, "Updated successfully")

    @bp.delete("/<int:item_id>")
    @auth
    def delete_item(item_id):
        item = db.get_or_404(model, item_id)
        try:
            if delete:
                delete(item)
            else:
                db.session.delete(item)
            db.session.commit()
            return success({"id": item_id}, "Deleted successfully")
        except ValueError as exc:
            db.session.rollback()
            return failure(str(exc), 409)
        except IntegrityError:
            db.session.rollback()
            current_app.logger.info("Delete blocked for %s:%s", model.__name__, item_id)
            return failure("This cannot be deleted because other records use it.", 409)

    return bp
