import React, { useState, useEffect } from 'react';
import { leadsAPI } from '../../services/leadsService';
import toast from 'react-hot-toast';

const SOURCES = ['website', 'referral', 'cold_call', 'social_media', 'email_campaign', 'other'];
const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];

const empty = { name: '', email: '', phone: '', source: '', status: 'new', notes: '' };

export default function LeadFormModal({ lead, onClose, onSaved }) {
  const isEdit = !!lead;
  const [form, setForm] = useState(isEdit ? { name: lead.name, email: lead.email || '', phone: lead.phone || '', source: lead.source || '', status: lead.status, notes: lead.notes || '' } : empty);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      if (isEdit) {
        await leadsAPI.updateLead(lead.id, form);
        toast.success('Lead updated');
      } else {
        await leadsAPI.createLead(form);
        toast.success('Lead created & assigned!');
      }
      onSaved();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const f = (field) => ({ value: form[field], onChange: (e) => setForm({ ...form, [field]: e.target.value }) });

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'Edit Lead' : 'Create New Lead'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input type="text" className={`form-control ${errors.name ? 'error' : ''}`} placeholder="Jane Smith" {...f('name')} />
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className={`form-control ${errors.email ? 'error' : ''}`} placeholder="jane@example.com" {...f('email')} />
                {errors.email && <p className="form-error">{errors.email}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="tel" className="form-control" placeholder="+91 98765 43210" {...f('phone')} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Source</label>
                <select className="form-control form-select" {...f('source')}>
                  <option value="">Select source</option>
                  {SOURCES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control form-select" {...f('status')}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-control" rows="3" placeholder="Any additional notes..." {...f('notes')} />
            </div>
            {!isEdit && (
              <div style={{ background: 'var(--primary-light)', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', fontSize: '0.82rem', color: 'var(--primary-dark)' }}>
                ⚡ This lead will be <strong>automatically assigned</strong> to an available agent via round-robin.
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><span className="spinner" /> Saving…</> : (isEdit ? 'Save changes' : 'Create lead')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
