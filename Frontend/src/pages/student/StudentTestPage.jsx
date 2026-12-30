import { useState } from 'react';
import { Clock, HelpCircle, RotateCcw, Star, Target } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getErrorMessage, unwrap } from '../../api/client.js';
import PageSkeleton from '../../components/Skeleton.jsx';
import { Alert, PageHeader, StatCard } from '../../components/ui.jsx';
import { formatDate, formatNumber } from '../../utils/format.js';
import { useFetch } from '../../utils/useFetch.js';

export default function StudentTestPage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { data: test, error, reload } = useFetch(`/student/tests/${testId}`);
  const [startError, setStartError] = useState('');
  const [busy, setBusy] = useState(false);
  if (error) return <div className="page-stack"><Alert>{error}</Alert><Link className="button secondary" to="/student">My tests</Link></div>;
  if (!test) return <PageSkeleton />;
  const start = async () => {
    setBusy(true); setStartError('');
    try { navigate(`/student/attempt/${unwrap(await api.post(`/student/tests/${test.id}/start`)).attempt_id}`); }
    catch (failure) { setStartError(getErrorMessage(failure)); setBusy(false); reload(); }
  };
  const minutesToEnd = Math.floor((new Date(test.end_at) - Date.now()) / 60000);
  const last = test.results.at(-1);
  return <div className="page-stack narrow">
    <PageHeader eyebrow={test.subject_name} title={test.name} description={`Open from ${formatDate(test.start_at)} to ${formatDate(test.end_at)}`} />
    <div className="stat-grid">
      <StatCard icon={HelpCircle} label="Questions" value={test.questions_count} /><StatCard icon={Clock} label="Minutes" value={test.duration_minutes} />
      <StatCard icon={Star} label="Total marks" value={formatNumber(test.total_marks)} /><StatCard icon={Target} label="Pass mark" value={formatNumber(test.pass_mark)} />
    </div>
    <section className="card rules"><h2>Rules</h2><ul>
      {(test.instructions || '').split('\n').filter((line) => line.trim()).map((line, index) => <li key={index}>{line}</li>)}
      <li>The test submits itself when time runs out.</li>
      <li><RotateCcw size={14} /> Attempts used: {test.attempts_used} of {test.max_attempts}.</li>
    </ul>
      {test.can_start && !test.active_attempt_id && minutesToEnd < test.duration_minutes && <Alert>This test ends soon. You will have about {Math.max(minutesToEnd, 1)} minutes instead of {test.duration_minutes}.</Alert>}
      <Alert>{startError || test.blocked_reason}</Alert>
      <div className="form-actions"><Link className="button secondary" to="/student">Back</Link>
        {last && <Link className="button secondary" to={`/student/results/${last.id}`}>See result</Link>}
        {test.can_start && <button className="button primary" onClick={start} disabled={busy}>{test.active_attempt_id ? 'Continue Test' : 'Start Test'}</button>}</div>
    </section>
  </div>;
}
