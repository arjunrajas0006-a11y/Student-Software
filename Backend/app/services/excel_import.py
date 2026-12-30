"""Sample Excel file and bulk question upload."""
from datetime import date, datetime, time
from io import BytesIO

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

from app.extensions import db
from app.models import QUESTION_TYPES, Chapter, Question
from app.services.questions import clean_question, normalize_answer

COLUMNS = ["Class", "Subject", "Chapter", "Question", "Type", "Option A", "Option B", "Option C", "Option D",
           "Correct Answer", "Marks"]
FIELDS = ["class", "subject", "chapter", "question", "type", "option_a", "option_b", "option_c", "option_d",
          "correct_answer", "marks"]
MAX_ROWS = 2000
TYPE_NAMES = {normalize_answer(label): key for key, label in QUESTION_TYPES.items()}
TYPE_NAMES.update({"mcq": "multiple_choice", "true/false": "true_false", "true false": "true_false",
                   "fill in the blanks": "fill_blank"})


def sample_file():
    book = Workbook()
    sheet = book.active
    sheet.title = "Questions"
    sheet.append(COLUMNS)
    for cell in sheet[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="0B1B33")
        cell.alignment = Alignment(vertical="center")
    # Use a real chapter when there is one, so the example rows upload as they are.
    chapter = Chapter.query.order_by(Chapter.id).first()
    place = [chapter.class_name, chapter.subject_name, chapter.name] if chapter else ["Class 8", "Science", "Light"]
    for row in (
        ["Which of these is a source of light?", "Multiple choice", "Moon", "Sun", "Mirror", "Glass", "B", 1],
        ["Light travels in a straight line.", "True or false", None, None, None, None, "True", 1],
        ["The splitting of white light into colours is called ____.", "Fill in the blank", None, None, None, None, "dispersion", 1],
    ):
        sheet.append(place + row)
    for column, width in zip("ABCDEFGHIJK", (12, 16, 20, 56, 20, 16, 16, 16, 16, 20, 9)):
        sheet.column_dimensions[column].width = width
    # Text format stops Excel turning an answer such as 1/2 into a date.
    for row in sheet.iter_rows(min_row=2, max_row=500, max_col=10):
        for cell in row:
            cell.number_format = "@"
    types = DataValidation(type="list", formula1=f'"{",".join(QUESTION_TYPES.values())}"', allow_blank=True)
    sheet.add_data_validation(types)
    types.add(f"E2:E{MAX_ROWS + 1}")
    sheet.freeze_panes = "A2"

    notes = book.create_sheet("How to fill")
    notes.column_dimensions["A"].width = 95
    for line in (
        "Replace the example rows with your own questions. Keep the first row as it is.",
        "Class, Subject and Chapter must already be added in the software, with the same spelling.",
        "Type: Multiple choice, True or false, or Fill in the blank.",
        "Fill Options A to D only for multiple choice. Correct Answer is then A, B, C or D.",
        "True or false: Correct Answer is True or False.",
        "Fill in the blank: capital letters and extra spaces are ignored when marking.",
        f"Up to {MAX_ROWS} questions in one file. Images are added later with Edit.",
    ):
        notes.append([line])
    stream = BytesIO()
    book.save(stream)
    stream.seek(0)
    return stream


def _cell(value):
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return "" if value is None else str(value).strip()


def _read_rows(stream):
    try:
        book = load_workbook(stream, read_only=True, data_only=True)
        rows = book.worksheets[0].iter_rows(values_only=True, max_col=len(COLUMNS))
        header = [_cell(value) for value in next(rows, ())]
        # Read only as far as the limit; one extra row shows that there are too many.
        filled = []
        for number, row in enumerate(rows, start=2):
            if any(_cell(value) for value in row):
                filled.append((number, list(row) + [None] * (len(COLUMNS) - len(row))))
                if len(filled) > MAX_ROWS:
                    break
    except Exception as exc:  # openpyxl raises many types for damaged or non-Excel files
        raise ValueError("This is not a valid Excel file. Download the sample file, fill it and upload it as .xlsx.") from exc
    if [name.casefold() for name in header] != [name.casefold() for name in COLUMNS]:
        raise ValueError("The columns do not match the sample file. The first row must be: " + ", ".join(COLUMNS))
    if len(filled) > MAX_ROWS:
        raise ValueError(f"The file has more than {MAX_ROWS} questions. Split it into smaller files.")
    if not filled:
        raise ValueError("The file has no questions.")
    return filled


def _find_chapter(tree, names):
    """Return (chapter_id, mistake)."""
    level = tree
    for label, name in zip(("Class", "Subject", "Chapter"), names):
        if not name:
            return None, f"{label} is empty"
        level = level.get(normalize_answer(name))
        if level is None:
            return None, f"{label} “{name}” is not in the software. Add it in Set Up or correct the spelling"
    return level, None


def import_questions(file_storage):
    """Save every correct row and report the others with their row number and reasons."""
    if not file_storage or not file_storage.filename:
        raise ValueError("Choose an Excel file to upload.")
    if not file_storage.filename.lower().endswith(".xlsx"):
        raise ValueError("This is not an Excel (.xlsx) file. If it is an older .xls file, save it as .xlsx first.")
    rows = _read_rows(file_storage.stream)

    tree = {}
    for chapter in Chapter.query.all():
        subjects = tree.setdefault(normalize_answer(chapter.class_name), {})
        subjects.setdefault(normalize_answer(chapter.subject_name), {})[normalize_answer(chapter.name)] = chapter.id
    seen = {(chapter_id, normalize_answer(text)) for chapter_id, text in
            db.session.query(Question.chapter_id, Question.question)}

    saved, errors = 0, []
    for number, row in rows:
        mistakes = [f"{COLUMNS[i]} was changed to a date by Excel. Format the cell as Text and type it again"
                    for i, value in enumerate(row) if isinstance(value, (datetime, date, time))]
        data = {field: _cell(value) for field, value in zip(FIELDS, row)}
        chapter_id, mistake = _find_chapter(tree, [data["class"], data["subject"], data["chapter"]])
        if mistake:
            mistakes.append(mistake)
        type_name = normalize_answer(data["type"])
        data["type"] = TYPE_NAMES.get(type_name)
        values, found = clean_question(data)
        if type_name == "written answer":
            found = [text if not text.startswith("Type must") else "Written answers are not available in this version" for text in found]
        mistakes += found
        key = (chapter_id, normalize_answer(data["question"]))
        if chapter_id and data["question"] and key in seen:
            mistakes.append("This question is already in the chapter")
        if mistakes:
            errors.append({"row": number, "question": data["question"][:120], "reasons": mistakes})
            continue
        seen.add(key)
        db.session.add(Question(chapter_id=chapter_id, **values))
        saved += 1
    db.session.commit()
    return {"saved": saved, "failed": len(errors), "errors": errors}
