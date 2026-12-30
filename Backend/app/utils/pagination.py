from flask import request


def paginate_query(query, default_per_page=20, max_per_page=100):
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", default_per_page, type=int), 1), max_per_page)
    result = query.paginate(page=page, per_page=per_page, error_out=False)
    return result.items, {"page": result.page, "per_page": result.per_page, "total": result.total, "pages": result.pages}
