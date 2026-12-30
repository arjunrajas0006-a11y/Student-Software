import { Link } from 'react-router-dom';
import { Meter } from '../../components/Charts.jsx';
import { PassPill } from '../../components/ResultView.jsx';
import PageSkeleton from '../../components/Skeleton.jsx';
import { Alert, Empty, PageHeader } from '../../components/ui.jsx';
import { formatDate, formatNumber } from '../../utils/format.js';
import { useFetch } from '../../utils/useFetch.js';

export default function StudentResults() {
  const { data: rows, error } = useFetch('/student/results');
  if (error) return <Alert>{error}</Alert>;
  if (!rows) return <PageSkeleton />;
  return <div className="page-stack"><PageHeader title="My results" description="Marks for every test you have submitted." />
    <section className="card table-card">{rows.length ? <div className="table-scroll"><table className="data-table stack-table"><thead><tr><th>Test</th><th>Marks</th><th>Percentage</th><th>Result</th><th>Submitted</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.id}><td><Link to={`/student/results/${row.id}`}><strong>{row.test_name}</strong></Link><small className="block muted">{row.subject_name}{row.attempt_no > 1 && ` · Attempt ${row.attempt_no}`}</small></td><td data-label="Marks">{formatNumber(row.score)} / {formatNumber(row.total_marks)}</td><td data-label="Percentage"><Meter value={row.percentage} /></td><td data-label="Result"><PassPill passed={row.passed} /></td><td className="muted" data-label="Submitted">{formatDate(row.submitted_at)}</td></tr>)}</tbody></table></div>
      : <Empty title="No results yet">Your marks appear here after you submit a test.</Empty>}</section></div>;
}
