import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';

export function PageHeader({ eyebrow, title, description, icon: Icon, children }) {
  return <div className="page-header">{Icon && <span className="icon-tile"><Icon size={22} /></span>}<div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="page-actions">{children}</div>}</div>;
}

export function Alert({ children }) {
  return children ? <div className="alert" role="alert"><AlertCircle size={18} /><span>{children}</span></div> : null;
}

export function Empty({ title, children }) {
  return <div className="state-box empty"><span className="icon-tile"><Inbox size={22} /></span><strong>{title}</strong>{children && <p>{children}</p>}</div>;
}

export function StatCard({ icon: Icon, label, value, note, to }) {
  const content = <><span className="icon-tile"><Icon size={20} /></span><div><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>{to && <ArrowRight className="stat-arrow" size={17} />}</>;
  return to ? <Link className="card stat-card" to={to}>{content}</Link> : <div className="card stat-card">{content}</div>;
}

const TONES = { published: 'green', open: 'green', pass: 'green', active: 'green', draft: 'orange', upcoming: 'blue', fail: 'red' };
export function Pill({ value }) {
  return <span className={`pill pill-${TONES[String(value).toLowerCase()] || 'grey'}`}>{String(value).replace(/^\w/, (c) => c.toUpperCase())}</span>;
}

export function Pagination({ meta, onPage, loading }) {
  if (!meta || meta.pages <= 1) return meta?.total ? <div className="table-footer">{meta.total} in total</div> : null;
  return <div className="table-footer"><span>{meta.total} in total</span><div className="pagination">
    <button className="icon-button" disabled={meta.page <= 1 || loading} onClick={() => onPage(meta.page - 1)} aria-label="Previous page"><ChevronLeft size={17} /></button>
    <span>Page {meta.page} of {meta.pages}</span>
    <button className="icon-button" disabled={meta.page >= meta.pages || loading} onClick={() => onPage(meta.page + 1)} aria-label="Next page"><ChevronRight size={17} /></button>
  </div></div>;
}
