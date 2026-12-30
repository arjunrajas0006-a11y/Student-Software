from app.extensions import db
from app.models.base import BaseModel, UTCDateTime

QUESTION_TYPES = {
    "multiple_choice": "Multiple choice",
    "true_false": "True or false",
    "fill_blank": "Fill in the blank",
}


class Question(BaseModel):
    __tablename__ = "questions"
    chapter_id = db.Column(db.Integer, db.ForeignKey("chapters.id"), nullable=False, index=True)
    type = db.Column(db.String(30), nullable=False)
    question = db.Column(db.Text, nullable=False)
    image = db.Column(db.String(255))
    option_a = db.Column(db.Text)
    option_b = db.Column(db.Text)
    option_c = db.Column(db.Text)
    option_d = db.Column(db.Text)
    # A-D for multiple choice, True/False, or the text for fill in the blank.
    correct_answer = db.Column(db.Text, nullable=False)
    marks = db.Column(db.Numeric(6, 2), nullable=False)
    chapter = db.relationship("Chapter", lazy="joined")

    @property
    def options(self):
        if self.type == "true_false":
            return [{"key": "True", "text": "True"}, {"key": "False", "text": "False"}]
        if self.type != "multiple_choice":
            return []
        return [{"key": key.upper(), "text": getattr(self, f"option_{key}")}
                for key in "abcd" if getattr(self, f"option_{key}")]

    def to_dict(self):
        """Staff view: includes the correct answer."""
        data = super().to_dict()
        chapter = self.chapter
        data.update(
            type_label=QUESTION_TYPES[self.type], chapter_name=chapter.name, subject_id=chapter.subject_id,
            subject_name=chapter.subject_name, class_id=chapter.class_id, class_name=chapter.class_name,
        )
        return data

    def for_student(self):
        """Student view during a test: never includes the correct answer."""
        return {"id": self.id, "type": self.type, "question": self.question, "image": self.image,
                "options": self.options, "marks": float(self.marks)}


class Test(BaseModel):
    __tablename__ = "tests"
    name = db.Column(db.String(150), nullable=False)
    class_id = db.Column(db.Integer, db.ForeignKey("classes.id"), nullable=False, index=True)
    subject_id = db.Column(db.Integer, db.ForeignKey("subjects.id"), nullable=False, index=True)
    duration_minutes = db.Column(db.Integer, nullable=False)
    pass_mark = db.Column(db.Numeric(8, 2), nullable=False)
    start_at = db.Column(UTCDateTime, nullable=False)
    end_at = db.Column(UTCDateTime, nullable=False)
    instructions = db.Column(db.Text)
    show_correct_answers = db.Column(db.Boolean, nullable=False, default=False)
    max_attempts = db.Column(db.Integer, nullable=False, default=1)
    status = db.Column(db.String(20), nullable=False, default="draft", index=True)  # draft -> published -> closed

    school_class = db.relationship("SchoolClass", lazy="joined")
    subject = db.relationship("Subject", lazy="joined")
    items = db.relationship("TestQuestion", order_by="TestQuestion.position", cascade="all, delete-orphan")

    @property
    def questions(self):
        return [item.question for item in self.items]

    @property
    def total_marks(self):
        return sum((question.marks for question in self.questions), 0)

    def to_dict(self):
        data = super().to_dict()
        data.update(class_name=self.school_class.name, subject_name=self.subject.name,
                    questions_count=len(self.items), total_marks=float(self.total_marks))
        return data


class TestQuestion(db.Model):
    __tablename__ = "test_questions"
    __table_args__ = (db.UniqueConstraint("test_id", "question_id", name="uq_test_question"),)
    id = db.Column(db.Integer, primary_key=True)
    test_id = db.Column(db.Integer, db.ForeignKey("tests.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = db.Column(db.Integer, db.ForeignKey("questions.id"), nullable=False, index=True)
    position = db.Column(db.Integer, nullable=False)
    question = db.relationship("Question", lazy="joined")


class Attempt(BaseModel):
    __tablename__ = "attempts"
    __table_args__ = (db.UniqueConstraint("test_id", "student_id", "attempt_no", name="uq_attempt_number"),)
    test_id = db.Column(db.Integer, db.ForeignKey("tests.id"), nullable=False, index=True)
    student_id = db.Column(db.Integer, db.ForeignKey("students.id"), nullable=False, index=True)
    attempt_no = db.Column(db.Integer, nullable=False)
    status = db.Column(db.String(20), nullable=False, default="in_progress", index=True)
    started_at = db.Column(UTCDateTime, nullable=False)
    deadline_at = db.Column(UTCDateTime, nullable=False, index=True)
    submitted_at = db.Column(UTCDateTime)
    auto_submitted = db.Column(db.Boolean, nullable=False, default=False)
    score = db.Column(db.Numeric(8, 2))
    total_marks = db.Column(db.Numeric(8, 2))
    pass_mark = db.Column(db.Numeric(8, 2))
    percentage = db.Column(db.Numeric(5, 2))
    passed = db.Column(db.Boolean)

    test = db.relationship("Test", lazy="joined")
    student = db.relationship("Student", lazy="joined")
    answers = db.relationship("Answer", cascade="all, delete-orphan")

    def to_dict(self):
        data = super().to_dict()
        data.update(
            test_name=self.test.name, subject_name=self.test.subject.name, class_name=self.test.school_class.name,
            student_name=self.student.user.name, roll_number=self.student.roll_number,
        )
        return data


class Answer(db.Model):
    __tablename__ = "answers"
    __table_args__ = (db.UniqueConstraint("attempt_id", "question_id", name="uq_attempt_question"),)
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey("attempts.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = db.Column(db.Integer, db.ForeignKey("questions.id"), nullable=False)
    answer = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean)
    marks_awarded = db.Column(db.Numeric(6, 2))
