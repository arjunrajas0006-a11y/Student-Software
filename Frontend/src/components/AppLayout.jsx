import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { quickNavigation, roleOf } from '../config/navigation.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../utils/useTheme.js';
import CommandMenu from './CommandMenu.jsx';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

const FOLDED = 'student-software-menu-folded';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [folded, setFolded] = useState(() => localStorage.getItem(FOLDED) === '1');
  const [searching, setSearching] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const role = roleOf(user);
  useEffect(() => { setMenuOpen(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      // Not on top of an open form.
      if (!document.body.classList.contains('modal-open')) setSearching(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const onLogout = () => { logout(); navigate('/login', { replace: true }); };
  const fold = () => { localStorage.setItem(FOLDED, folded ? '0' : '1'); setFolded(!folded); };
  return <div className={`app-shell ${folded ? 'menu-folded' : ''}`}>
    <Sidebar open={menuOpen} folded={folded} onFold={fold} onClose={() => setMenuOpen(false)} onLogout={onLogout} />
    <div className="main-shell"><Topbar onMenu={() => setMenuOpen(true)} onSearch={() => setSearching(true)} theme={theme} onTheme={toggleTheme} onLogout={onLogout} /><main className="page-content"><Outlet /></main></div>
    <nav className="bottom-nav" aria-label="Quick">{quickNavigation[role].map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end}><Icon size={20} />{label}</NavLink>)}</nav>
    {searching && <CommandMenu role={role} theme={theme} onTheme={toggleTheme} onLogout={onLogout} onClose={() => setSearching(false)} />}
  </div>;
}
