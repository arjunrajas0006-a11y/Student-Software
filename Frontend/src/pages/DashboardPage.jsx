import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, ClipboardList, FileSpreadsheet, GraduationCap, HelpCircle, PencilLine, Plus, Radio, Trophy, UserCog,
} from 'lucide-react';
import { ActivityChart, Meter, PassSplit } from '../components/Charts.jsx';
import PageSkeleton from '../components/Skeleton.jsx';
import { PassPill } from '../components/ResultView.jsx';
import { Alert, Empty, Pill, StatCard } from '../components/ui.jsx';
import { roleOf } from '../config/navigation.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatNumber, plural } from '../utils/format.js';
import { useFetch } from '../utils/useFetch.js';

const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
const greeting = () => { const hour = new Date().getHours(); return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'; };
const classes = (count) => `${count} ${count === 1 ? 'class' : 'classes'}`;

const ACTIONS = {
  admin: [
    ['/manage/students', GraduationCap, 'Students', 'Add students and set passwords'],
    ['/manage/teachers', UserCog, 'Teachers', 'Create and manage teacher logins'],
    ['/manage/chapters', BookOpen, 'Chapters', 'Organise what each class studies'],
    ['/results', Trophy, 'Results', 'Compare marks by class and test'],
  ],
  teacher: [
    ['/manage/questions', HelpCircle, 'Question bank', 'Add or edit one question'],
    ['/questions/upload', FileSpreadsheet, 'Upload from Excel', 'Add many questions at once'],
    ['/tests', ClipboardList, 'Tests', 'Edit, publish or close a test'],
    ['/results', Trophy, 'Results', 'See how your students did'],
  ],
};

function Hero({ user, role, data }) {
  const { open_tests: open, counts } = data;
  const status = [open.length ? `${plural(open.length, 'test')} open now` : 'No test is open now', counts.writing_now && `${plural(counts.writing_now, 'student')} answering`, counts.drafts && `${plural(counts.drafts, 'draft')} to publish`].filter(Boolean).join(' · ');
  return <section className="hero-banner"><div><span className="hero-date">{today.format(new Date())}</span><h1>{greeting()}, {user.name}</h1><p>{open.length > 0 && <i className="live-dot" />}{status}</p></div>
    <div className="page-actions">{role === 'admin'
      ? <><Link className="button on-dark" to="/manage/students"><GraduationCap size={17} /> Manage students</Link><Link className="button primary" to="/tests/new"><Plus size={17} /> Create test</Link></>
      : <><Link className="button on-dark" to="/questions/upload"><FileSpreadsheet size={17} /> Upload questions</Link><Link className="button primary" to="/tests/new"><Plus size={17} /> Create test</Link></>}</div></section>;
}

function Card({ title, link, linkText, children }) {
  return <section className="card table-card"><div className="card-head"><h2>{title}</h2>{link && <Link to={link}>{linkText}</Link>}</div>{children}</section>;
}

function Tests({ data }) {
  const rows = [
    ...data.open_tests.map((test) => [test, 'open', `Ends ${formatDate(test.end_at)}`]),
    ...data.upcoming_tests.map((test) => [test, 'upcoming', `Starts ${formatDate(test.start_at)}`]),
    ...(data.draft_tests || []).map((test) => [test, 'draft', 'Not published yet']),
  ];
  return <Card title="Current tests" link="/tests" linkText="All tests">{rows.length ? <ul className="test-rows">{rows.map(([test, state, when]) => <li key={test.id}><Link to={`/tests/${test.id}`}>
    <span><strong>{test.name}</strong><small>{test.class_name} · {test.subject_name} · {plural(test.questions_count, 'question')} · {test.duration_minutes} min</small></span><small className="when">{when}</small><Pill value={state} /></Link></li>)}</ul>
    : <Empty title="No current tests"><Link to="/tests/new">Create a test</Link></Empty>}</Card>;
}

function ClassOverview({ rows }) {
  return <Card title="Classes" link="/manage/classes" linkText="Manage classes">{rows.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Class</th><th className="align-right">Students</th><th className="align-right">Questions</th><th className="align-right">Tests</th><th className="align-right">Submitted</th><th>Average result</th></tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.name}</strong></td>{['students', 'questions', 'tests', 'submitted'].map((key) => <td key={key} className="number">{formatNumber(row[key])}</td>)}
      <td>{row.average === null ? <span className="muted">No results yet</span> : <Meter value={row.average} />}</td></tr>)}</tbody></table></div>
    : <Empty title="No classes yet"><Link to="/manage/classes">Add the first class</Link></Empty>}</Card>;
}

