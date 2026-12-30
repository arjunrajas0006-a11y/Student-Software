import { Link, NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import { navigation, ROLE_LABEL, roleOf } from '../config/navigation.js';
import { homePath, useAuth } from '../context/AuthContext.jsx';
import Brand from './Brand.jsx';

export default function Sidebar({ open, onClose, onLogout }) {
  const { user } = useAuth();
  const role = roleOf(user);
  return <>
    {open && <button className="sidebar-scrim" onClick={onClose} aria-label="Close menu" />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-head"><Link to={homePath(user)}><Brand note={`${ROLE_LABEL[role]} portal`} /></Link><button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu"><X size={19} /></button></div>
      <nav aria-label="Main">
        {navigation[role].map((group, index) => <div className="nav-group" key={group.caption || index}>
          {group.caption && <span className="nav-caption">{group.caption}</span>}
          {group.items.map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end} className="nav-link"><Icon size={18} />{label}</NavLink>)}
        </div>)}
      </nav>
      <button className="nav-link sidebar-logout" onClick={onLogout}><LogOut size={18} />Log out</button>
    </aside>
  </>;
}
