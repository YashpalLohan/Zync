import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import TopNav from '../components/layout/TopNav';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import { formatDistanceToNow } from 'date-fns';

import { Lock, Globe, Package, Plus } from 'lucide-react';

function parseDate(dateStr) {
  if (!dateStr) return new Date();
  try {
    if (!isNaN(dateStr) && typeof dateStr !== 'string') return new Date(dateStr);
    let iso = dateStr.toString().trim();
    if (iso.includes('Z') || iso.includes('+') || (iso.includes('-') && iso.split('-').length > 3)) {
      return new Date(iso);
    }
    iso = iso.replace(' ', 'T');
    if (!iso.includes('Z')) iso += 'Z';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? new Date() : d;
  } catch { return new Date(); }
}

function RepoCard({ repo }) {
  const user = useAuthStore((s) => s.user);
  return (
    <Link
      to={`/u/${user?.name}/${repo.name}`}
      state={{ repoId: repo.id }}
      className="pr-card"
      style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--color-accent)' }}>{repo.name}</span>
        <span className={`badge ${repo.is_private ? 'badge-private' : 'badge-public'}`}>
          {repo.is_private ? 'private' : 'public'}
        </span>
      </div>
      {repo.description && (
        <p className="truncate" style={{ fontSize: 13, color: 'var(--color-ink-3)', maxWidth: 600 }}>{repo.description}</p>
      )}
      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--color-ink-4)', fontFamily: 'DM Mono' }}>
        <span>{repo.branch_count ?? 0} branch{repo.branch_count !== 1 ? 'es' : ''}</span>
        <span>{repo.commit_count ?? 0} commit{repo.commit_count !== 1 ? 's' : ''}</span>
        <span>Updated {formatDistanceToNow(parseDate(repo.latest_commit_at || repo.created_at), { addSuffix: true })}</span>
      </div>
    </Link>
  );
}

function NewRepoModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', is_private: false });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/repos', form);
      onCreated(data.data.repo);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create repository.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">New repository</h2>

        {error && <div className="error-msg mb-4">{typeof error === 'string' ? error : 'Invalid input.'}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Repository name *</label>
            <input
              id="new-repo-name"
              type="text"
              className="form-input"
              placeholder="my-awesome-project"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
              pattern="[a-zA-Z0-9_-]+"
              title="Only letters, numbers, hyphens, underscores"
              autoFocus
            />
            <span style={{ fontSize: 11, color: 'var(--color-ink-4)' }}>Letters, numbers, hyphens, and underscores only.</span>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              placeholder="A short description of your project (optional)"
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={2}
            />
          </div>

          <div>
            <div className="form-label" style={{ marginBottom: 8 }}>Visibility</div>
            <div style={{ display: 'flex', gap: 12 }}>
              {[false, true].map((priv) => (
                <label key={String(priv)} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: 'var(--color-ink-2)' }}>
                  <input
                    type="radio"
                    name="visibility"
                    checked={form.is_private === priv}
                    onChange={() => setForm(f => ({ ...f, is_private: priv }))}
                    style={{ accentColor: 'var(--color-accent)' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {priv ? <Lock size={14} /> : <Globe size={14} />}
                    {priv ? 'Private' : 'Public'}
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button id="create-repo-submit" type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating…' : 'Create repository'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchRepos = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/repos');
      setRepos(data.data.repos);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRepos(); }, [fetchRepos]);

  function handleRepoCreated(repo) {
    setRepos(prev => [repo, ...prev]);
  }

  return (
    <div className="app-shell">
      <Sidebar repoCount={repos.length} />

      <div className="main-content">
        <TopNav
          breadcrumbs={[{ label: 'Dashboard' }]}
          actions={
            <button id="new-repo-btn" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
              <Plus size={16} />
              New repository
            </button>
          }
        />

        <main className="page-content">
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>Your repositories</h1>
            <p style={{ color: 'var(--color-ink-3)', fontSize: 14 }}>
              {repos.length > 0 ? `${repos.length} repositor${repos.length === 1 ? 'y' : 'ies'}` : 'No repositories yet'}
            </p>
          </div>

          {/* Repo list */}
          {loading ? (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {[1,2,3].map(i => (
                <div key={i} style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="skeleton skeleton-title" style={{ width: '35%' }} />
                  <div className="skeleton skeleton-text" style={{ width: '60%' }} />
                  <div className="skeleton skeleton-text" style={{ width: '25%' }} />
                </div>
              ))}
            </div>
          ) : repos.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-icon">
                  <Package size={24} />
                </div>
                <div className="empty-title">No repositories yet</div>
                <div className="empty-desc">Create your first repository to start version controlling your code.</div>
                <button className="btn btn-primary mt-4" onClick={() => setShowModal(true)}>
                  <Plus size={16} />
                  Create a repository
                </button>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {repos.map(repo => <RepoCard key={repo.id} repo={repo} />)}
            </div>
          )}
        </main>
      </div>

      {showModal && <NewRepoModal onClose={() => setShowModal(false)} onCreated={handleRepoCreated} />}
    </div>
  );
}
