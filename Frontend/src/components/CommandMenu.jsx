import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, LogOut, Moon, Plus, Search, Sun, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { navigation } from '../config/navigation.js';

const NEW_ITEMS = [['Create test', '/tests/new'], ['Add question', '/manage/questions', true], ['Add student', '/manage/students', true]];
const ADMIN_ITEMS = [['Add teacher', '/manage/teachers', true], ['Add class', '/manage/classes', true]];

/** Jump to a page or start a task by typing its name. Opens with Ctrl+K. */
export default function CommandMenu({ role, theme, onTheme, onLogout, onClose }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [index, setIndex] = useState(0);
  const list = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    document.body.classList.add('modal-open');
    return () => { document.body.classList.remove('modal-open'); before?.focus?.(); };
  }, []);
  useEffect(() => { list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }, [index]);

  const tasks = role === 'student' ? [] : [...NEW_ITEMS, ...(role === 'admin' ? ADMIN_ITEMS : [])];
  const items = [
    ...tasks.map(([label, path, add]) => ({ label, icon: Plus, group: 'Create', run: () => navigate(path, add ? { state: { add: true } } : undefined) })),
    ...navigation[role].flatMap((group) => group.items).map(({ label, path, icon }) => ({ label, icon, group: 'Go to', run: () => navigate(path) })),
    { label: 'My profile', icon: UserRound, group: 'Go to', run: () => navigate(role === 'student' ? '/student/profile' : '/profile') },
    { label: theme === 'dark' ? 'Use light mode' : 'Use dark mode', icon: theme === 'dark' ? Sun : Moon, group: 'Settings', run: onTheme },
    { label: 'Log out', icon: LogOut, group: 'Settings', run: onLogout },
  ].filter((item) => item.label.toLowerCase().includes(term.trim().toLowerCase()));

  const run = (item) => { if (item) { onClose(); item.run(); } };
  const onKeyDown = (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && items.length) { event.preventDefault(); setIndex((index + step + items.length) % items.length); }
    if (event.key === 'Enter') { event.preventDefault(); run(items[index]); }
    if (event.key === 'Escape') onClose();
    if (event.key === 'Tab') event.preventDefault();
  };
  return <div className="modal-backdrop command-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="command-menu" role="dialog" aria-modal="true" aria-label="Quick search" onKeyDown={onKeyDown}>
      <div className="command-input"><Search size={19} /><input autoFocus role="combobox" aria-expanded="true" aria-controls="command-list" aria-activedescendant={items[index] ? `command-${index}` : undefined} aria-label="Search pages and actions" placeholder="Search pages and actions" value={term} onChange={(event) => { setTerm(event.target.value); setIndex(0); }} /><kbd>Esc</kbd></div>
      <ul id="command-list" role="listbox" ref={list}>{items.map(({ label, icon: Icon, group }, number) => <li key={label} role="presentation">
        {group !== items[number - 1]?.group && <span className="command-group">{group}</span>}
        <div id={`command-${number}`} role="option" aria-selected={number === index} onMouseMove={() => setIndex(number)} onClick={() => run(items[number])}><Icon size={17} />{label}{number === index && <CornerDownLeft size={15} />}</div></li>)}</ul>
      {!items.length && <p className="command-empty">No page or action has that name.</p>}
    </section>
  </div>;
}
