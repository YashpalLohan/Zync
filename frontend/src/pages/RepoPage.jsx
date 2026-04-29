import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import TopNav from '../components/layout/TopNav';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import { formatDistanceToNow } from 'date-fns';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { diffLines } from 'diff';
import { 
  FileText, 
  FolderPlus, 
  FilePlus, 
  UploadCloud, 
  ArrowLeft, 
  History, 
  X, 
  Loader2, 
  ChevronRight,
  GitBranch,
  GitPullRequest,
  Settings,
  Plus
} from 'lucide-react';
import NewPRModal from '../components/modals/NewPRModal';
import NewBranchModal from '../components/modals/NewBranchModal';

// ── Helpers ───────────────────────────────────────

function parseDate(dateStr) {
  if (!dateStr) return new Date();
  try {
    if (!isNaN(dateStr) && typeof dateStr !== 'string') return new Date(dateStr);
    let iso = dateStr.toString().trim();
    
    // If it has a timezone offset already, parse it directly
    if (iso.includes('Z') || iso.includes('+') || (iso.includes('-') && iso.split('-').length > 3)) {
      return new Date(iso);
    }
    
    // Otherwise, normalize and force UTC
    iso = iso.replace(' ', 'T');
    if (!iso.includes('Z')) iso += 'Z';
    
    const d = new Date(iso);
    return isNaN(d.getTime()) ? new Date() : d;
  } catch {
    return new Date();
  }
}

