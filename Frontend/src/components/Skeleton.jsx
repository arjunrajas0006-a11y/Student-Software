/** Grey shapes in the place of content that is still loading. */
export function TableSkeleton({ rows = 6 }) {
  return <div className="skeleton-table" role="status"><span className="visually-hidden">Loading…</span>
    {Array.from({ length: rows }, (_, index) => <div key={index}><i className="skeleton" /><i className="skeleton" /><i className="skeleton" /></div>)}</div>;
}

export default function PageSkeleton() {
  return <div className="page-stack" role="status"><span className="visually-hidden">Loading…</span>
    <i className="skeleton skeleton-hero" /><i className="skeleton skeleton-band" />
    <div className="two-columns"><i className="skeleton skeleton-panel" /><i className="skeleton skeleton-panel" /></div></div>;
}
