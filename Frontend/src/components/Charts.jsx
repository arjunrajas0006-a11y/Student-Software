import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { formatNumber, plural } from '../utils/format.js';

const shortDay = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fullDay = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/** Smallest round number at or above the highest value, so the middle line is a whole number. */
const ceiling = (value) => { const step = [2, 4, 10, 20, 50, 100, 200, 500, 1000].find((item) => item >= value); return step || Math.ceil(value / 1000) * 1000; };

/** Tests submitted on each day: one column per day. */
export function ActivityChart({ days }) {
  const [active, setActive] = useState(null);
  const [asTable, setAsTable] = useState(false);
  const top = ceiling(Math.max(...days.map((day) => day.submitted)));
  const total = days.reduce((sum, day) => sum + day.submitted, 0);
  const shown = active === null ? null : days[active];
  return <section className="card chart-card">
    <div className="chart-head"><div><h2>Tests submitted</h2><p>{shown ? <><strong>{shown.submitted}</strong> on {fullDay.format(new Date(shown.date))}</> : <><strong>{formatNumber(total)}</strong> in the last {days.length} days</>}</p></div>
      <button className="link-button" onClick={() => setAsTable(!asTable)}>{asTable ? 'Show chart' : 'Show table'}</button></div>
    {asTable ? <div className="chart-table"><table className="data-table"><thead><tr><th>Day</th><th className="align-right">Submitted</th></tr></thead><tbody>{[...days].reverse().map((day) => <tr key={day.date}><td>{fullDay.format(new Date(day.date))}</td><td className="number">{day.submitted}</td></tr>)}</tbody></table></div>
      : <div className="columns" role="img" aria-label={`${plural(total, 'test')} submitted in the last ${days.length} days`} onMouseLeave={() => setActive(null)}>
        <span className="axis" style={{ bottom: '100%' }}>{top}</span><span className="axis" style={{ bottom: '50%' }}>{top / 2}</span><span className="axis base" style={{ bottom: 0 }}>0</span>
        {days.map((day, index) => <div key={day.date} className={`column ${active === index ? 'on' : ''}`} onMouseEnter={() => setActive(index)} onClick={() => setActive(index)}>
          <i style={{ height: `${(day.submitted / top) * 100}%` }} />{(days.length - 1 - index) % 4 === 0 && <small>{shortDay.format(new Date(day.date))}</small>}</div>)}
      </div>}
  </section>;
}

/** Passed and failed as parts of one bar, each with its own label. */
export function PassSplit({ passed, failed }) {
  const total = passed + failed;
  const share = total ? Math.round((passed / total) * 100) : 0;
  return <section className="card chart-card pass-split"><div className="chart-head"><div><h2>Pass rate</h2><p>All submitted tests</p></div></div>
    <strong className="big-number">{total ? `${share}%` : '—'}</strong>
    <div className="split-bar" aria-hidden="true">{passed > 0 && <i className="passed" style={{ flexGrow: passed }} />}{failed > 0 && <i className="failed" style={{ flexGrow: failed }} />}</div>
    <ul><li><span className="split-key passed"><Check size={13} strokeWidth={3} /></span>Passed <b>{formatNumber(passed)}</b></li><li><span className="split-key failed"><X size={13} strokeWidth={3} /></span>Failed <b>{formatNumber(failed)}</b></li></ul>
  </section>;
}

export function Ring({ value, label }) {
  const length = 2 * Math.PI * 52;
  return <div className="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" />{value > 0 && <circle className="ring-value" cx="60" cy="60" r="52" strokeDasharray={`${(Math.min(value, 100) / 100) * length} ${length}`} />}</svg>
    <div><strong>{formatNumber(value)}%</strong><small>{label}</small></div></div>;
}

export function Meter({ value }) {
  return <span className="meter-cell"><span className="meter" aria-hidden="true"><i style={{ width: `${value}%` }} /></span>{formatNumber(value)}%</span>;
}
