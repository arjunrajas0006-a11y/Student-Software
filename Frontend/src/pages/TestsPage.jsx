import { useCallback, useState } from 'react';
import { ClipboardList, Edit3, Lock, Plus, Send, Trash2, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../api/client.js';
import FilterBar from '../components/FilterBar.jsx';
import Spinner from '../components/Spinner.jsx';
import Toast from '../components/Toast.jsx';
import { Alert, Empty, PageHeader, Pagination, Pill } from '../components/ui.jsx';
import { resources } from '../config/resources.js';
import { formatDate, formatNumber } from '../utils/format.js';
import { useFetch, withQuery } from '../utils/useFetch.js';

const STATUS = { name: 'status', label: 'Status', type: 'select', options: ['draft', 'published', 'closed'].map((value) => ({ value, label: value.replace(/^\w/, (c) => c.toUpperCase()) })) };
const FIELDS = [...resources.subjects.filters, STATUS];

export default function TestsPage() {
  const [filters, setFilters] = useState({ search: '', class_id: '', status: '' });
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);
  const { data: tests, meta, loading, error, reload } = useFetch(withQuery('/manage/tests', { ...filters, page }));
  const { data: options } = useFetch('/manage/options');
  const closeToast = useCallback(() => setToast(null), []);

  const act = async (question, request, message) => {
    if (!window.confirm(question)) return;
    try { await request(); setToast({ message }); reload(); } catch (failure) { setToast({ type: 'error', message: getErrorMessage(failure) }); }
  };
  const publish = (test) => act(`Publish “${test.name}”? ${test.class_name} students will see it.`, () => api.post(`/manage/tests/${test.id}/publish`), 'Test published.');
  const close = (test) => act(`Close “${test.name}”? Students still answering will be submitted now. A closed test cannot be opened again.`, () => api.post(`/manage/tests/${test.id}/close`), 'Test closed.');
  const remove = (test) => act(`Delete “${test.name}”? This cannot be undone.`, () => api.delete(`/manage/tests/${test.id}`), 'Test deleted.');

  return <div className="page-stack">
    <PageHeader icon={ClipboardList} title="Tests" description="Students see a test only after you publish it."><Link className="button primary" to="/tests/new"><Plus size={17} /> Create test</Link></PageHeader>
    <section className="card table-card">
      <FilterBar fields={FIELDS} options={options} values={filters} placeholder="Search tests" onChange={(next) => { setFilters(next); setPage(1); }} />
      <Alert>{error}</Alert>
      {!tests ? loading && <Spinner /> : tests.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Test</th><th>Questions</th><th>Time</th><th>Open from</th><th>Until</th><th>Status</th><th className="align-right">Actions</th></tr></thead>
        <tbody>{tests.map((test) => <tr key={test.id}>
          <td><Link to={`/tests/${test.id}`}><strong>{test.name}</strong></Link><small className="block muted">{test.class_name} · {test.subject_name}</small></td>
          <td>{test.questions_count}<small className="block muted">{formatNumber(test.total_marks)} marks</small></td><td>{test.duration_minutes} min</td>
          <td className="muted">{formatDate(test.start_at)}</td><td className="muted">{formatDate(test.end_at)}</td><td><Pill value={test.status} /></td>
          <td><div className="row-actions">
            {test.status === 'draft' && <button className="button small" onClick={() => publish(test)}><Send size={14} /> Publish</button>}
            {test.status === 'published' && <button className="button small" onClick={() => close(test)}><Lock size={14} /> Close</button>}
            {test.status !== 'draft' && <Link className="icon-button" to={`/results?test_id=${test.id}`} aria-label="Results" title="Results"><Trophy size={16} /></Link>}
            <Link className="icon-button" to={`/tests/${test.id}`} aria-label="Edit" title="Edit"><Edit3 size={16} /></Link>
            <button className="icon-button danger" onClick={() => remove(test)} aria-label="Delete" title="Delete"><Trash2 size={16} /></button>
          </div></td></tr>)}</tbody></table></div>
        : <Empty title="No tests found">Create a test from the questions you uploaded.</Empty>}
      <Pagination meta={meta} onPage={setPage} loading={loading} />
    </section>
    <Toast toast={toast} onClose={closeToast} />
  </div>;
}
