from flask import Blueprint

from app.models import SchoolClass
from app.utils import validators
from app.utils.crud import register_crud_routes

bp = Blueprint("classes", __name__, url_prefix="/classes")


def build(data, existing):
    name = validators.text(data, "name", "Class name", 80, required=True)
    same = SchoolClass.query.filter(SchoolClass.name.ilike(name.replace("%", r"\%").replace("_", r"\_"), escape="\\")).first()
    if same and same is not existing:
        raise ValueError(f"“{same.name}” is already added")
    return {"name": name}


register_crud_routes(bp, SchoolClass, build, search=(SchoolClass.name,), order_by=(SchoolClass.name,),
                     duplicate="This class is already added")
