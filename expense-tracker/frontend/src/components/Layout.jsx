// components/Layout.jsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { useState } from 'react';

const NAV = [
  { to:'/',          label:'Dashboard',  icon:'▦' },
  { to:'/expenses',  label:'Expenses',   icon:'₀' },
  { to:'/analytics', label:'Analytics',  icon:'◈' },
  { to:'/budgets',   label:'Budgets',    icon:'◉' },
  { to:'/profile',   label:'Profile',    icon:'◎' },
];

function NavItem({ to, label, icon, color }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      style={({ isActive }) => ({
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 12px', borderRadius: 'var(--radius)',
        textDecoration: 'none', transition: 'all var(--transition)',
        fontSize: '14px', fontWeight: 500,
        background:  isActive ? (color ? `rgba(245,166,35,0.15)` : 'var(--accent-glow)') : 'transparent',
        color:       isActive ? (color || 'var(--accent2)') : 'var(--text2)',
        borderLeft:  isActive ? `2px solid ${color || 'var(--accent)'}` : '2px solid transparent',
      })}
    >
      <span style={{ fontFamily: 'monospace', fontSize: '16px' }}>{icon}</span>
      {label}
    </NavLink>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <div className="layout">
      {/* Mobile overlay */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 99 }}
        />
      )}

      <aside className={`sidebar${menuOpen ? ' open' : ''}`}>
        {/* Logo */}
        <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: '1.3rem', color: 'var(--text)' }}>
            <span style={{ color: 'var(--accent)' }}>Spend</span>Smart
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text3)', marginTop: 2 }}>Personal Finance</div>
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {NAV.map(item => <NavItem key={item.to} {...item} />)}
          {user?.role === 'admin' && (
            <NavItem to="/admin" label="Admin" icon="⚙" color="var(--amber)" />
          )}
        </nav>

        {/* User section */}
        <div style={{ padding: '16px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: user?.avatar_color || 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: '14px', color: '#fff',
              flexShrink: 0,
            }}>
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text)' }}>{user?.username}</div>
              <div style={{ fontSize: '11px', color: 'var(--text3)' }}>{user?.role}</div>
            </div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={handleLogout}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        {/* Mobile top bar — visible only on small screens via CSS */}
        <div className="mobile-header">
          <button onClick={() => setMenuOpen(true)} className="btn btn-ghost" style={{ padding: '8px 12px' }}>
            ☰
          </button>
          <span style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: '1.1rem' }}>
            <span style={{ color: 'var(--accent)' }}>Spend</span>Smart
          </span>
          <div style={{ width: 40 }} /> {/* spacer */}
        </div>
        <Outlet />
      </main>
    </div>
  );
}
