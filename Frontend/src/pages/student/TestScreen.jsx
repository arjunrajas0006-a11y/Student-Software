import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, CloudOff, Flag, Loader2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getErrorMessage, mediaUrl } from '../../api/client.js';
import Modal from '../../components/Modal.jsx';
import Spinner from '../../components/Spinner.jsx';
import { Alert } from '../../components/ui.jsx';
import { formatClock, plural } from '../../utils/format.js';
import { useFlags } from '../../utils/useFlags.js';
import { useAttempt } from '../../utils/useAttempt.js';

const SAVE = { saved: [Check, 'All answers saved'], saving: [Loader2, 'Saving…'], failed: [CloudOff, 'Not saved. Trying again…'] };
const isAnswered = (value) => Boolean(String(value ?? '').trim());

export default function TestScreen() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const showResult = useCallback(() => navigate(`/student/results/${attemptId}`, { replace: true }), [navigate, attemptId]);
  const { attempt, error, answers, answer, flush, saveState, left } = useAttempt(attemptId, showResult);
  const [flags, toggleFlag, clearFlags] = useFlags(attemptId);
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const timedOut = useRef(false);

  const submit = useCallback(async (timeUp = false) => {
    setSubmitting(true); setSubmitError('');
    const saved = await flush();
    if (saved === false && !timeUp) { setSubmitError('Some answers are not saved yet. Check your connection and try again.'); setSubmitting(false); return; }
    try { await api.post(`/student/attempts/${attemptId}/submit`, { time_up: timeUp }); clearFlags(); showResult(); }
    catch (failure) {
      if (failure.response?.status === 409) { showResult(); return; } // The server already submitted it.
      setSubmitError(getErrorMessage(failure)); setSubmitting(false);
    }
  }, [attemptId, flush, showResult, clearFlags]);

  useEffect(() => {
    if (left === 0 && !timedOut.current) { timedOut.current = true; setConfirming(false); submit(true); }
  }, [left, submit]);

  if (error) return <div className="spinner-screen"><Alert>{error}</Alert><Link className="button secondary" to="/student">My tests</Link></div>;
  if (!attempt) return <Spinner fullPage label="Opening the test…" />;
  if (left === 0) return <div className="spinner-screen"><Clock size={34} /><strong>Time is up</strong><p>Your saved answers are submitted.</p><Alert>{submitError}</Alert>{submitError ? <button className="button primary" onClick={() => submit(true)}>See my result</button> : <span className="spinner" />}</div>;

  const { questions } = attempt;
  const question = questions[index];
  const value = answers[question.id] ?? '';
  const missing = questions.map((item, number) => (isAnswered(answers[item.id]) ? null : number + 1)).filter(Boolean);
  const [SaveIcon, saveText] = SAVE[saveState];
  const flagged = questions.map((item, number) => (flags.includes(item.id) ? number + 1 : null)).filter(Boolean);
  const marked = flags.includes(question.id);
  const go = (next) => { flush(); setIndex(next); window.scrollTo(0, 0); };

  return <div className="test-screen">
    <header><div className="test-title"><strong>{attempt.test_name}</strong><small>{attempt.subject_name}</small></div>
      <span className={`save-state ${saveState}`} role="status"><SaveIcon size={15} /> <span>{saveText}</span></span>
      <span className={`timer ${left <= 60 ? 'timer-low' : ''}`} role="timer" aria-label="Time left"><Clock size={18} /> {formatClock(left)}</span>
      <button className="button primary" onClick={() => { flush(); setSubmitError(''); setConfirming(true); }}>Submit</button>
      <span className="answer-progress" aria-hidden="true"><i style={{ width: `${((questions.length - missing.length) / questions.length) * 100}%` }} /></span></header>
    <main>
      <section className="card question-card" key={question.id}>
        <div className="question-meta"><span><strong>Question {index + 1} of {questions.length}</strong> · {plural(question.marks, 'mark')}</span><button className={`flag-button ${marked ? 'on' : ''}`} aria-pressed={marked} onClick={() => toggleFlag(question.id)}><Flag size={15} /> {marked ? 'Marked for review' : 'Mark for review'}</button></div>
        <h1>{question.question}</h1>
        {question.image && <img className="question-image" src={mediaUrl(question.image)} alt={`Picture for question ${index + 1}`} />}
        {question.type === 'fill_blank'
          ? <div className="field"><label htmlFor="answer">Your answer</label><input id="answer" autoComplete="off" maxLength={1000} value={value} onChange={(event) => answer(question.id, event.target.value, true)} onBlur={flush} /></div>
          : <fieldset className="options"><legend className="visually-hidden">Choose one answer</legend>{question.options.map((option) => <label key={option.key} className={value === option.key ? 'chosen' : ''}>
            <input type="radio" name={`question-${question.id}`} checked={value === option.key} onChange={() => answer(question.id, option.key)} />{question.type === 'multiple_choice' && <b>{option.key}</b>}<span>{option.text}</span></label>)}</fieldset>}
        <div className="question-nav"><button className="button secondary" disabled={index === 0} onClick={() => go(index - 1)}><ArrowLeft size={17} /> Previous</button>
          {question.type !== 'fill_blank' && value && <button className="link-button" onClick={() => answer(question.id, '')}>Clear answer</button>}
          <button className="button secondary" disabled={index === questions.length - 1} onClick={() => go(index + 1)}>Next <ArrowRight size={17} /></button></div>
      </section>
      <aside className="card"><h2>Questions</h2><div className="number-grid">{questions.map((item, number) => {
        const done = isAnswered(answers[item.id]);
        return <button key={item.id} className={`${done ? 'done' : ''} ${number === index ? 'current' : ''} ${flags.includes(item.id) ? 'flagged' : ''}`} aria-current={number === index || undefined} aria-label={`Question ${number + 1}, ${done ? 'answered' : 'not answered'}${flags.includes(item.id) ? ', marked for review' : ''}`} onClick={() => go(number)}>{number + 1}</button>;
      })}</div><p><i className="done" /> {questions.length - missing.length} answered</p><p><i /> {missing.length} not answered</p><p><i className="flagged" /> {flagged.length} marked for review</p></aside>
    </main>
    {confirming && <Modal title="Submit your test?" onClose={() => { if (!submitting) setConfirming(false); }}><div className="form">
      <div className="submit-counts"><div><strong>{questions.length - missing.length}</strong>Answered</div><div className={missing.length ? 'warn' : ''}><strong>{missing.length}</strong>Not answered</div></div>
      {missing.length > 0 && <Alert>You have not answered {missing.length === 1 ? 'question' : 'questions'} {missing.join(', ')}.</Alert>}
      {flagged.length > 0 && <p>You marked {flagged.length === 1 ? 'question' : 'questions'} {flagged.join(', ')} for review.</p>}
      <p>You cannot change your answers after submitting.</p><Alert>{submitError}</Alert>
      <div className="form-actions"><button className="button secondary" onClick={() => setConfirming(false)} disabled={submitting}>Go back</button><button className="button primary" onClick={() => submit()} disabled={submitting}>{submitting ? 'Submitting…' : 'Submit test'}</button></div>
    </div></Modal>}
  </div>;
}
