import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { setMenuOpen(false); window.scrollTo(0, 0); }, [pathname]);
  const onLogout = async () => { await logout(); navigate('/login', { replace: true }); };
  return <div className="app-shell">
    <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={onLogout} />
    <div className="main-shell"><Topbar onMenu={() => setMenuOpen(true)} onLogout={onLogout} /><main className="page-content"><Outlet /></main></div>
  </div>;
}
