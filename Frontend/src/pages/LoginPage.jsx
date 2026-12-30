import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Check, Eye, EyeOff } from 'lucide-react';
import { getErrorMessage } from '../api/client.js';
import Brand from '../components/Brand.jsx';
import Spinner from '../components/Spinner.jsx';
import { Alert } from '../components/ui.jsx';
import { homePath, isStudent, useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner fullPage label="Checking your login…" />;
  if (user) {
    // Go back to the page that asked for a login, if this person may open it.
    const from = location.state?.from;
    return <Navigate to={from && from.startsWith('/student') === isStudent(user) ? from : homePath(user)} replace />;
  }
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    try { await login(form.username, form.password); } catch (failure) { setError(getErrorMessage(failure)); setBusy(false); }
  };
  return <div className="login-page">
    <aside><Link to="/"><Brand /></Link><div><span className="eyebrow">Welcome</span><h2>Your tests and results in one place</h2>
      <ul>{['Answers are saved as you go', 'If you lose connection, log in and continue', 'Marks are shown after you submit'].map((item) => <li key={item}><Check size={16} strokeWidth={3} />{item}</li>)}</ul></div></aside>
    <main><form className="form" onSubmit={submit}>
      <h1>Log in</h1><p className="muted">Students, teachers and admins use the same page.</p>
      <Alert>{error}</Alert>
      <div className="field"><label htmlFor="username">Username</label><input id="username" autoComplete="username" autoCapitalize="none" autoFocus required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
      <div className="field"><label htmlFor="password">Password</label><div className="password-field"><input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /><button type="button" className="icon-button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
      <button className="button primary large" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      <p className="muted small">Forgot your password? Ask your school to set a new one.</p>
    </form></main>
  </div>;
}
