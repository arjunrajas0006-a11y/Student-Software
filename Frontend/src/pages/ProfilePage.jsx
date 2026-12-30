import { useCallback, useState } from 'react';
import { api, getErrorMessage, unwrap } from '../api/client.js';
import Avatar from '../components/Avatar.jsx';
import Toast from '../components/Toast.jsx';
import { Alert, PageHeader } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const BLANK = { current_password: '', new_password: '', repeat: '' };

export default function ProfilePage() {
  const { user, saveSession } = useAuth();
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);
  const details = [['Username', user.username], ['Class', user.class_name], ['Roll number', user.roll_number], ['Mobile', user.mobile], ['Email', user.email]].filter(([, value]) => value);
  const submit = async (event) => {
    event.preventDefault();
    if (form.new_password !== form.repeat) { setError('The two new passwords are not the same.'); return; }
    setBusy(true); setError('');
    try { saveSession(unwrap(await api.post('/auth/change-password', form))); setForm(BLANK); setToast({ message: 'Password changed.' }); }
    catch (failure) { setError(getErrorMessage(failure)); } finally { setBusy(false); }
  };
  const field = (name, label, autoComplete) => <div className="field"><label htmlFor={name}>{label}</label><input id={name} type="password" required minLength={name === 'current_password' ? 1 : 8} autoComplete={autoComplete} value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} /></div>;
  return <div className="page-stack">
    <PageHeader eyebrow="Account" title="My profile" />
    <div className="two-columns">
      <section className="card profile-card"><Avatar name={user.name} photo={user.photo} /><h2>{user.name}</h2><dl>{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
      <form className="card form" onSubmit={submit}><h2>Change password</h2><Alert>{error}</Alert>{field('current_password', 'Current password', 'current-password')}{field('new_password', 'New password (8 or more characters)', 'new-password')}{field('repeat', 'New password again', 'new-password')}<div className="form-actions"><button className="button primary" disabled={busy}>Change password</button></div></form>
    </div>
    <Toast toast={toast} onClose={closeToast} />
  </div>;
}
