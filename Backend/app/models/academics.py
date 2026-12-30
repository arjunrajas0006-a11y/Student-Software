from app.extensions import db
from app.models.base import BaseModel


class SchoolClass(BaseModel):
    __tablename__ = "classes"
    name = db.Column(db.String(80), unique=True, nullable=False)


class Subject(BaseModel):
    __tablename__ = "subjects"
    __table_args__ = (db.UniqueConstraint("class_id", "name", name="uq_subject_class_name"),)
    class_id = db.Column(db.Integer, db.ForeignKey("classes.id"), nullable=False, index=True)
    name = db.Column(db.String(120), nullable=False)
    school_class = db.relationship("SchoolClass", lazy="joined")

    @property
    def class_name(self):
        return self.school_class.name


class Chapter(BaseModel):
    __tablename__ = "chapters"
    __table_args__ = (db.UniqueConstraint("subject_id", "name", name="uq_chapter_subject_name"),)
    subject_id = db.Column(db.Integer, db.ForeignKey("subjects.id"), nullable=False, index=True)
    name = db.Column(db.String(150), nullable=False)
    subject = db.relationship("Subject", lazy="joined")

    @property
    def subject_name(self):
        return self.subject.name

    @property
    def class_id(self):
        return self.subject.class_id

    @property
    def class_name(self):
        return self.subject.class_name


class Student(BaseModel):
    __tablename__ = "students"
    __table_args__ = (db.UniqueConstraint("class_id", "roll_number", name="uq_student_class_roll"),)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, unique=True)
    class_id = db.Column(db.Integer, db.ForeignKey("classes.id"), nullable=False, index=True)
    roll_number = db.Column(db.String(30), nullable=False)
    photo = db.Column(db.String(255))
    user = db.relationship("User", lazy="joined")
    school_class = db.relationship("SchoolClass", lazy="joined")

    def to_dict(self):
        user = self.user
        return {
            "id": self.id, "name": user.name, "roll_number": self.roll_number,
            "class_id": self.class_id, "class_name": self.school_class.name,
            "mobile": user.mobile, "email": user.email, "photo": self.photo,
            "username": user.username, "is_active": user.is_active,
            "created_at": self.created_at.isoformat(),
        }
