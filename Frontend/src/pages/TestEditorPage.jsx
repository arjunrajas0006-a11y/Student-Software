import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, getErrorMessage, unwrap } from '../api/client.js';
import { useConfirm } from '../components/Confirm.jsx';
import LinkedSelect, { changeLinked } from '../components/LinkedSelect.jsx';
import PageSkeleton, { TableSkeleton } from '../components/Skeleton.jsx';
import { Alert, Empty, PageHeader, Pagination, Pill } from '../components/ui.jsx';
import { resources } from '../config/resources.js';
import { formatNumber, plural, toLocalInput } from '../utils/format.js';
import { useFetch, withQuery } from '../utils/useFetch.js';

const [CLASS, SUBJECT, CHAPTER, TYPE] = resources.questions.filters;
const RULES = 'Answer every question.\nThe timer does not stop if you close or refresh the page.\nYou cannot change answers after submitting.';

export default function TestEditorPage() {
  const { testId } = useParams();
  const isNew = testId === 'new';
  const options = useFetch('/manage/options');
  const test = useFetch(isNew ? null : `/manage/tests/${testId}`);
  const questions = useFetch(isNew ? null : `/manage/tests/${testId}/questions`);
  const error = options.error || test.error || questions.error;
  if (error) return <Alert>{error}</Alert>;
  if (!options.data || (!isNew && (!test.data || !questions.data))) return <PageSkeleton />;
  return <Editor key={testId} test={test.data} chosen={questions.data || []} options={options.data} />;
}

