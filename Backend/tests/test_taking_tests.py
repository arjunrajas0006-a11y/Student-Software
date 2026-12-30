"""Checklist T12-T26."""
from datetime import timedelta

import pytest

from app.extensions import db
from app.models import Attempt, utcnow


@pytest.fixture
def ravi(add_student, login):
    add_student("ravi")
    return login("ravi")


def groups(student):
    return {test["name"]: test["group"] for test in student.get("/student/tests")["data"]}


def begin(student, test):
    return student.post(f"/student/tests/{test['id']}/start")["data"]["attempt_id"]


def answer(student, attempt, question, value, status=200):
    return student.put(f"/student/attempts/{attempt}/answers", {"question_id": question, "answer": value}, status)


def expire(attempt):
    db.session.get(Attempt, attempt).deadline_at = utcnow() - timedelta(seconds=1)
    db.session.commit()


def test_t12_t13_t14_visibility(ravi, add_test, add_student, login, admin):
    test = add_test(publish=False)
    assert groups(ravi) == {}
    ravi.get(f"/student/tests/{test['id']}", 404)
    ravi.post(f"/student/tests/{test['id']}/start", status=404)
    admin.post(f"/manage/tests/{test['id']}/publish")
    assert groups(ravi) == {"Unit test": "open"}
    add_student("other", class_id=2)
    other = login("other")
    assert groups(other) == {}
    other.get(f"/student/tests/{test['id']}", 404)
    other.post(f"/student/tests/{test['id']}/start", status=404)


def test_t15_t16_dates(ravi, add_test, admin):
    early = add_test(name="Early", starts=10, ends=20)
    late = add_test(name="Late", starts=-20, ends=5)
    admin.put(f"/manage/tests/{late['id']}", {**late, "end_at": (utcnow() - timedelta(minutes=1)).isoformat()})
    assert groups(ravi) == {"Early": "upcoming", "Late": "completed"}
    ravi.post(f"/student/tests/{early['id']}/start", status=409)
    ravi.post(f"/student/tests/{late['id']}/start", status=409)


def test_publish_rules(add_test, admin):
    empty = add_test(questions=0, publish=False)
    admin.post(f"/manage/tests/{empty['id']}/publish", status=400)
    high = add_test(publish=False, pass_mark=9)
    admin.post(f"/manage/tests/{high['id']}/publish", status=400)
    old = add_test(publish=False, starts=-20, ends=-10)
    admin.post(f"/manage/tests/{old['id']}/publish", status=400)
    admin.post(f"/manage/tests/{old['id']}/close", status=409)


def test_t17_t18_answers_kept_and_timer_continues(ravi, add_test, login):
    test = add_test()
    attempt = begin(ravi, test)
    answer(ravi, attempt, test["question_ids"][0], "B")
    row = db.session.get(Attempt, attempt)
    row.started_at -= timedelta(minutes=10)
    row.deadline_at -= timedelta(minutes=10)
    db.session.commit()
    ravi.post("/auth/logout")
    again = login("ravi")
    assert begin(again, test) == attempt
    data = again.get(f"/student/attempts/{attempt}")["data"]
    assert data["answers"] == {str(test["question_ids"][0]): "B"}
    assert 1190 <= data["seconds_left"] <= 1200


def test_correct_answers_never_sent_during_test(ravi, add_test):
    test = add_test(show_correct_answers=True)
    ravi.get(f"/student/tests/{test['id']}")
    attempt = begin(ravi, test)
    for payload in (ravi.get(f"/student/attempts/{attempt}"), answer(ravi, attempt, test["question_ids"][0], "A"),
                    ravi.get("/student/tests"), ravi.get(f"/student/tests/{test['id']}")):
        assert "correct" not in str(payload)
    ravi.get(f"/student/results/{attempt}", 404)


def test_answer_rules(ravi, add_test, add_question, add_student, login):
    test = add_test()
    attempt = begin(ravi, test)
    answer(ravi, attempt, test["question_ids"][0], "C", 409)       # not an option
    answer(ravi, attempt, add_question()["id"], "A", 409)          # not in the test
    add_student("mate")
    mate = login("mate")
    answer(mate, attempt, test["question_ids"][0], "A", 404)       # another student's test
    mate.get(f"/student/attempts/{attempt}", 404)
    mate.post(f"/student/attempts/{attempt}/submit", status=404)
    answer(ravi, attempt, test["question_ids"][0], "A")
    answer(ravi, attempt, test["question_ids"][0], "")             # cleared
    assert ravi.get(f"/student/attempts/{attempt}")["data"]["answers"] == {}


def test_t20_time_runs_out(ravi, add_test):
    test = add_test()
    attempt = begin(ravi, test)
    answer(ravi, attempt, test["question_ids"][0], "A")
    expire(attempt)
    answer(ravi, attempt, test["question_ids"][1], "A", 409)
    result = ravi.get(f"/student/results/{attempt}")["data"]
    assert result["auto_submitted"] and result["score"] == 1


def test_t20_browser_closed(ravi, add_test, admin):
    attempt = begin(ravi, add_test())
    expire(attempt)
    assert [r["id"] for r in admin.get("/manage/results")["data"]] == [attempt]


def test_timer_never_passes_end_date(ravi, add_test):
    attempt = begin(ravi, add_test(ends=5))
    assert ravi.get(f"/student/attempts/{attempt}")["data"]["seconds_left"] <= 300


def test_t21_no_changes_after_submit(ravi, add_test):
    test = add_test()
    attempt = begin(ravi, test)
    ravi.post(f"/student/attempts/{attempt}/submit")
    ravi.post(f"/student/attempts/{attempt}/submit", status=409)
    answer(ravi, attempt, test["question_ids"][0], "A", 409)
    ravi.get(f"/student/attempts/{attempt}", 409)
    ravi.post(f"/student/tests/{test['id']}/start", status=409)
    assert groups(ravi) == {"Unit test": "completed"}


