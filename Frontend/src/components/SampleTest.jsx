import { useState } from 'react';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';

const QUESTIONS = [
  ['Which mirror is used in vehicle side mirrors?', ['Plane', 'Concave', 'Convex'], 2],
  ['How many colours are there in a rainbow?', ['5', '7', '9'], 1],
  ['Which of these makes its own light?', ['The Moon', 'A mirror', 'The Sun'], 2],
];

/** Three questions a visitor can answer on the home page. Nothing is sent or saved. */
export default function SampleTest() {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const finished = index === QUESTIONS.length;
  const score = QUESTIONS.filter(([, , correct], number) => answers[number] === correct).length;
  const [text, options] = QUESTIONS[index] || [];
  const choose = (option) => setAnswers((current) => { const next = [...current]; next[index] = option; return next; });
  return <section className="sample" aria-label="Sample test">
    <header><strong>Try a sample test</strong><span>{finished ? 'Result' : `Question ${index + 1} of ${QUESTIONS.length}`}</span></header>
    <span className="answer-progress" aria-hidden="true"><i style={{ width: `${(index / QUESTIONS.length) * 100}%` }} /></span>
    {finished ? <div className="sample-body" role="status"><p className="sample-score"><strong>{score} / {QUESTIONS.length}</strong>{score === QUESTIONS.length ? 'All correct.' : 'Marked as soon as you finish.'}</p>
      <ul>{QUESTIONS.map(([question, choices, correct], number) => { const right = answers[number] === correct; return <li key={question}><span className={`review-mark ${right ? 'right' : 'wrong'}`}>{right ? <Check size={15} strokeWidth={3} /> : <X size={15} strokeWidth={3} />}</span><span>{question}<small>{right ? choices[correct] : `Correct answer: ${choices[correct]}`}</small></span></li>; })}</ul>
      <button className="button secondary" onClick={() => { setIndex(0); setAnswers([]); }}><RotateCcw size={16} /> Try again</button></div>
      : <div className="sample-body"><fieldset className="options" key={index}><legend>{text}</legend>{options.map((option, number) => <label key={option} className={answers[index] === number ? 'chosen' : ''}><input type="radio" name="sample" checked={answers[index] === number} onChange={() => choose(number)} /><b>{'ABC'[number]}</b><span>{option}</span></label>)}</fieldset>
        <button className="button primary" disabled={answers[index] === undefined} onClick={() => setIndex(index + 1)}>{index === QUESTIONS.length - 1 ? 'See the result' : 'Next question'} <ArrowRight size={17} /></button></div>}
  </section>;
}
