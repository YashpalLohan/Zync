import { useState, useEffect } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import api from '../../api/client';

export default function NewPRModal({ repoId, branches = [], onClose, onCreated }) {
  const [form, setForm] = useState({ from_branch_id: '', to_branch_id: '', title: '', description: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (branches && branches.length >= 2) {
      const defaultB = branches.find(b => b.is_default) || branches[0];
      const otherB = branches.find(b => !b.is_default) || branches[1];
      setForm(f => ({
        ...f,
        to_branch_id: defaultB?.id || '',
        from_branch_id: otherB?.id || '',
      }));
    } else if (branches && branches.length > 0) {
      setForm(f => ({
        ...f,
        to_branch_id: branches[0]?.id || '',
        from_branch_id: '',
      }));
    }
  }, [branches]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    
    setError('');
    if (!form.from_branch_id || !form.to_branch_id) {
      setError('Please select both branches.');
      return;
    }
    if (form.from_branch_id === form.to_branch_id) {
      setError('From and to branch must be different.');
      return;
    }
    if (!form.title.trim()) {
      setError('Please enter a title.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post(`/repos/${repoId}/pulls`, {
        from_branch_id: form.from_branch_id,
        to_branch_id: form.to_branch_id,
        title: form.title.trim(),
        description: form.description.trim()
      });
      
      if (data && data.data && data.data.pr) {
        if (onCreated) onCreated(data.data.pr);
        if (onClose) onClose();
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err) {
      console.error('PR creation error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to create PR.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={() => onClose && onClose()}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Open pull request</h2>
        {error && <div className="error-msg mb-4">{error}</div>}
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 8, alignItems: 'center' }}>
            <div className="form-group">
              <label className="form-label">From branch</label>
              <select 
                className="form-input" 
                value={form.from_branch_id} 
                onChange={e => setForm(f => ({...f, from_branch_id: e.target.value}))}
                required
              >
                <option value="">Select branch…</option>
                {Array.isArray(branches) && branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <ArrowRight size={16} style={{ color: 'var(--color-ink-3)', marginTop: 20 }} />
            <div className="form-group">
              <label className="form-label">Into branch</label>
              <select 
                className="form-input" 
                value={form.to_branch_id} 
                onChange={e => setForm(f => ({...f, to_branch_id: e.target.value}))}
                required
              >
                <option value="">Select branch…</option>
                {Array.isArray(branches) && branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="feat: describe your changes" 
              value={form.title} 
              onChange={e => setForm(f => ({...f, title: e.target.value}))} 
              required 
            />
          </div>
          
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea 
              className="form-input" 
              placeholder="What does this PR do?" 
              value={form.description} 
              onChange={e => setForm(f => ({...f, description: e.target.value}))} 
              rows={3} 
            />
          </div>
          
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => onClose && onClose()}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" size={16} /> : null}
              {loading ? 'Opening…' : 'Open PR'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