function Editor({ test, chosen, options }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [values, setValues] = useState(() => (test ? { ...test, start_at: toLocalInput(test.start_at), end_at: toLocalInput(test.end_at), instructions: test.instructions || '' } : {
    name: '', class_id: '', subject_id: '', duration_minutes: 30, pass_mark: '', start_at: toLocalInput(Date.now()), end_at: toLocalInput(Date.now() + 7 * 864e5),
    instructions: RULES, show_correct_answers: false, max_attempts: 1,
  }));
  const [picked, setPicked] = useState(chosen);
  const [filters, setFilters] = useState({ search: '', chapter_id: '', type: '' });
  const [page, setPage] = useState(1);
  const [error, setError] = useState(useLocation().state?.error || '');
  const [busy, setBusy] = useState(false);
  const bank = useFetch(values.subject_id ? withQuery('/manage/questions', { ...filters, subject_id: values.subject_id, page }) : null);
  const total = picked.reduce((sum, question) => sum + question.marks, 0);
  const pickedIds = useMemo(() => new Set(picked.map((question) => question.id)), [picked]);
  const closed = test?.status === 'closed';

  const set = (name, value) => setValues((current) => ({ ...current, [name]: value }));
  const setLinked = async (name, value) => {
    if (picked.length && !await confirm({ title: 'Remove the picked questions?', text: 'The picked questions belong to the current class and subject. Changing it removes them from this test.', action: 'Change and remove' })) return;
    setPicked([]); setPage(1); setFilters({ search: '', chapter_id: '', type: '' });
    setValues((current) => changeLinked(current, name, value));
  };
  const move = (index, step) => setPicked((current) => { const next = [...current]; [next[index], next[index + step]] = [next[index + step], next[index]]; return next; });
  const remove = (id) => setPicked((current) => current.filter((question) => question.id !== id));
  const add = (items) => setPicked((current) => [...current, ...items.filter((item) => !current.some((question) => question.id === item.id))]);

  const save = async (event) => {
    event.preventDefault();
    const publish = event.nativeEvent.submitter?.value === 'publish';
    if (publish && !await confirm({ title: 'Publish this test?', text: `Students of the class will see “${values.name}”.`, action: 'Publish' })) return;
    // Send an unchanged time exactly as it was; the input has no seconds.
    const moment = (key) => (test && values[key] === toLocalInput(test[key]) ? test[key] : new Date(values[key]).toISOString());
    const body = { ...values, start_at: moment('start_at'), end_at: moment('end_at'), question_ids: picked.map((question) => question.id) };
    setBusy(true); setError('');
    let id = test?.id;
    try {
      if (id) await api.put(`/manage/tests/${id}`, body); else id = unwrap(await api.post('/manage/tests', body)).id;
      if (publish) await api.post(`/manage/tests/${id}/publish`);
      navigate('/tests');
    } catch (failure) {
      setError(getErrorMessage(failure)); setBusy(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      // The draft was saved but not published: carry on editing that draft.
      if (!test && id) navigate(`/tests/${id}`, { replace: true, state: { error: getErrorMessage(failure) } });
    }
  };
  const passHelp = picked.length > 0 && (Number(values.pass_mark) > total
    ? <small className="field-warning" role="status">Too high. This test has only {plural(total, 'mark')}. Enter {formatNumber(total)} or less, or add more questions.</small>
    : <small>Out of {plural(total, 'mark')}.</small>);
  const input = (name, label, type, extra = {}, help = null) => <div className="field"><label htmlFor={name}>{label}</label><input id={name} type={type} required value={values[name]} onChange={(event) => set(name, event.target.value)} {...extra} />{help}</div>;

  return <form className="page-stack" onSubmit={save}>
    <PageHeader eyebrow="Tests" title={test ? test.name : 'Create test'} description={closed ? 'This test is closed. Only its name and the correct answers setting can change.' : 'Fill the details, then pick questions.'}>
      {test && <Pill value={test.status} />}<Link className="button secondary" to="/tests">Cancel</Link>
      <button className={`button ${test && test.status !== 'draft' ? 'primary' : 'secondary'}`} value="save" disabled={busy}>{test && test.status !== 'draft' ? 'Save changes' : 'Save as draft'}</button>
      {(!test || test.status === 'draft') && <button className="button primary" value="publish" disabled={busy}>Save and publish</button>}
    </PageHeader>
    <Alert>{error}</Alert>
    <section className="card form"><h2>Details</h2><div className="form-grid three">
      {input('name', 'Test name', 'text', { maxLength: 150 })}
      <div className="field"><label htmlFor="class_id">Class</label><LinkedSelect id="class_id" required field={CLASS} options={options} values={values} onChange={setLinked} blank="Choose…" /></div>
      <div className="field"><label htmlFor="subject_id">Subject</label><LinkedSelect id="subject_id" required field={SUBJECT} options={options} values={values} onChange={setLinked} blank={values.class_id ? 'Choose…' : 'Choose the class first'} /></div>
      {input('start_at', 'Start date', 'datetime-local')}{input('end_at', 'End date', 'datetime-local')}
      {input('duration_minutes', 'Duration (minutes)', 'number', { min: 1, max: 300 })}
      {input('pass_mark', 'Pass mark', 'number', { min: 0, step: 0.01 }, passHelp)}{input('max_attempts', 'Attempts allowed', 'number', { min: 1, max: 20 })}
      <label className="checkbox-field"><input type="checkbox" checked={values.show_correct_answers} onChange={(event) => set('show_correct_answers', event.target.checked)} /> Show correct answers with the result</label>
      <div className="field field-wide"><label htmlFor="instructions">Rules shown before the test <small>(optional)</small></label><textarea id="instructions" rows={4} value={values.instructions} onChange={(event) => set('instructions', event.target.value)} /></div>
    </div></section>
    {closed ? null : <div className="picker">
      <section className="card table-card"><div className="card-head"><h2>Question bank</h2>{bank.data?.length > 0 && <button type="button" className="button small" onClick={() => add([...bank.data].reverse())}><Plus size={14} /> Add all on this page</button>}</div>
        {values.subject_id ? <>
          <PickerFilters key={values.subject_id} subjectId={values.subject_id} options={options} filters={filters} onChange={(next) => { setFilters({ search: next.search, chapter_id: next.chapter_id, type: next.type }); setPage(1); }} />
          <Alert>{bank.error}</Alert>
          {!bank.data ? bank.loading && <TableSkeleton /> : bank.data.length ? <ul className="question-list">{bank.data.map((question) => <li key={question.id}><label><input type="checkbox" checked={pickedIds.has(question.id)} onChange={(event) => (event.target.checked ? add([question]) : remove(question.id))} /><span>{question.question}<small>{question.type_label} · {question.chapter_name} · {plural(question.marks, 'mark')}</small></span></label></li>)}</ul> : <Empty title="No questions found">Add questions for this subject first.</Empty>}
          <Pagination meta={bank.meta} onPage={setPage} loading={bank.loading} />
        </> : <Empty title="Choose a class and subject">Its questions will be listed here.</Empty>}
      </section>
      <section className="card table-card"><div className="card-head"><h2>In this test</h2><strong className="picked-total">{plural(picked.length, 'question')} · {plural(total, 'mark')}</strong></div>
        {picked.length ? <ol className="question-list picked">{picked.map((question, index) => <li key={question.id}><b>{index + 1}</b><span>{question.question}<small>{question.type_label} · {plural(question.marks, 'mark')}</small></span>
          <div className="row-actions"><button type="button" className="icon-button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move question ${index + 1} up`}><ArrowUp size={15} /></button><button type="button" className="icon-button" disabled={index === picked.length - 1} onClick={() => move(index, 1)} aria-label={`Move question ${index + 1} down`}><ArrowDown size={15} /></button><button type="button" className="icon-button danger" onClick={() => remove(question.id)} aria-label={`Remove question ${index + 1}`}><X size={15} /></button></div></li>)}</ol>
          : <Empty title="No questions picked">Tick questions in the question bank.</Empty>}
      </section>
    </div>}
  </form>;
}

/** Not a nested form: Search here must not save the test. */
function PickerFilters({ subjectId, options, filters, onChange }) {
  const values = { ...filters, subject_id: subjectId };
  return <div className="filter-bar">
    <input type="search" aria-label="Search questions" placeholder="Search questions" value={filters.search} onChange={(event) => onChange({ ...values, search: event.target.value })} onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} />
    <LinkedSelect field={CHAPTER} options={options} values={values} onChange={(name, value) => onChange({ ...values, [name]: value })} blank="All chapters" aria-label="Chapter" />
    <select aria-label="Type" value={filters.type} onChange={(event) => onChange({ ...values, type: event.target.value })}><option value="">Any type</option>{TYPE.options.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
  </div>;
}
