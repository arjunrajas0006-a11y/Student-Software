import { useState } from 'react';
import { Trophy } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Meter } from '../components/Charts.jsx';
import FilterBar from '../components/FilterBar.jsx';
import { PassPill } from '../components/ResultView.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import { Alert, Empty, PageHeader, Pagination } from '../components/ui.jsx';
import { resources } from '../config/resources.js';
import { formatDate, formatNumber } from '../utils/format.js';
import { useFetch, withQuery } from '../utils/useFetch.js';

export default function ResultsPage() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ search: '', class_id: '', test_id: params.get('test_id') || '' });
  const [page, setPage] = useState(1);
  const { data: rows, meta, loading, error } = useFetch(withQuery('/manage/results', { ...filters, page }));
  const { data: options } = useFetch('/manage/options');
  const { data: tests } = useFetch(withQuery('/manage/results/tests', { class_id: filters.class_id }));
  const change = (next) => { setFilters(next.class_id === filters.class_id ? next : { ...next, test_id: '' }); setPage(1); };
  const summary = meta?.summary;
  return <div className="page-stack">
    <PageHeader icon={Trophy} title="Results" description="See results by student, test and class." />
    {summary && <div className="summary-strip card"><div><strong>{summary.count}</strong><span>Submitted</span></div><div><strong>{summary.average}%</strong><span>Average</span></div><div><strong>{summary.passed}</strong><span>Passed</span></div><div><strong>{summary.failed}</strong><span>Failed</span></div></div>}
    <section className="card table-card">
      <FilterBar fields={resources.students.filters} options={options} values={filters} placeholder="Student name or roll no." onChange={change}>
        <select aria-label="Test" value={filters.test_id} onChange={(event) => change({ ...filters, test_id: event.target.value })}><option value="">All tests</option>{(tests || []).map((test) => <option key={test.id} value={test.id}>{test.name} ({test.class_name})</option>)}</select>
      </FilterBar>
      <Alert>{error}</Alert>
      {!rows ? loading && <TableSkeleton /> : rows.length ? <div className="table-scroll"><table className="data-table stack-table"><thead><tr><th>Student</th><th>Class</th><th>Test</th><th>Marks</th><th>Percentage</th><th>Result</th><th>Submitted</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}><td><Link to={`/results/${row.id}`}><strong>{row.student_name}</strong></Link><small className="block muted">Roll no. {row.roll_number}</small></td><td data-label="Class">{row.class_name}</td><td data-label="Test">{row.test_name}{row.attempt_no > 1 && <small className="block muted">Attempt {row.attempt_no}</small>}</td><td data-label="Marks">{formatNumber(row.score)} / {formatNumber(row.total_marks)}</td><td data-label="Percentage"><Meter value={row.percentage} /></td><td data-label="Result"><PassPill passed={row.passed} /></td><td className="muted" data-label="Submitted">{formatDate(row.submitted_at)}</td></tr>)}</tbody></table></div>
        : <Empty title="No results found">Results appear here when students submit a test.</Empty>}
      <Pagination meta={meta} onPage={setPage} loading={loading} />
    </section>
  </div>;
}
