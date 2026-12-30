import re

from email_validator import EmailNotValidError, validate_email

USERNAME = re.compile(r"[a-z0-9._@-]{3,80}")
MIN_PASSWORD = 8


def text(data, key, label, max_length, required=False):
    """Trimmed text from a request, or None when it is blank."""
    value = data.get(key)
    value = "" if value is None else str(value).strip()
    if not value and required:
        raise ValueError(f"{label} is required")
    if len(value) > max_length:
        raise ValueError(f"{label} must be {max_length} characters or fewer")
    return value or None


def username(value):
    value = str(value or "").strip().lower()
    if not USERNAME.fullmatch(value):
        raise ValueError("Username must be 3 or more letters, numbers, or . _ - @ with no spaces")
    return value


def password(value):
    if not isinstance(value, str) or len(value) < MIN_PASSWORD:
        raise ValueError(f"Password must be at least {MIN_PASSWORD} characters")
    return value


def email(data):
    """The address in its standard form, or None when it is blank.

    Checks how the address is written, not whether the mailbox exists.
    """
    value = text(data, "email", "Email", 255)
    if not value:
        return None
    try:
        return validate_email(value, check_deliverability=False).normalized
    except EmailNotValidError:
        raise ValueError(f"“{value}” is not a valid email address. Example: name@gmail.com") from None


def boolean(value, label):
    if not isinstance(value, bool):
        raise ValueError(f"{label} must be true or false")
    return value


def integer(value, label, low, high):
    try:
        if isinstance(value, bool) or int(value) != float(value):
            raise ValueError
        number = int(value)
    except (TypeError, ValueError, OverflowError):
        raise ValueError(f"{label} must be a whole number") from None
    if not low <= number <= high:
        raise ValueError(f"{label} must be between {low} and {high}")
    return number
