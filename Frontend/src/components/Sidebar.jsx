import { Link, NavLink } from 'react-router-dom';
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { navigation, ROLE_LABEL, roleOf } from '../config/navigation.js';
import { homePath, useAuth } from '../context/AuthContext.jsx';
import Brand from './Brand.jsx';

export default function Sidebar({ open, folded, onFold, onClose, onLogout }) {
  const { user } = useAuth();
  const role = roleOf(user);
  const FoldIcon = folded ? PanelLeftOpen : PanelLeftClose;
  const hint = (label) => (folded ? label : undefined);
  return <>
    {open && <button className="sidebar-scrim" onClick={onClose} aria-label="Close menu" />}
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-head"><Link to={homePath(user)}><Brand note={`${ROLE_LABEL[role]} portal`} /></Link><button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu"><X size={19} /></button></div>
      <nav aria-label="Main">
        {navigation[role].map((group, index) => <div className="nav-group" key={group.caption || index}>
          {group.caption && <span className="nav-caption">{group.caption}</span>}
          {group.items.map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end} className="nav-link" title={hint(label)}><Icon size={18} /><span>{label}</span></NavLink>)}
        </div>)}
      </nav>
      <div className="sidebar-foot">
        <button className="nav-link sidebar-fold" onClick={onFold} title={hint('Show menu names')}><FoldIcon size={18} /><span>Fold menu</span></button>
        <button className="nav-link sidebar-logout" onClick={onLogout} title={hint('Log out')}><LogOut size={18} /><span>Log out</span></button>
      </div>
    </aside>
  </>;
}
