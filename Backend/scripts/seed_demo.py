"""Sample data for trying the software. Run with: flask seed-demo"""
import os
import secrets
from datetime import timedelta

import click

from app.extensions import db
from app.models import Chapter, Question, SchoolClass, Student, Subject, Test, TestQuestion, utcnow
from app.services.accounts import create_user

QUESTIONS = [
    ("multiple_choice", "Which of these is a source of light?", ["Moon", "Sun", "Mirror", "Glass"], "B", 1),
    ("multiple_choice", "What bends when it passes from air into water?", ["Light", "Iron", "Wood", "Stone"], "A", 1),
    ("multiple_choice", "Which mirror is used in vehicle side mirrors?", ["Plane", "Concave", "Convex", "None of these"], "C", 1),
    ("multiple_choice", "How many colours are there in a rainbow?", ["5", "6", "7", "8"], "C", 1),
    ("true_false", "Light travels in a straight line.", [], "True", 1),
    ("true_false", "The Moon makes its own light.", [], "False", 1),
    ("true_false", "Light travels faster than sound.", [], "True", 1),
    ("fill_blank", "The splitting of white light into colours is called ____.", [], "dispersion", 1),
    ("fill_blank", "The bouncing back of light from a surface is called ____.", [], "reflection", 1),
    ("fill_blank", "The part of the eye that controls the size of the pupil is the ____.", [], "iris", 1),
]


def run():
    if SchoolClass.query.first():
        raise click.ClickException("The database already has classes. Demo data is only for an empty database.")
    password = os.getenv("DEMO_PASSWORD") or secrets.token_urlsafe(8)
    eight, nine = SchoolClass(name="Class 8"), SchoolClass(name="Class 9")
    db.session.add_all([eight, nine])
    db.session.flush()
    science = Subject(name="Science", class_id=eight.id)
    db.session.add_all([science, Subject(name="Maths", class_id=eight.id), Subject(name="Science", class_id=nine.id)])
    db.session.flush()
    light = Chapter(name="Light", subject_id=science.id)
    db.session.add(light)
    db.session.flush()
    questions = [Question(chapter_id=light.id, type=kind, question=text, correct_answer=answer, marks=marks,
                          **dict(zip(("option_a", "option_b", "option_c", "option_d"), options)))
                 for kind, text, options, answer, marks in QUESTIONS]
    db.session.add_all(questions)
    create_user("teacher", name="Demo Teacher", username="teacher", password=password)
    for number, (name, group) in enumerate((("Demo Student One", eight), ("Demo Student Two", eight), ("Demo Student Three", nine)), 1):
        user = create_user("student", name=name, username=f"student{number}", password=password)
        db.session.add(Student(user_id=user.id, class_id=group.id, roll_number=str(number)))
    now = utcnow()
    for name, picked, start, end, status in (
        ("Light: Chapter Test", questions, now, now + timedelta(days=30), "published"),
        ("Light: Revision Test", questions[:5], now + timedelta(days=7), now + timedelta(days=37), "published"),
        ("Light: Draft Test", questions[5:], now, now + timedelta(days=30), "draft"),
    ):
        test = Test(name=name, class_id=eight.id, subject_id=science.id, duration_minutes=15, pass_mark=len(picked) * 4 // 10,
                    start_at=start, end_at=end, status=status, show_correct_answers=True)
        test.items = [TestQuestion(question=q, position=i) for i, q in enumerate(picked, 1)]
        db.session.add(test)
    db.session.commit()
    click.echo(f"Demo data added. Logins: teacher, student1, student2 (Class 8), student3 (Class 9). Password: {password}")
