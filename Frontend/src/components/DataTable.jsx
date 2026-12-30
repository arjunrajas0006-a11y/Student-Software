import { Edit3, Trash2 } from 'lucide-react';
import { mediaUrl } from '../api/client.js';
import { formatDate, formatNumber } from '../utils/format.js';
import Avatar from './Avatar.jsx';
import { Pill } from './ui.jsx';

function Cell({ row, name, kind }) {
  const value = row[name];
  if (kind === 'person') return <span className="person-cell"><Avatar name={row.name} photo={row.photo} /><strong>{value}</strong></span>;
  if (kind === 'question') return <span className="question-cell">{row.image && <img src={mediaUrl(row.image)} alt="" loading="lazy" />}<span>{value}</span></span>;
  if (kind === 'active') return <Pill value={value ? 'Active' : 'Off'} />;
  if (name.endsWith('_at')) return <span className="muted">{formatDate(value)}</span>;
  if (typeof value === 'number') return formatNumber(value);
  return value || <span className="muted">—</span>;
}

export default function DataTable({ rows, columns, onEdit, onDelete }) {
  return <div className="table-scroll"><table className="data-table stack-table">
    <thead><tr>{columns.map(([name, label]) => <th key={name}>{label}</th>)}<th className="align-right">Actions</th></tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}>
      {columns.map(([name, label, kind]) => <td key={name} data-label={label}><Cell row={row} name={name} kind={kind} /></td>)}
      <td><div className="row-actions"><button className="icon-button" onClick={() => onEdit(row)} aria-label="Edit" title="Edit"><Edit3 size={16} /></button><button className="icon-button danger" onClick={() => onDelete(row)} aria-label="Delete" title="Delete"><Trash2 size={16} /></button></div></td>
    </tr>)}</tbody>
  </table></div>;
}
