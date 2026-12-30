import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, GraduationCap, Lock, School, ShieldCheck, UserRound } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { getErrorMessage } from '../api/client.js';
import Brand from '../components/Brand.jsx';
import Spinner from '../components/Spinner.jsx';
import { Alert } from '../components/ui.jsx';
import { homePath, isStudent, useAuth } from '../context/AuthContext.jsx';

const LAST = 'student-software-login';
// The tabs only change the words. The account decides which portal opens.
const PORTALS = {
  student: {
    tab: 'Student', icon: GraduationCap, text: 'Sign in to take your tests and see your marks.',
    aside: 'Your tests and results in one place', points: ['Answers are saved as you go', 'If you lose connection, log in and continue', 'Marks are shown after you submit'],
    forgot: 'Ask your teacher or school office to set a new password for you.', fresh: 'New student?', help: 'Your school will give you a username and password.',
  },
  admin: {
    tab: 'Admin', icon: ShieldCheck, text: 'Sign in to manage your school.',
    aside: 'Your whole school in one place', points: ['Add classes, subjects and chapters', 'Create teacher and student logins', 'Compare results across classes'],
    forgot: 'Ask another admin to help, or the person who set up this software.', fresh: 'New admin?', help: 'The person who set up this software will give you a login.',
  },
  staff: {
    tab: 'Staff', icon: School, text: 'For teachers. Sign in to manage tests and results.',
    aside: 'Create tests and see results at once', points: ['Upload questions from Excel', 'Publish a test to a class', 'Marks are ready when students submit'],
    forgot: 'Ask your school admin to set a new password for you.', fresh: 'New teacher?', help: 'Your school admin will create your login.',
  },
};
const lastPortal = () => { try { const last = localStorage.getItem(LAST); return Object.hasOwn(PORTALS, last) ? last : 'student'; } catch { return 'student'; } };

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const location = useLocation();
  const [portal, setPortal] = useState(lastPortal);
  const [form, setForm] = useState({ username: '', password: '' });
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState('');
  const [capsLock, setCapsLock] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner fullPage label="Checking your login…" />;
  if (user) {
    // Go back to the page that asked for a login, if this person may open it.
    const from = location.state?.from;
    return <Navigate to={from && from.startsWith('/student') === isStudent(user) ? from : homePath(user)} replace />;
  }
  const choose = (key) => { setPortal(key); setError(''); setForgot(false); try { localStorage.setItem(LAST, key); } catch { /* Only a convenience. */ } };
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    try { await login(form.username, form.password); } catch (failure) { setError(getErrorMessage(failure)); setBusy(false); }
  };
  const words = PORTALS[portal];
  return <div className="login-page">
    <aside><Link to="/"><Brand /></Link><div><h2>{words.aside}</h2>
      <ul>{words.points.map((item) => <li key={item}><Check size={16} strokeWidth={3} />{item}</li>)}</ul></div></aside>
    <main><form className="form" onSubmit={submit}>
      <Link className="back-link" to="/"><ArrowLeft size={17} /> Back</Link>
      <div className="login-tabs" role="group" aria-label="Who is signing in">{Object.entries(PORTALS).map(([key, { tab, icon: Icon }]) => <button key={key} type="button" aria-pressed={portal === key} onClick={() => choose(key)}><Icon size={18} /> {tab}</button>)}</div>
      <div><h1>{words.tab} Login</h1><p className="muted">{words.text}</p></div>
      <Alert>{error}</Alert>
      <div className="field"><label htmlFor="username">Username</label><div className="icon-field"><UserRound size={19} /><input id="username" autoComplete="username" autoCapitalize="none" autoFocus required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div></div>
      <div className="field"><label htmlFor="password">Password</label><div className="icon-field"><Lock size={19} /><input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" onKeyUp={(e) => setCapsLock(Boolean(e.getModifierState?.('CapsLock')))} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><button type="button" className="icon-button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
        {capsLock && <small>Caps Lock is on.</small>}
        <button type="button" className="forgot-link" aria-expanded={forgot} onClick={() => setForgot(!forgot)}>Forgot password?</button>
        {forgot && <p className="forgot-help" role="status">{words.forgot}</p>}</div>
      <button className="button primary large" disabled={busy}>{busy ? 'Signing in…' : <>Sign In <ArrowRight size={18} /></>}</button>
      <p className="login-new"><strong>{words.fresh}</strong> {words.help}</p>
    </form></main>
  </div>;
}
