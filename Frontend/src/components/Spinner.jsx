export default function Spinner({ fullPage = false, label = 'Loading…' }) {
  return <div className={fullPage ? 'spinner-screen' : 'state-box'} role="status"><span className="spinner" />{label}</div>;
}
