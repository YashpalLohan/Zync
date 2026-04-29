import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import TopNav from '../components/layout/TopNav';
import api from '../api/client';
import { formatDistanceToNow } from 'date-fns';
import { 
  ChevronDown, 
  ChevronRight, 
  CheckCircle2, 
  GitMerge, 
  XCircle, 
  AlertTriangle, 
  ArrowRight,
  Loader2
} from 'lucide-react';
import NewPRModal from '../components/modals/NewPRModal';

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

// ── Diff Viewer ───────────────────────────────────

function DiffLine({ op, lineNum }) {
  const cls = op.type === 'add' ? 'diff-add' : op.type === 'remove' ? 'diff-remove' : 'diff-equal';
  return (
    <div className={`diff-line ${cls}`}>
      <span className="diff-line-num">{lineNum}</span>
      <span className="diff-line-content">{op.line}</span>
    </div>
  );
}

function FileDiff({ path, diffOps, isAdded, isRemoved, snapshot }) {
  const [collapsed, setCollapsed] = useState(false);

  let content = null;
  if (isAdded) {
    const lines = (snapshot?.[path] ?? '').split('\n');
    content = lines.map((line, i) => (
      <div key={i} className="diff-line diff-add">
        <span className="diff-line-num">{i + 1}</span>
        <span className="diff-line-content">{line}</span>
      </div>
    ));
  } else if (isRemoved) {
    const lines = (snapshot?.[path] ?? '').split('\n');
    content = lines.map((line, i) => (
      <div key={i} className="diff-line diff-remove">
        <span className="diff-line-num">{i + 1}</span>
        <span className="diff-line-content">{line}</span>
      </div>
    ));
  } else {
    let lineNum = 0;
    content = (diffOps ?? []).map((op, i) => {
      if (op.type !== 'remove') lineNum++;
      return <DiffLine key={i} op={op} lineNum={lineNum} />;
    });
  }

  return (
    <div className="diff-file-block">
      <div className="diff-file-header" style={{ cursor: 'pointer' }} onClick={() => setCollapsed(c => !c)}>
        {isAdded && <span className="badge badge-open" style={{ fontSize: 10 }}>added</span>}
        {isRemoved && <span className="badge badge-closed" style={{ fontSize: 10 }}>deleted</span>}
        {!isAdded && !isRemoved && <span className="badge badge-merged" style={{ fontSize: 10 }}>modified</span>}
        <span style={{ fontFamily: 'DM Mono' }}>{path}</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-ink-4)', fontSize: 11 }}>
          {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
          <span>{collapsed ? 'show' : 'hide'}</span>
        </div>
      </div>
      {!collapsed && <div style={{ fontFamily: 'DM Mono', fontSize: 12 }}>{content}</div>}
    </div>
  );
}

// ── New PR Modal ──────────────────────────────────

// ── PR Detail Page ────────────────────────────────

