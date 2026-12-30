import { CalendarClock, Clock, HelpCircle, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PassPill } from '../../components/ResultView.jsx';
import Spinner from '../../components/Spinner.jsx';
import { Alert, Empty, PageHeader, Pill } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate, formatNumber, plural } from '../../utils/format.js';
import { useFetch } from '../../utils/useFetch.js';

function TestCard({ test }) {
  const last = test.results.at(-1);
  return <article className="card test-card">
    <div className="test-card-top"><span className="eyebrow">{test.subject_name}</span>{test.group !== 'completed' ? <Pill value={test.group} /> : last ? <PassPill passed={last.passed} /> : <Pill value="Not taken" />}</div>
    <h3>{test.name}</h3>
    <ul><li><HelpCircle size={15} /> {plural(test.questions_count, 'question')}</li><li><Clock size={15} /> {plural(test.duration_minutes, 'minute')}</li><li><Star size={15} /> {plural(test.total_marks, 'mark')}</li>
      <li><CalendarClock size={15} /> {test.group === 'upcoming' ? `Starts ${formatDate(test.start_at)}` : `${test.group === 'open' ? 'Ends' : new Date(test.end_at) > new Date() ? 'Open until' : 'Ended'} ${formatDate(test.end_at)}`}</li></ul>
    {test.group === 'open' && <Link className="button primary" to={`/student/tests/${test.id}`}>{test.active_attempt_id ? 'Continue test' : last ? 'Try again' : 'View test'}</Link>}
    {test.group === 'upcoming' && <Link className="button secondary" to={`/student/tests/${test.id}`}>View details</Link>}
    {last && test.group !== 'upcoming' && <Link className="score-link" to={`/student/results/${last.id}`}>{formatNumber(last.score)} / {formatNumber(last.total_marks)} · See result</Link>}
  </article>;
}

const GROUPS = [['open', 'Open now', 'No test is open now.'], ['upcoming', 'Upcoming', 'No upcoming tests.'], ['completed', 'Completed', 'You have not completed any test yet.']];

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data: tests, error } = useFetch('/student/tests');
  if (error) return <Alert>{error}</Alert>;
  if (!tests) return <Spinner />;
  return <div className="page-stack">
    <PageHeader eyebrow={`${user.class_name} · Roll no. ${user.roll_number}`} title={`Hello, ${user.name}`} description="Your tests are listed below." />
    {GROUPS.map(([key, title, empty]) => {
      const group = tests.filter((test) => test.group === key);
      return <section key={key} className="test-group"><h2>{title} <span className="count">{group.length}</span></h2>
        {group.length ? <div className="test-grid">{group.map((test) => <TestCard key={test.id} test={test} />)}</div> : <div className="card"><Empty title={empty} /></div>}</section>;
    })}
  </div>;
}
