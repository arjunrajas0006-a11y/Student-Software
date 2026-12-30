"""Question rules, shared by the Add Question form and the Excel upload."""
from decimal import Decimal, InvalidOperation

OPTION_KEYS = "abcd"


def _text(value):
    return "" if value is None else str(value).strip()


def normalize_answer(value):
    """Ignore capital letters and extra spaces when comparing answers."""
    return " ".join(_text(value).split()).casefold()


def _correct_option(answer, options):
    letter = answer.upper().removeprefix("OPTION").strip()
    if len(letter) == 1 and letter in "ABCD":
        return letter if options[letter.lower()] else None
    matches = [key.upper() for key, text in options.items() if text and normalize_answer(text) == normalize_answer(answer)]
    return matches[0] if len(matches) == 1 else None


def clean_question(data):
    """Return (values, mistakes). Values are only safe to save when mistakes is empty."""
    mistakes = []
    kind = data.get("type")
    question = _text(data.get("question"))
    answer = _text(data.get("correct_answer"))
    options = {key: _text(data.get(f"option_{key}")) for key in OPTION_KEYS}

    if not question:
        mistakes.append("Question is empty")
    if not answer:
        mistakes.append("Correct Answer is empty")

    if kind == "multiple_choice":
        filled = [text for text in options.values() if text]
        if not options["a"] or not options["b"]:
            mistakes.append("Multiple choice needs at least Option A and Option B")
        elif options["d"] and not options["c"]:
            mistakes.append("Option C is empty but Option D is filled")
        if len({normalize_answer(text) for text in filled}) != len(filled):
            mistakes.append("Two options are the same")
        if answer:
            correct = _correct_option(answer, options)
            if correct:
                answer = correct
            else:
                mistakes.append("Correct Answer must be A, B, C or D and match a filled option")
    elif kind in ("true_false", "fill_blank"):
        if any(options.values()):
            mistakes.append("Options A to D are only for multiple choice")
        if kind == "true_false" and answer:
            if answer.casefold() in ("true", "false"):
                answer = answer.capitalize()
            else:
                mistakes.append("Correct Answer must be True or False")
    else:
        mistakes.append("Type must be Multiple choice, True or false, or Fill in the blank")

    marks = None
    try:
        marks = Decimal(_text(data.get("marks")))
        if not marks.is_finite() or not 0 < marks <= 1000 or marks != round(marks, 2):
            raise InvalidOperation
    except InvalidOperation:
        mistakes.append("Marks must be a number above 0 (at most 1000, two decimals)")

    values = {"type": kind, "question": question, "correct_answer": answer, "marks": marks}
    values.update({f"option_{key}": text or None for key, text in options.items()})
    return values, mistakes
