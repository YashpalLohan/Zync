import { useState } from 'react';
import { GitBranch, Loader2 } from 'lucide-react';
import api from '../../api/client';

export default function NewBranchModal({ repoId, branches = [], onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', source_branch_id: branches.find(b => b.is_default)?.id || branches[0]?.id || '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    
    setError('');
    if (!form.name.trim()) {
      setError('Please enter a branch name.');
      return;
    }
    if (!form.source_branch_id) {
      setError('Please select a source branch.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post(`/repos/${repoId}/branches`, {
        name: form.name.trim().replace(/\s+/g, '-'),
        source_branch_id: form.source_branch_id
      });
      
      if (onCreated) onCreated(data.data.branch);
      if (onClose) onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create branch.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Create new branch</h2>
        {error && <div className="error-msg mb-4">{error}</div>}
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Branch name</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="feature-name" 
              value={form.name} 
              onChange={e => setForm(f => ({...f, name: e.target.value}))} 
              required 
              autoFocus
            />
            <p style={{ fontSize: 11, color: 'var(--color-ink-4)', marginTop: 4 }}>Lowercase, no spaces. Use hyphens instead.</p>
          </div>
          
          <div className="form-group">
            <label className="form-label">Source branch</label>
            <select 
              className="form-input" 
              value={form.source_branch_id} 
              onChange={e => setForm(f => ({...f, source_branch_id: e.target.value}))}
              required
            >
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" size={16} /> : <GitBranch size={16} />}
              {loading ? 'Creating…' : 'Create branch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
