import { Check, Minus, X } from 'lucide-react';
import { mediaUrl } from '../api/client.js';
import { formatDate, formatNumber } from '../utils/format.js';
import { Pill } from './ui.jsx';

const answerText = (question, answer) => {
  if (!answer) return 'Not answered';
  const option = question.options.find((item) => item.key === answer);
  return option && question.type === 'multiple_choice' ? `${answer}. ${option.text}` : answer;
};

/** Marks summary, then each question when the correct answers may be shown. */
export default function ResultView({ result }) {
  return <>
    <section className={`card result-hero ${result.passed ? 'is-pass' : 'is-fail'}`}>
      <div><small>Marks</small><strong>{formatNumber(result.score)} / {formatNumber(result.total_marks)}</strong></div>
      <div><small>Percentage</small><strong>{formatNumber(result.percentage)}%</strong></div>
      <div><small>Result</small><strong className="result-word">{result.passed ? 'Pass' : 'Fail'}</strong></div>
      <div><small>Pass mark</small><strong>{formatNumber(result.pass_mark)}</strong></div>
      <p>Submitted {formatDate(result.submitted_at)}{result.auto_submitted && ' (automatically)'}</p>
    </section>
    {result.answers_visible ? <section className="review-list">{result.review.map((question, index) => {
      const state = !question.answer ? 'skipped' : question.is_correct ? 'right' : 'wrong';
      const Icon = { skipped: Minus, right: Check, wrong: X }[state];
      return <article className="card review-item" key={question.id}>
        <span className={`review-mark ${state}`} title={state}><Icon size={17} strokeWidth={3} /></span>
        <div><h3>{index + 1}. {question.question}</h3>
          {question.image && <img className="question-image" src={mediaUrl(question.image)} alt={`Picture for question ${index + 1}`} />}
          <dl><dt>Answer given</dt><dd>{answerText(question, question.answer)}</dd>{!question.is_correct && <><dt>Correct answer</dt><dd className="correct">{answerText(question, question.correct_answer)}</dd></>}</dl></div>
        <span className="review-marks">{formatNumber(question.marks_awarded)} / {formatNumber(question.marks)}</span>
      </article>;
    })}</section>
      : <p className="card note-card">{result.answers_later ? 'The correct answers will be shown when you have no attempts left or the test has ended.' : 'The correct answers are not shown for this test.'}</p>}
  </>;
}

export const PassPill = ({ passed }) => <Pill value={passed ? 'Pass' : 'Fail'} />;