function DiffView({ oldText, newText, language }) {
  const diffs = diffLines(oldText || '', newText || '');
  let oldLine = 1;
  let newLine = 1;

  return (
    <div style={{ background: '#fff', fontSize: 13, fontFamily: 'DM Mono', lineHeight: 1.5 }}>
      {diffs.map((part, i) => {
        const lines = part.value.split('\n');
        if (lines[lines.length - 1] === '') lines.pop(); // Remove trailing empty line from split
        
        return lines.map((line, j) => {
          const bg = part.added ? '#e6ffec' : part.removed ? '#ffebe9' : 'transparent';
          const symbol = part.added ? '+' : part.removed ? '-' : ' ';
          
          return (
            <div key={`${i}-${j}`} style={{ display: 'flex', background: bg }}>
              <div style={{ width: 45, textAlign: 'right', padding: '0 8px', color: 'var(--color-ink-4)', borderRight: '1px solid var(--color-border)', userSelect: 'none' }}>
                {!part.added ? oldLine++ : ''}
              </div>
              <div style={{ width: 45, textAlign: 'right', padding: '0 8px', color: 'var(--color-ink-4)', borderRight: '1px solid var(--color-border)', userSelect: 'none' }}>
                {!part.removed ? newLine++ : ''}
              </div>
              <div style={{ padding: '0 12px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                <span style={{ color: part.added ? '#22863a' : part.removed ? '#cb2431' : 'inherit', marginRight: 8, userSelect: 'none' }}>{symbol}</span>
                {line}
              </div>
            </div>
          );
        });
      })}
    </div>
  );
}

// ── Sub-components ────────────────────────────────

function FileExplorer({ snapshot, previousSnapshot, fileMeta, repoName, style }) {
  const [currentPath, setCurrentPath] = useState([]); // Array of directory names
  const [openFile, setOpenFile] = useState(null);
  const [viewMode, setViewMode] = useState('code'); // 'code' or 'diff'

  // Convert flat snapshot to a navigable tree
  const tree = useMemo(() => {
    if (!snapshot) return {};
    const root = { name: '', type: 'folder', children: {} };
    Object.keys(snapshot).forEach(path => {
      const parts = path.split('/');
      let current = root;
      parts.forEach((part, i) => {
        const isFile = i === parts.length - 1;
        if (!current.children[part]) {
          current.children[part] = isFile 
            ? { name: part, type: 'file', path } 
            : { name: part, type: 'folder', children: {} };
        }
        current = current.children[part];
      });
    });
    return root;
  }, [snapshot]);

  // Navigate to current folder
  const currentFolder = useMemo(() => {
    let current = tree;
    for (const part of currentPath) {
      if (current.children && current.children[part]) {
        current = current.children[part];
      } else {
        return { children: {} };
      }
    }
    return current;
  }, [tree, currentPath]);

  if (!snapshot || Object.keys(snapshot).length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 0' }}>
        <div className="empty-icon">
          <FileText size={48} style={{ color: 'var(--color-ink-4)' }} />
        </div>
        <div className="empty-title">No files yet</div>
        <div className="empty-desc">Make your first commit to add files to this repository.</div>
      </div>
    );
  }

  function getLanguage(path) {
    const ext = path.split('.').pop()?.toLowerCase();
    const map = { js: 'javascript', ts: 'typescript', html: 'html', css: 'css', sql: 'sql', py: 'python', md: 'markdown', json: 'json', jsx: 'jsx', tsx: 'tsx' };
    return map[ext] || 'text';
  }

  // Calculate the "latest commit" for a specific item (file or folder)
  function getItemMeta(item) {
    if (item.type === 'file') {
      return fileMeta[item.path] || {};
    }
    // For folders, find the most recent commit of any file within it
    let latest = null;
    const prefix = [...currentPath, item.name].join('/') + '/';
    Object.keys(fileMeta).forEach(p => {
      if (p.startsWith(prefix)) {
        const m = fileMeta[p];
        if (!latest || new Date(m.at) > new Date(latest.at)) {
          latest = m;
        }
      }
    });
    return latest || {};
  }

  const items = Object.values(currentFolder.children || {}).sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  if (openFile) {
    const currentText = snapshot[openFile] || '';
    const previousText = previousSnapshot?.[openFile] || '';
    const isModified = currentText !== previousText;

    return (
      <div style={{ border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => { setOpenFile(null); setViewMode('code'); }} style={{ padding: '2px 6px' }}>
              <ArrowLeft size={14} />
              Back
            </button>
            <span style={{ fontFamily: 'DM Mono', fontSize: 12, color: 'var(--color-ink-2)' }}>{openFile}</span>
          </div>
          {isModified && (
            <div style={{ display: 'flex', background: 'var(--color-surface-2)', borderRadius: 6, padding: 2 }}>
              <button 
                className={`btn btn-sm ${viewMode === 'code' ? 'btn-primary' : 'btn-ghost'}`} 
                style={{ border: 'none', borderRadius: 4, padding: '3px 8px' }}
                onClick={() => setViewMode('code')}
              >Code</button>
              <button 
                className={`btn btn-sm ${viewMode === 'diff' ? 'btn-primary' : 'btn-ghost'}`} 
                style={{ border: 'none', borderRadius: 4, padding: '3px 8px' }}
                onClick={() => setViewMode('diff')}
              >Diff</button>
            </div>
          )}
        </div>
        <div style={{ maxHeight: 600, overflowY: 'auto', background: '#fff' }}>
          {viewMode === 'diff' ? (
            <DiffView oldText={previousText} newText={currentText} language={getLanguage(openFile)} />
          ) : (
            <SyntaxHighlighter
              language={getLanguage(openFile)}
              style={oneLight}
              customStyle={{ margin: 0, padding: '16px', fontSize: '13px', background: '#fff' }}
              showLineNumbers
            >
              {currentText || '(empty file)'}
            </SyntaxHighlighter>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius)', overflow: 'hidden', background: 'var(--color-surface)', ...style }}>
      {/* Breadcrumbs / Folder Header */}
      <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-2)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
        <button className="breadcrumb-item" onClick={() => setCurrentPath([])} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontWeight: 500 }}>{repoName || 'root'}</button>
        {currentPath.map((part, i) => (
          <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--color-ink-4)' }}>/</span>
            <button className="breadcrumb-item" onClick={() => setCurrentPath(prev => prev.slice(0, i + 1))} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontWeight: 500 }}>{part}</button>
          </span>
        ))}
      </div>

      {/* Item List */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {currentPath.length > 0 && (
          <div 
            className="file-tree-item" 
            style={{ borderRadius: 0, padding: '10px 16px' }}
            onClick={() => setCurrentPath(prev => prev.slice(0, -1))}
          >
            <span style={{ color: 'var(--color-ink-3)', fontSize: 13 }}>..</span>
          </div>
        )}
        {items.map(item => {
          const meta = getItemMeta(item);
          return (
            <div
              key={item.name}
              className="file-tree-item"
              style={{ borderRadius: 0, padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
              onClick={() => {
                if (item.type === 'folder') setCurrentPath(prev => [...prev, item.name]);
                else setOpenFile(item.path);
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                {item.type === 'folder' ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ color: 'var(--color-accent)' }}><path d="M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25v-8.5A1.75 1.75 0 0 0 14.25 3H7.5a.25.25 0 0 1-.2-.1l-.9-1.2c-.33-.44-.85-.7-1.4-.7Zm.25 1.75a.25.25 0 0 1 .25-.25h3.4c.18 0 .35.09.45.24l1.2 1.6a1.75 1.75 0 0 0 1.4.66h5.55a.25.25 0 0 1 .25.25v8.5a.25.25 0 0 1-.25.25H1.75a.25.25 0 0 1-.25-.25Z"/></svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ color: 'var(--color-ink-3)' }}><path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688Z"/></svg>
                )}
                <span className="truncate" style={{ fontSize: 13, fontWeight: item.type === 'folder' ? 500 : 400 }}>{item.name}</span>
              </div>
              
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', fontSize: 12, color: 'var(--color-ink-4)', fontFamily: 'DM Mono' }}>
                <span className="truncate" style={{ maxWidth: 200 }}>{meta.message || '—'}</span>
                <span style={{ minWidth: 100, textAlign: 'right' }}>{meta.at ? formatDistanceToNow(parseDate(meta.at), { addSuffix: true }) : ''}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CommitList({ commits, loading }) {
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 20 }}>
      <Loader2 className="animate-spin" size={16} />
      <span>Loading commits...</span>
    </div>
  );
  if (!commits.length) return <div className="empty-state">No commits yet.</div>;
  return (
    <div style={{ border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
      {commits.map(c => (
        <div key={c.id} style={{ padding: '14px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <div className="avatar avatar-sm" style={{ marginTop: 2, background: 'var(--color-accent-soft)', color: 'var(--color-accent)', flexShrink: 0 }}>
            {(c.author_name?.[0] ?? '?').toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 500, fontSize: 13.5, color: 'var(--color-ink)', marginBottom: 3 }}>{c.message}</div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 12, color: 'var(--color-ink-3)', flexWrap: 'wrap' }}>
              <span>{c.author_name ?? 'Unknown'}</span>
              <span className="hash">{c.hash?.slice(0, 8)}</span>
              <span>{formatDistanceToNow(parseDate(c.created_at), { addSuffix: true })}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function BranchList({ branches, onDelete }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <button className="btn btn-primary btn-sm" onClick={() => window.dispatchEvent(new CustomEvent('open-branch-modal'))}>
          <Plus size={14} />
          New Branch
        </button>
      </div>
      <div style={{ border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
        {branches.map(b => (
          <div key={b.id} style={{ padding: '14px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <GitBranch size={16} style={{ color: 'var(--color-ink-3)', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 500, fontSize: 13.5, fontFamily: 'DM Mono' }}>{b.name}</span>
                {b.is_default && <span className="badge badge-default">default</span>}
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)', opacity: b.is_default ? 0.3 : 1 }} onClick={() => !b.is_default && onDelete(b.name)} disabled={b.is_default}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function PRList({ prs, repoSlug, username }) {
  const [filter, setFilter] = useState('open');
  const filtered = prs.filter(p => p.status === filter);
  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {['open', 'merged', 'closed'].map(s => (
            <button key={s} className={`tab-item ${filter === s ? 'active' : ''}`} style={{ border: 'none', background: 'none' }} onClick={() => setFilter(s)}>
              <span className={`badge badge-${s}`} style={{ marginRight: 4 }}>{prs.filter(p => p.status === s).length}</span>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => window.dispatchEvent(new CustomEvent('open-pr-modal'))}>
          <GitPullRequest size={14} />
          New Pull Request
        </button>
      </div>
      {filtered.length === 0 ? (
        <div className="empty-state">No {filter} pull requests.</div>
      ) : (
        <div style={{ border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          {filtered.map(pr => (
            <Link key={pr.id} to={`/u/${username}/${repoSlug}/pull/${pr.id}`} className="pr-card">
              <div style={{ fontWeight: 500, fontSize: 13.5, marginBottom: 4 }}>{pr.title || 'Untitled Pull Request'}</div>
              <div style={{ fontSize: 12, color: 'var(--color-ink-3)' }}>
                #{String(pr.id).slice(0, 6)} by {pr.author_name || 'unknown'} · {formatDistanceToNow(parseDate(pr.created_at), { addSuffix: true })}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function SettingsView({ repo, onUpdate, onDelete }) {
  const [form, setForm] = useState({ name: repo.name, description: repo.description || '', is_private: repo.is_private });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.patch(`/repos/${repo.id}`, form);
      onUpdate();
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 600 }}>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Repository settings</h3>
        {error && <div className="error-msg mb-4">{error}</div>}
        <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Repository name</label>
            <input type="text" className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
          </div>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.is_private} onChange={e => setForm(f => ({ ...f, is_private: e.target.checked }))} />
              Make this repository private
            </label>
          </div>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={loading}>{loading ? 'Saving…' : 'Save changes'}</button>
        </form>
      </div>

      <div className="card" style={{ border: '1px solid var(--color-danger-border)', background: 'var(--color-danger-soft)' }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--color-danger)', marginBottom: 8 }}>Danger Zone</h3>
        <p style={{ fontSize: 13, color: 'var(--color-danger)', marginBottom: 16 }}>Once you delete a repository, there is no going back. Please be certain.</p>
        <button className="btn btn-danger" onClick={onDelete}>Delete this repository</button>
      </div>
    </div>
  );
}

function NewCommitModal({ repoId, branches, onClose, onCommitted }) {
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const readFile = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve({
        path: file.webkitRelativePath || file.name,
        content: e.target.result
      });
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const handleFileUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files);
    try {
      const readFiles = await Promise.all(uploadedFiles.map(file => readFile(file)));
      setFiles(prev => [...prev, ...readFiles]);
    } catch (err) {
      setError('Failed to read some files. Only text files are supported.');
    }
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!files.length) { setError('Add at least one file.'); return; }
    setLoading(true);
    try {
      await api.post(`/repos/${repoId}/commits`, { message, branch_id: branchId, files });
      onCommitted();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Commit failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 700 }} onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Create commit</h2>
        {error && <div className="error-msg mb-4">{error}</div>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Branch</label>
              <select className="form-input" value={branchId} onChange={e => setBranchId(e.target.value)}>
                {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Commit message</label>
              <input type="text" className="form-input" placeholder="feat: add new modules" value={message} onChange={e => setMessage(e.target.value)} required />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <label className="form-label" style={{ margin: 0 }}>Files to commit ({files.length})</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                  <FolderPlus size={14} />
                  Upload folder
                  <input type="file" webkitdirectory="true" directory="true" style={{ display: 'none' }} onChange={handleFileUpload} />
                </label>
                <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                  <FilePlus size={14} />
                  Upload files
                  <input type="file" multiple style={{ display: 'none' }} onChange={handleFileUpload} />
                </label>
              </div>
            </div>
            <div style={{ maxHeight: 250, overflowY: 'auto', border: '1px solid var(--color-border)', borderRadius: 8, background: 'var(--color-surface)' }}>
              {files.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--color-ink-4)', fontSize: 13 }}>No files selected yet.</div>
              ) : (
                <div style={{ padding: '4px 0' }}>
                  {files.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 16px', fontSize: 12, borderBottom: i < files.length - 1 ? '1px solid var(--color-border)' : 'none' }}>
                      <span className="truncate" style={{ fontFamily: 'DM Mono' }}>{f.path}</span>
                      <button type="button" style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }} onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))}>
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" size={16} /> : <UploadCloud size={16} />}
              {loading ? 'Committing…' : 'Commit files'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function LatestCommitBar({ commit, totalCount, username, onHistoryClick }) {
  if (!commit) return null;
  return (
    <div style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between', 
      padding: '12px 16px', 
      background: 'var(--color-surface-2)', 
      border: '1px solid var(--color-border-strong)', 
      borderBottom: 'none',
      borderRadius: 'var(--radius) var(--radius) 0 0',
      fontSize: 13,
      marginTop: 16
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className="avatar avatar-sm" style={{ width: 24, height: 24, fontSize: 10, background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>
          {commit.author?.[0]?.toUpperCase() || 'U'}
        </div>
        <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>{commit.author || username}</span>
        <span style={{ color: 'var(--color-ink-3)', marginLeft: 4 }}>{commit.message}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--color-ink-3)' }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span className="hash" style={{ fontSize: 12 }}>{commit.hash?.slice(0, 7)}</span>
          <span style={{ color: 'var(--color-ink-4)' }}>·</span>
          <span>{formatDistanceToNow(parseDate(commit.at), { addSuffix: true })}</span>
        </div>
        <div 
          onClick={onHistoryClick}
          style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-ink-2)', fontWeight: 500, cursor: 'pointer' }}
          className="history-link"
        >
          <History size={16} />
          <span>{totalCount} Commits</span>
        </div>
      </div>
    </div>
  );
}

// ── Main RepoPage ─────────────────────────────────

const TABS = ['Code', 'Commits', 'Branches', 'Pull Requests', 'Settings'];

export default function RepoPage() {
  const { username, repo: repoName } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [repoId, setRepoId] = useState(location.state?.repoId ?? null);
  const [repo, setRepo] = useState(null);
  const [branches, setBranches] = useState([]);
  const [commits, setCommits] = useState([]);
  const [prs, setPrs] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [tab, setTab] = useState('Code');
  const [loading, setLoading] = useState(true);
  const [showCommitModal, setShowCommitModal] = useState(false);
  const [showPRModal, setShowPRModal] = useState(false);
  const [showBranchModal, setShowBranchModal] = useState(false);

  useEffect(() => {
    async function loadRepo() {
      if (repoId) return;
      try {
        const { data } = await api.get('/repos');
        const found = data.data.repos.find(r => r.name.toLowerCase() === repoName.toLowerCase());
        if (found) setRepoId(found.id);
      } catch { /* ignore */ }
    }
    loadRepo();
  }, [repoId, repoName]);

  const loadAll = useCallback(async () => {
    if (!repoId) return;
    setLoading(true);
    try {
      const [repoRes, branchesRes, commitsRes, prsRes] = await Promise.all([
        api.get(`/repos/${repoId}`),
        api.get(`/repos/${repoId}/branches`),
        api.get(`/repos/${repoId}/commits`),
        api.get(`/repos/${repoId}/pulls`),
      ]);
      const repoData = repoRes.data?.data?.repo;
      if (repoData) setRepo(repoData);

      const bList = branchesRes.data?.data?.branches || [];
      setBranches(bList);
      
      setSelectedBranch(prev => {
        if (!bList.length) return null;
        return (prev ? bList.find(b => b.id === prev.id) : null) || bList.find(b => b.is_default) || bList[0];
      });

      setCommits(commitsRes.data?.data?.commits || []);
      setPrs(prsRes.data?.data?.prs || []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [repoId]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    const handleOpenPR = () => setShowPRModal(true);
    const handleOpenBranch = () => setShowBranchModal(true);
    window.addEventListener('open-pr-modal', handleOpenPR);
    window.addEventListener('open-branch-modal', handleOpenBranch);
    return () => {
      window.removeEventListener('open-pr-modal', handleOpenPR);
      window.removeEventListener('open-branch-modal', handleOpenBranch);
    };
  }, []);

  async function handleDeleteBranch(name) {
    if (!confirm(`Delete branch "${name}"?`)) return;
    try {
      await api.delete(`/repos/${repoId}/branches/${name}`);
      loadAll();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Delete failed.');
    }
  }

  async function handleDeleteRepo() {
    if (!confirm(`Are you absolutely sure? This cannot be undone.`)) return;
    try {
      await api.delete(`/repos/${repoId}`);
      navigate('/dashboard');
    } catch (err) {
      alert(err.response?.data?.message ?? 'Delete failed.');
    }
  }

  const currentSnapshot = selectedBranch?.latest_snapshot ?? {};
  const fileMeta = selectedBranch?.file_meta ?? {};

  const latestCommitMeta = selectedBranch ? {
    author: selectedBranch.latest_commit_author,
    message: selectedBranch.latest_commit_message,
    hash: selectedBranch.latest_commit_hash,
    at: selectedBranch.latest_commit_at
  } : null;

  const tabIcons = {
    'Code': <FileText size={14} />,
    'Commits': <History size={14} />,
    'Branches': <GitBranch size={14} />,
    'Pull Requests': <GitPullRequest size={14} />,
    'Settings': <Settings size={14} />
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-content">
        <TopNav
          breadcrumbs={[{ label: username, to: '/dashboard' }, { label: repoName }]}
          actions={<button className="btn btn-primary btn-sm" onClick={() => setShowCommitModal(true)}><Plus size={16}/> Commit</button>}
        />

        <main className="page-content">
          {repo && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <h1 style={{ fontSize: 20, fontWeight: 600 }}>{repo.name}</h1>
                <span className={`badge ${repo.is_private ? 'badge-private' : 'badge-public'}`}>{repo.is_private ? 'private' : 'public'}</span>
              </div>
              {repo.description && <p style={{ color: 'var(--color-ink-3)', fontSize: 14 }}>{repo.description}</p>}
            </div>
          )}

          <div className="tab-bar">
            {TABS.map(t => (
              <button key={t} className={`tab-item ${tab === t ? 'active' : ''}`} style={{ background: 'none', border: 'none' }} onClick={() => setTab(t)}>
                {tabIcons[t]}
                {t}
                {t === 'Branches' && <span className="tab-count">{branches.length}</span>}
                {t === 'Pull Requests' && <span className="tab-count">{prs.length}</span>}
              </button>
            ))}
          </div>

          {tab === 'Code' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <select className="form-input" style={{ width: 'auto', padding: '6px 10px', fontFamily: 'DM Mono', fontSize: 12 }} value={selectedBranch?.id ?? ''} onChange={e => setSelectedBranch(branches.find(b => b.id === e.target.value))}>
                  {branches.map(b => <option key={b.id} value={b.id}>{b.name}{b.is_default ? ' (default)' : ''}</option>)}
                </select>
              </div>

              <LatestCommitBar 
                commit={latestCommitMeta} 
                totalCount={repo?.commit_count || 0} 
                username={username} 
                onHistoryClick={() => setTab('Commits')}
              />
              <FileExplorer 
                snapshot={currentSnapshot} 
                previousSnapshot={selectedBranch?.previous_snapshot}
                fileMeta={fileMeta} 
                repoName={repo?.name} 
                style={{ borderRadius: latestCommitMeta ? '0 0 var(--radius) var(--radius)' : 'var(--radius)' }}
              />
            </div>
          )}

          {tab === 'Commits' && <CommitList commits={commits} loading={loading} />}
          {tab === 'Branches' && <BranchList branches={branches} onDelete={handleDeleteBranch} />}
          {tab === 'Pull Requests' && <PRList prs={prs} repoSlug={repoName} username={username} />}
          {tab === 'Settings' && <SettingsView repo={repo} onUpdate={() => { loadAll(); setTab('Code'); navigate(`/u/${username}/${repo.name}`, { replace: true }); }} onDelete={handleDeleteRepo} />}
        </main>
      </div>

      {showCommitModal && <NewCommitModal repoId={repoId} branches={branches} onClose={() => setShowCommitModal(false)} onCommitted={loadAll} />}
      {showPRModal && (
        <NewPRModal 
          repoId={repoId} 
          branches={branches} 
          onClose={() => setShowPRModal(false)} 
          onCreated={() => {
            setTimeout(() => {
              loadAll();
              setTab('Pull Requests');
            }, 50);
          }} 
        />
      )}
      {showBranchModal && (
        <NewBranchModal 
          repoId={repoId} 
          branches={branches} 
          onClose={() => setShowBranchModal(false)} 
          onCreated={() => loadAll()} 
        />
      )}
    </div>
  );
}