@pytest.mark.parametrize("correct,percentage,passed", [(15, 75, True), (7, 35, False), (8, 40, True)])
def test_t22_t23_marks(ravi, add_test, correct, percentage, passed):
    test = add_test(questions=20, pass_mark=8)
    attempt = begin(ravi, test)
    for index, question in enumerate(test["question_ids"]):
        answer(ravi, attempt, question, "A" if index < correct else "B")
    ravi.post(f"/student/attempts/{attempt}/submit")
    result = ravi.get(f"/student/results/{attempt}")["data"]
    assert (result["score"], result["total_marks"], result["percentage"], result["passed"]) == (correct, 20, percentage, passed)


def test_fill_blank_marking(ravi, add_test, add_question):
    blank = add_question(type="fill_blank", option_a="", option_b="", correct_answer="Solar energy", marks=2)
    attempt = begin(ravi, add_test(questions=0, question_ids=[blank["id"]]))
    answer(ravi, attempt, blank["id"], "  solar   ENERGY ")
    ravi.post(f"/student/attempts/{attempt}/submit")
    assert ravi.get(f"/student/results/{attempt}")["data"]["score"] == 2


def test_t24_correct_answers_setting(ravi, add_test, admin):
    test = add_test()
    attempt = begin(ravi, test)
    ravi.post(f"/student/attempts/{attempt}/submit")
    hidden = ravi.get(f"/student/results/{attempt}")["data"]
    assert not hidden["answers_visible"] and "review" not in hidden and "correct_answer'" not in str(hidden)
    admin.put(f"/manage/tests/{test['id']}", {**test, "show_correct_answers": True})
    assert ravi.get(f"/student/results/{attempt}")["data"]["review"][0]["correct_answer"] == "A"


def test_more_attempts(ravi, add_test):
    test = add_test(max_attempts=2, show_correct_answers=True)
    first = begin(ravi, test)
    ravi.post(f"/student/attempts/{first}/submit")
    result = ravi.get(f"/student/results/{first}")["data"]
    assert result["answers_later"] and "review" not in result  # could still be used in attempt 2
    second = begin(ravi, test)
    assert second != first
    ravi.post(f"/student/attempts/{second}/submit")
    ravi.post(f"/student/tests/{test['id']}/start", status=409)
    assert ravi.get(f"/student/results/{first}")["data"]["answers_visible"]


def test_t25_t26_results(ravi, add_test, add_student, login, admin):
    test = add_test()
    add_student("mate")
    mate = login("mate")
    mine, theirs = begin(ravi, test), begin(mate, test)
    answer(ravi, mine, test["question_ids"][0], "A")
    ravi.post(f"/student/attempts/{mine}/submit")
    mate.post(f"/student/attempts/{theirs}/submit")
    assert [r["id"] for r in ravi.get("/student/results")["data"]] == [mine]
    ravi.get(f"/student/results/{theirs}", 404)
    everyone = admin.get("/manage/results")
    assert {r["student_name"] for r in everyone["data"]} == {"Ravi", "Mate"}
    assert everyone["meta"]["summary"] == {"count": 2, "average": 25.0, "passed": 1, "failed": 1}
    assert admin.get("/manage/results?search=mate&class_id=1&test_id=1")["meta"]["total"] == 1
    assert admin.get("/manage/results?class_id=2")["meta"]["total"] == 0
    assert admin.get(f"/manage/results/{mine}")["data"]["review"][0]["is_correct"]
    dashboard = admin.get("/dashboard")["data"]
    assert dashboard["counts"]["submitted"] == 2 and dashboard["counts"]["teachers"] == 1
    assert [(c["name"], c["students"], c["questions"], c["tests"], c["submitted"], c["average"]) for c in dashboard["classes"]] == [
        ("Class 8", 2, 2, 1, 2, 25.0), ("Class 9", 0, 0, 0, 0, None)]
    days = [day["submitted"] for day in dashboard["activity"]]
    assert len(days) == 14 and sum(days) == days[-1] == 2
    assert dashboard["counts"]["passed"] == sum(row["passed"] for row in dashboard["recent_results"])


def test_locked_after_students_start(ravi, add_test, admin):
    test = add_test()
    attempt = begin(ravi, test)
    question = admin.get(f"/manage/questions/{test['question_ids'][0]}")["data"]
    admin.put(f"/manage/questions/{question['id']}", {**question, "correct_answer": "B"}, 400)
    admin.delete(f"/manage/questions/{question['id']}", 409)
    admin.put(f"/manage/tests/{test['id']}", {**test, "pass_mark": 2}, 400)
    admin.put(f"/manage/tests/{test['id']}", {**test, "question_ids": test["question_ids"][:1]}, 400)
    admin.put(f"/manage/tests/{test['id']}", {**test, "name": "Renamed"})
    admin.delete(f"/manage/tests/{test['id']}", 409)
    admin.delete("/manage/students/1", 409)
    admin.post(f"/manage/tests/{test['id']}/close")
    assert ravi.get(f"/student/results/{attempt}")["data"]["auto_submitted"]


def test_edit_draft_reorders_questions(add_test, admin):
    test = add_test(questions=3, publish=False)
    order = test["question_ids"][::-1]
    admin.put(f"/manage/tests/{test['id']}", {**test, "question_ids": order})
    assert [q["id"] for q in admin.get(f"/manage/tests/{test['id']}/questions")["data"]] == order
    admin.delete(f"/manage/tests/{test['id']}")