export default function PullRequest() {
  const { username, repo: repoName, pr_id } = useParams();
  const [pr, setPr] = useState(null);
  const [diff, setDiff] = useState(null);
  const [branches, setBranches] = useState([]);
  const [repoId, setRepoId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [diffLoading, setDiffLoading] = useState(true);
  const [showNewPR, setShowNewPR] = useState(false);
  const [merging, setMerging] = useState(false);
  const [closing, setClosing] = useState(false);
  const [actionError, setActionError] = useState('');

  // First resolve the repo ID from name
  useEffect(() => {
    async function resolve() {
      try {
        const { data } = await api.get('/repos');
        const found = data.data.repos.find(r => r.name.toLowerCase() === repoName.toLowerCase());
        if (found) setRepoId(found.id);
      } catch { /* ignore */ }
    }
    resolve();
  }, [repoName]);

  const loadPR = useCallback(async () => {
    if (!repoId) return;
    setLoading(true);
    try {
      const [prRes, branchesRes] = await Promise.all([
        api.get(`/repos/${repoId}/pulls/${pr_id}`),
        api.get(`/repos/${repoId}/branches`),
      ]);
      setPr(prRes.data.data.pr);
      setBranches(branchesRes.data.data.branches);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [repoId, pr_id]);

  useEffect(() => { loadPR(); }, [loadPR]);

  useEffect(() => {
    if (!repoId || !pr_id) return;
    setDiffLoading(true);
    api.get(`/repos/${repoId}/pulls/${pr_id}/diff`)
      .then(res => setDiff(res.data.data.diff))
      .catch(() => setDiff(null))
      .finally(() => setDiffLoading(false));
  }, [repoId, pr_id]);

  async function handleMerge() {
    if (!confirm('Merge this pull request?')) return;
    setMerging(true);
    setActionError('');
    try {
      await api.post(`/repos/${repoId}/pulls/${pr_id}/merge`);
      loadPR();
    } catch (err) {
      setActionError(err.response?.data?.message ?? 'Merge failed.');
    } finally {
      setMerging(false);
    }
  }

  async function handleClose() {
    if (!confirm('Close this pull request?')) return;
    setClosing(true);
    setActionError('');
    try {
      await api.patch(`/repos/${repoId}/pulls/${pr_id}/close`);
      loadPR();
    } catch (err) {
      setActionError(err.response?.data?.message ?? 'Close failed.');
    } finally {
      setClosing(false);
    }
  }

  const totalChanges = diff ? diff.added.length + diff.removed.length + diff.modified.length : 0;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-content">
        <TopNav
          breadcrumbs={[
            { label: username, to: '/dashboard' },
            { label: repoName, to: `/u/${username}/${repoName}` },
            { label: `PR #${pr_id?.slice(0, 6)}` },
          ]}
        />

        <main className="page-content">
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="skeleton skeleton-title" style={{ width: '50%' }} />
              <div className="skeleton skeleton-text" style={{ width: '30%' }} />
            </div>
          ) : pr ? (
            <>
              {/* PR header */}
              <div style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                  <h1 style={{ fontSize: 20, fontWeight: 600, flex: 1 }}>{pr.title}</h1>
                  <span className={`badge badge-${pr.status}`} style={{ fontSize: 12, padding: '4px 10px' }}>{pr.status}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--color-ink-3)', flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'DM Mono', color: 'var(--color-accent)' }}>{pr.from_branch_name}</span>
                  <ArrowRight size={14} />
                  <span style={{ fontFamily: 'DM Mono' }}>{pr.to_branch_name}</span>
                  <span style={{ color: 'var(--color-ink-4)' }}>·</span>
                  <span>opened by <strong style={{ color: 'var(--color-ink-2)' }}>{pr.author_name}</strong></span>
                  <span style={{ color: 'var(--color-ink-4)' }}>·</span>
                  <span>{formatDistanceToNow(parseDate(pr.created_at), { addSuffix: true })}</span>
                </div>

                {pr.description && (
                  <p style={{ marginTop: 12, fontSize: 14, color: 'var(--color-ink-2)', lineHeight: 1.6 }}>{pr.description}</p>
                )}
              </div>

              {/* File summary bar */}
              {diff && (
                <div style={{ display: 'flex', gap: 16, padding: '10px 16px', background: 'var(--color-surface)', border: '1px solid var(--color-border-strong)', borderRadius: 'var(--radius-sm)', marginBottom: 20, fontSize: 13, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 500 }}>{totalChanges} file{totalChanges !== 1 ? 's' : ''} changed</span>
                  {diff.stats && (
                    <>
                      <span style={{ color: 'var(--color-success)' }}>+{diff.stats.linesAdded} lines</span>
                      <span style={{ color: 'var(--color-danger)' }}>−{diff.stats.linesRemoved} lines</span>
                    </>
                  )}
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                    {diff.added.length > 0 && <span style={{ fontSize: 12, color: 'var(--color-success)' }}>{diff.added.length} added</span>}
                    {diff.removed.length > 0 && <span style={{ fontSize: 12, color: 'var(--color-danger)' }}>{diff.removed.length} removed</span>}
                    {diff.modified.length > 0 && <span style={{ fontSize: 12, color: 'var(--color-ink-3)' }}>{diff.modified.length} modified</span>}
                  </div>
                </div>
              )}

              {/* Diff viewer */}
              {diffLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[1,2].map(i => <div key={i} className="skeleton" style={{ height: 120 }} />)}
                </div>
              ) : diff && totalChanges === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <CheckCircle2 size={40} style={{ color: 'var(--color-success)' }} />
                  </div>
                  <div className="empty-title">No changes</div>
                  <div className="empty-desc">The branches are identical — nothing to merge.</div>
                </div>
              ) : diff ? (
                <div>
                  {diff.added.map(path => (
                    <FileDiff key={path} path={path} isAdded snapshot={diff._snapshotB} />
                  ))}
                  {diff.removed.map(path => (
                    <FileDiff key={path} path={path} isRemoved snapshot={diff._snapshotA} />
                  ))}
                  {diff.modified.map(({ path, diff: ops }) => (
                    <FileDiff key={path} path={path} diffOps={ops} />
                  ))}
                </div>
              ) : null}

              {/* Actions */}
              {actionError && <div className="error-msg mt-4">{actionError}</div>}

              {pr.status === 'open' && (
                <div style={{ display: 'flex', gap: 8, marginTop: 24 }}>
                  <button id="merge-pr-btn" className="btn btn-primary" onClick={handleMerge} disabled={merging}>
                    {merging ? <Loader2 size={16} className="animate-spin" /> : <GitMerge size={16} />}
                    {merging ? 'Merging…' : 'Merge pull request'}
                  </button>
                  <button className="btn btn-ghost" onClick={handleClose} disabled={closing}>
                    {closing ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                    {closing ? 'Closing…' : 'Close PR'}
                  </button>
                </div>
              )}

              {pr.status === 'merged' && (
                <div style={{ marginTop: 20, padding: '12px 16px', background: 'var(--color-purple-soft)', border: '1px solid var(--color-purple-border)', borderRadius: 8, color: 'var(--color-purple)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={16} />
                  Merged {pr.merged_at ? formatDistanceToNow(new Date(pr.merged_at), { addSuffix: true }) : ''}
                </div>
              )}

              {pr.status === 'closed' && (
                <div style={{ marginTop: 20, padding: '12px 16px', background: 'var(--color-danger-soft)', border: '1px solid var(--color-danger-border)', borderRadius: 8, color: 'var(--color-danger)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <XCircle size={16} />
                  Closed
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">
                <AlertTriangle size={40} style={{ color: 'var(--color-warning)' }} />
              </div>
              <div className="empty-title">Pull request not found</div>
              <Link to={`/u/${username}/${repoName}`} className="btn btn-ghost mt-4">
                <ArrowRight size={16} style={{ transform: 'rotate(180deg)' }} />
                Back to repo
              </Link>
            </div>
          )}
        </main>
      </div>

      {showNewPR && repoId && (
        <NewPRModal
          repoId={repoId}
          branches={branches}
          onClose={() => setShowNewPR(false)}
          onCreated={() => loadPR()}
        />
      )}
    </div>
  );
}