function Actions({ role }) {
  return <Card title="Quick links"><ul className="action-list">{ACTIONS[role].map(([path, Icon, title, text]) => <li key={path}><Link to={path}><span className="icon-tile"><Icon size={19} /></span><span><strong>{title}</strong><small>{text}</small></span><ArrowRight size={16} /></Link></li>)}</ul></Card>;
}

function Results({ rows }) {
  return <Card title="Latest results" link="/results" linkText="All results">{rows.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Student</th><th>Test</th><th>Marks</th><th>Result</th><th>Submitted</th></tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}><td><Link to={`/results/${row.id}`}><strong>{row.student_name}</strong></Link><small className="block muted">{row.class_name}</small></td><td>{row.test_name}</td><td>{formatNumber(row.score)} / {formatNumber(row.total_marks)}</td><td><PassPill passed={row.passed} /></td><td className="muted">{formatDate(row.submitted_at)}</td></tr>)}</tbody></table></div>
    : <Empty title="No results yet">Results appear here when students submit a test.</Empty>}</Card>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, error } = useFetch('/dashboard');
  if (error) return <Alert>{error}</Alert>;
  if (!data) return <PageSkeleton />;
  const { counts } = data;
  const role = roleOf(user);
  const students = <StatCard icon={GraduationCap} label="Students" value={formatNumber(counts.students)} note={`in ${classes(counts.classes)}`} to="/manage/students" />;
  const questions = <StatCard icon={HelpCircle} label="Questions" value={formatNumber(counts.questions)} note="in the question bank" to="/manage/questions" />;
  const submitted = <StatCard icon={Trophy} label="Results" value={formatNumber(counts.submitted)} note="tests submitted" to="/results" />;
  // Missing while the server is still on an older version.
  const charts = data.activity && counts.submitted > 0 && <div className="main-side"><ActivityChart days={data.activity} /><PassSplit passed={counts.passed} failed={counts.submitted - counts.passed} /></div>;
  return <div className="page-stack">
    <Hero user={user} role={role} data={data} />
    {counts.classes === 0 && <section className="card start-card"><h2>Start here</h2><p>Add a <Link to="/manage/classes">class</Link>, then its <Link to="/manage/subjects">subjects</Link>, <Link to="/manage/chapters">chapters</Link> and <Link to="/manage/students">students</Link>. After that you can upload questions.</p></section>}
    {role === 'admin' ? <>
      <div className="stat-grid">{students}<StatCard icon={UserCog} label="Teachers" value={formatNumber(counts.teachers)} note="with a login" to="/manage/teachers" />{questions}{submitted}</div>
      {charts}
      <div className="main-side">{data.classes && <ClassOverview rows={data.classes} />}<Actions role={role} /></div>
      <div className="two-columns"><Tests data={data} /><Results rows={data.recent_results} /></div>
    </> : <>
      <div className="stat-grid"><StatCard icon={Radio} label="Open tests" value={formatNumber(data.open_tests.length)} note={`${counts.writing_now} answering now`} to="/tests" /><StatCard icon={PencilLine} label="Drafts" value={formatNumber(counts.drafts)} note="waiting to be published" to="/tests" />{questions}{submitted}</div>
      {charts}
      <div className="main-side"><Tests data={data} /><Actions role={role} /></div>
      <Results rows={data.recent_results} />
    </>}
  </div>;
}
