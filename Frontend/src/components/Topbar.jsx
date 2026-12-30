import { useState } from 'react';
import { ChevronDown, LogOut, Menu, Moon, Search, Sun, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { findPage, ROLE_LABEL, roleOf } from '../config/navigation.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';

export default function Topbar({ onMenu, onSearch, theme, onTheme, onLogout }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const role = roleOf(user);
  const page = findPage(role, pathname);
  return <header className="topbar">
    <button className="icon-button menu-toggle" onClick={onMenu} aria-label="Open menu"><Menu size={21} /></button>
    <div className="topbar-page">{page?.caption && <span>{page.caption}</span>}<strong>{page?.label || 'My profile'}</strong></div>
    <button className="search-trigger" onClick={onSearch} aria-label="Quick search"><Search size={17} /><span>Quick search</span><kbd>Ctrl K</kbd></button>
    <button className="icon-button" onClick={onTheme} aria-label={theme === 'dark' ? 'Use light mode' : 'Use dark mode'} title={theme === 'dark' ? 'Use light mode' : 'Use dark mode'}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
    <div className="profile-menu" onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}>
      <button className="profile-trigger" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Avatar name={user.name} photo={user.photo} /><span className="profile-copy"><strong>{user.name}</strong><small>{role === 'student' ? user.class_name : ROLE_LABEL[role]}</small></span><ChevronDown size={15} />
      </button>
      {open && <><button className="click-catcher" onClick={() => setOpen(false)} aria-label="Close profile menu" tabIndex={-1} />
        <div className="profile-dropdown">
          <Link to={role === 'student' ? '/student/profile' : '/profile'} onClick={() => setOpen(false)}><UserRound size={16} /> My profile</Link>
          <button onClick={onLogout}><LogOut size={16} /> Log out</button>
        </div></>}
    </div>
  </header>;
}
