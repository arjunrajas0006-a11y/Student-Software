import { useState } from 'react';
import { Search } from 'lucide-react';
import LinkedSelect, { changeLinked } from './LinkedSelect.jsx';

export default function FilterBar({ fields = [], options, values, onChange, placeholder, children }) {
  const [term, setTerm] = useState(values.search || '');
  const change = (name, value) => onChange(changeLinked(values, name, value));
  return <div className="filter-bar">
    <form className="search-form" role="search" onSubmit={(event) => { event.preventDefault(); onChange({ ...values, search: term.trim() }); }}>
      <Search size={17} /><input value={term} onChange={(event) => { setTerm(event.target.value); if (!event.target.value) onChange({ ...values, search: '' }); }} placeholder={placeholder} aria-label={placeholder} /><button type="submit">Search</button>
    </form>
    {fields.map((field) => (field.type === 'linked'
      ? <LinkedSelect key={field.name} field={field} options={options} values={values} onChange={change} blank={`All ${field.list}`} aria-label={field.label} />
      : <select key={field.name} aria-label={field.label} value={values[field.name] || ''} onChange={(event) => change(field.name, event.target.value)}>
        <option value="">Any {field.label.toLowerCase()}</option>{field.options.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>))}
    {children}
  </div>;
}
