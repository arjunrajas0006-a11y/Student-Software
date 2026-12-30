/** Class, subject and chapter lists that depend on each other. */
export function linkedItems(field, options, values) {
  const items = options?.[field.list] || [];
  return field.parent ? items.filter((item) => String(item[field.parent]) === String(values[field.parent] || '')) : items;
}

/** Change one value and clear the lists below it. */
export function changeLinked(values, name, value) {
  const next = { ...values, [name]: value };
  if (name === 'class_id' && 'subject_id' in next) next.subject_id = '';
  if ((name === 'class_id' || name === 'subject_id') && 'chapter_id' in next) next.chapter_id = '';
  return next;
}

export default function LinkedSelect({ field, options, values, onChange, blank, ...rest }) {
  const waiting = field.parent && !values[field.parent];
  return <select value={values[field.name] || ''} disabled={Boolean(waiting)} onChange={(event) => onChange(field.name, event.target.value ? Number(event.target.value) : '')} {...rest}>
    <option value="">{blank}</option>
    {linkedItems(field, options, values).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select>;
}
