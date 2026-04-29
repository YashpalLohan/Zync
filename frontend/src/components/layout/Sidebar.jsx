import { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useParams } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../api/client';

const icons = {
  repos:    <svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Z"/><path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8Z"/></svg>,
  dot:      <svg viewBox="0 0 16 16" fill="currentColor" width="8" height="8"><circle cx="8" cy="8" r="4"/></svg>,
};

export default function Sidebar({ repoCount }) {
  const navigate = useNavigate();
  const { username } = useParams();
  const { user, logout } = useAuthStore();
  const [topRepos, setTopRepos] = useState([]);

  useEffect(() => {
    async function loadTopRepos() {
      try {
        const { data } = await api.get('/repos');
        setTopRepos(data.data.repos.slice(0, 5));
      } catch { /* ignore */ }
    }
    loadTopRepos();
  }, []);

  async function handleLogout() {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    logout();
    navigate('/login');
  }

  const initial = user?.name?.[0]?.toUpperCase() ?? '?';

  return (
    <nav className="sidebar">
      {/* Logo */}
      <Link to="/dashboard" className="sidebar-logo">
        <img src="/logo.png" alt="Zync" style={{ width: 26, height: 26, objectFit: 'contain', mixBlendMode: 'multiply' }} />
        <span className="sidebar-logo-text">Zync</span>
      </Link>
      
      {/* Navigation */}
      <div className="sidebar-section" style={{ flex: 1, overflowY: 'auto' }}>
        <div className="sidebar-label">Navigation</div>

        <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          {icons.repos}
          Repositories
          {repoCount !== undefined && (
            <span style={{ marginLeft: 'auto', fontSize: 11, fontFamily: 'DM Mono', color: 'var(--color-ink-4)' }}>{repoCount}</span>
          )}
        </NavLink>

        {topRepos.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div className="sidebar-label">Recent repositories</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {topRepos.map(repo => (
                <NavLink 
                  key={repo.id} 
                  to={`/u/${user?.name}/${repo.name}`}
                  className={({ isActive }) => `nav-item sidebar-sub-item ${isActive ? 'active' : ''}`}
                  style={{ paddingLeft: 34, fontSize: 12.5 }}
                >
                  <span style={{ color: repo.is_private ? 'var(--color-warning)' : 'var(--color-accent-2)', marginRight: 8, display: 'flex' }}>
                    {icons.dot}
                  </span>
                  <span className="truncate">{repo.name}</span>
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* User section */}
      <div style={{ borderTop: '1px solid var(--color-border)', padding: '12px 8px' }}>
        <div className="nav-item" style={{ cursor: 'default', gap: 10 }}>
          <div className="avatar avatar-sm" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)', flexShrink: 0 }}>
            {initial}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="truncate" style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-ink)' }}>{user?.name}</div>
            <div className="truncate" style={{ fontSize: 11, color: 'var(--color-ink-3)' }}>{user?.email}</div>
          </div>
        </div>
        <button className="nav-item w-full" onClick={handleLogout} style={{ background: 'none', border: 'none', marginTop: 2, color: 'var(--color-danger)' }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M2 2.75C2 1.784 2.784 1 3.75 1h5.5a.75.75 0 0 1 0 1.5h-5.5a.25.25 0 0 0-.25.25v10.5c0 .138.112.25.25.25h5.5a.75.75 0 0 1 0 1.5h-5.5A1.75 1.75 0 0 1 2 13.25Zm10.44 4.5-1.97-1.97a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .75.215l3.25 3.25a.75.75 0 0 1 0 1.06l-3.25 3.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734l1.97-1.97H6.75a.75.75 0 0 1 0-1.5Z"/></svg>
          Sign out
        </button>
      </div>
    </nav>
  );
}
