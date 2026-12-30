import { CalendarClock, Clock, HelpCircle, Hourglass, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Ring } from '../../components/Charts.jsx';
import { PassPill } from '../../components/ResultView.jsx';
import PageSkeleton from '../../components/Skeleton.jsx';
import { Alert, Empty, PageHeader, Pill } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate, formatNumber, plural } from '../../utils/format.js';
import { useFetch } from '../../utils/useFetch.js';

/** "Ends in 3 hours" when a test closes within two days. */
function endsSoon(test) {
  const hours = (new Date(test.end_at) - Date.now()) / 36e5;
  if (test.group !== 'open' || hours > 48 || hours < 0) return null;
  return hours < 1 ? `Ends in ${plural(Math.max(1, Math.floor(hours * 60)), 'minute')}` : `Ends in ${plural(Math.floor(hours), 'hour')}`;
}

function Progress({ tests }) {
  // The best attempt counts for each test.
  const best = tests.map((test) => test.results.reduce((top, item) => (!top || Number(item.percentage) > Number(top.percentage) ? item : top), null)).filter(Boolean);
  if (!best.length) return null;
  const average = best.reduce((sum, item) => sum + Number(item.percentage), 0) / best.length;
  return <section className="card progress-card"><Ring value={Math.round(average)} label="Average" />
    <dl><div><dt>Tests taken</dt><dd>{best.length}</dd></div><div><dt>Passed</dt><dd>{best.filter((item) => item.passed).length}</dd></div><div><dt>Open now</dt><dd>{tests.filter((test) => test.group === 'open').length}</dd></div></dl>
    <Link className="button secondary" to="/student/results">All my results</Link></section>;
}

function TestCard({ test, featured }) {
  const soon = endsSoon(test);
  const last = test.results.at(-1);
  return <article className={`card test-card ${featured ? 'featured' : ''}`}>
    <div className="test-card-top"><span className="subject">{test.subject_name}</span>{test.group !== 'completed' ? <Pill value={test.group} /> : last ? <PassPill passed={last.passed} /> : <Pill value="Not taken" />}</div>
    <h3>{test.name}</h3>
    {soon && <span className="ends-soon"><Hourglass size={14} /> {soon}</span>}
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
  if (!tests) return <PageSkeleton />;
  return <div className="page-stack">
    <PageHeader title={`Hello, ${user.name}`} description={`${user.class_name} · Roll no. ${user.roll_number}`} />
    <Progress tests={tests} />
    {GROUPS.map(([key, title, empty]) => {
      const group = tests.filter((test) => test.group === key);
      // A started test comes first, then the one that ends first.
      if (key === 'open') group.sort((a, b) => Boolean(b.active_attempt_id) - Boolean(a.active_attempt_id) || new Date(a.end_at) - new Date(b.end_at));
      return <section key={key} className="test-group"><h2>{title} <span className="count">{group.length}</span></h2>
        {group.length ? <div className="test-grid">{group.map((test, index) => <TestCard key={test.id} test={test} featured={key === 'open' && index === 0} />)}</div> : <div className="card"><Empty title={empty} /></div>}</section>;
    })}
  </div>;
}
