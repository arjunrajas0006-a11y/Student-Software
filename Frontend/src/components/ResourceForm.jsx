import { useId, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { getErrorMessage, mediaUrl, uploadImage } from '../api/client.js';
import LinkedSelect, { changeLinked } from './LinkedSelect.jsx';
import { Alert } from './ui.jsx';

function initialValues(fields, record, defaults) {
  const values = {};
  fields.forEach((field) => { values[field.name] ??= record?.[field.name] ?? defaults?.[field.name] ?? field.defaultValue ?? (field.type === 'checkbox' ? false : ''); });
  return values;
}

function ImageField({ id, field, value, onChange, onBusy, onError }) {
  const [uploading, setUploading] = useState(false);
  const choose = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true); onBusy(true); onError('');
    try { onChange(await uploadImage(file, field.folder)); } catch (error) { onError(getErrorMessage(error)); } finally { setUploading(false); onBusy(false); }
  };
  return <div className="image-field">
    {value && <img src={mediaUrl(value)} alt="Chosen" />}
    <label className="button secondary" htmlFor={id}><ImagePlus size={16} /> {uploading ? 'Uploading…' : value ? 'Change image' : 'Choose image'}</label>
    <input id={id} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={choose} disabled={uploading} />
    {value && <button type="button" className="icon-button" onClick={() => onChange('')} aria-label="Remove image"><X size={16} /></button>}
  </div>;
}

export default function ResourceForm({ resource, record, defaults, options, onSubmit, onCancel }) {
  const prefix = useId();
  const [values, setValues] = useState(() => initialValues(resource.fields, record, defaults));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const visible = resource.fields.filter((field) => !field.showIf || field.showIf(values));

  const change = (field, value) => setValues((current) => {
    const next = changeLinked(current, field.name, value);
    field.resets?.forEach((name) => { next[name] = ''; });
    return next;
  });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError('');
    const shown = new Set(visible.map((field) => field.name));
    try { await onSubmit(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, shown.has(name) ? value : null]))); }
    catch (failure) { setError(getErrorMessage(failure)); setBusy(false); }
  };

  const control = (field, id) => {
    const required = field.required || (field.requiredOnCreate && !record);
    const common = { id, required, 'aria-describedby': field.help ? `${id}-help` : undefined };
    if (field.type === 'linked') return <LinkedSelect field={field} options={options} values={values} onChange={(_, value) => change(field, value)} blank={field.parent && !values[field.parent] ? `Choose the ${field.parent.replace('_id', '')} first` : 'Choose…'} {...common} />;
    if (field.type === 'image') return <ImageField id={id} field={field} value={values[field.name]} onChange={(value) => change(field, value)} onBusy={setBusy} onError={setError} />;
    const props = { ...common, value: values[field.name] ?? '', onChange: (event) => change(field, event.target.value) };
    if (field.type === 'select') return <select {...props}><option value="">Choose…</option>{field.options.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>;
    if (field.type === 'textarea') return <textarea rows={3} {...props} />;
    return <input type={field.type} placeholder={field.placeholder} minLength={field.minLength} min={field.min} max={field.max} step={field.step} autoComplete={field.autoComplete} {...props} />;
  };

  return <form className="form" onSubmit={submit}>
    <Alert>{error}</Alert>
    <div className="form-grid">{visible.map((field, index) => {
      const id = `${prefix}${index}`;
      const help = (record && field.editHelp) || field.help;
      if (field.type === 'checkbox') return <label key={index} className="checkbox-field"><input type="checkbox" checked={Boolean(values[field.name])} onChange={(event) => change(field, event.target.checked)} /> {field.label}</label>;
      return <div key={index} className={`field ${field.wide ? 'field-wide' : ''}`}>
        <label htmlFor={id}>{field.label}{!field.required && !(field.requiredOnCreate && !record) && <small> (optional)</small>}</label>
        {control(field, id)}{help && <small id={`${id}-help`}>{help}</small>}
      </div>;
    })}</div>
    <div className="form-actions"><button type="button" className="button secondary" onClick={onCancel}>Cancel</button><button className="button primary" disabled={busy}>{busy ? 'Please wait…' : 'Save'}</button></div>
  </form>;
}
