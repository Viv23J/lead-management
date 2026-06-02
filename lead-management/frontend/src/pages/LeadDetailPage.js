import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { leadsAPI, usersAPI } from '../services/leadsService';
import useAuthStore from '../store/authStore';
import { StatusBadge, SourceBadge } from '../components/common/Badge';
import LeadFormModal from '../components/leads/LeadFormModal';
import toast from 'react-hot-toast';

const ACTION_ICONS = {
  lead_created: '➕', lead_updated: '✏️', lead_assigned: '👤',
  status_changed: '🔄', lead_deleted: '🗑️',
};

function timeAgo(d) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Date(d).toLocaleDateString();
}

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const canEdit = ['admin', 'manager'].includes(user?.role);

  const [lead, setLead] = useState(null);
  const [activity, setActivity] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [assignAgent, setAssignAgent] = useState('');
  const [assigning, setAssigning] = useState(false);

  const fetchData = async () => {
    try {
      const [lRes, aRes] = await Promise.all([
        leadsAPI.getLeadById(id),
        leadsAPI.getLeadActivity(id),
      ]);
      setLead(lRes.data.data);
      setActivity(aRes.data.data);
      if (canEdit) {
        const agRes = await usersAPI.getAgents();
        setAgents(agRes.data.data);
      }
    } catch (err) {
      toast.error('Failed to load lead');
      navigate('/leads');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleReassign = async () => {
    if (!assignAgent) return;
    setAssigning(true);
    try {
      await leadsAPI.reassignLead(id, assignAgent);
      toast.success('Lead reassigned!');
      setAssignAgent('');
      fetchData();
    } catch {
      toast.error('Reassignment failed');
    } finally {
      setAssigning(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this lead?')) return;
    try {
      await leadsAPI.deleteLead(id);
      toast.success('Lead deleted');
      navigate('/leads');
    } catch {
      toast.error('Delete failed');
    }
  };

  if (loading) return <div className="page-loader"><span className="spinner spinner-dark" /></div>;
  if (!lead) return null;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/leads')}>← Back</button>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, flex: 1 }}>{lead.name}</h2>
        {canEdit && (
          <>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowEdit(true)}>Edit</button>
            <button className="btn btn-danger btn-sm" onClick={handleDelete}>Delete</button>
          </>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        {/* Main info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header"><h3 className="card-title">Lead Details</h3><StatusBadge status={lead.status} /></div>
            <div className="detail-grid">
              {[
                ['Email', lead.email || '—'],
                ['Phone', lead.phone || '—'],
                ['Source', null],
                ['Created By', lead.created_by_name || '—'],
                ['Assigned To', lead.assigned_agent_name || 'Unassigned'],
                ['Created At', new Date(lead.created_at).toLocaleString()],
                ['Last Updated', new Date(lead.updated_at).toLocaleString()],
              ].map(([label, value]) => (
                <div className="detail-item" key={label}>
                  <label>{label}</label>
                  {label === 'Source' ? <SourceBadge source={lead.source} /> : <span>{value}</span>}
                </div>
              ))}
            </div>
            {lead.notes && (
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--gray-100)' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--gray-400)', display: 'block', marginBottom: 6 }}>Notes</label>
                <p style={{ fontSize: '0.875rem', color: 'var(--gray-700)', lineHeight: 1.6 }}>{lead.notes}</p>
              </div>
            )}
          </div>

          {/* Activity */}
          <div className="card">
            <div className="card-header"><h3 className="card-title">Activity Log</h3></div>
            {activity.length ? (
              <div className="activity-list">
                {activity.map((a) => (
                  <div className="activity-item" key={a.id}>
                    <div style={{ fontSize: '1rem', marginTop: 2 }}>{ACTION_ICONS[a.action] || '📌'}</div>
                    <div className="activity-content">
                      <div className="activity-desc">{a.description}</div>
                      <div className="activity-meta">{a.user_name && `by ${a.user_name} · `}{timeAgo(a.created_at)}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p style={{ color: 'var(--gray-400)', fontSize: '0.875rem' }}>No activity yet</p>}
          </div>
        </div>

        {/* Sidebar panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {canEdit && (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 12 }}>Reassign Lead</h3>
              <select className="form-control form-select" value={assignAgent}
                onChange={(e) => setAssignAgent(e.target.value)}>
                <option value="">Select agent…</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} ({a.active_leads} active)</option>
                ))}
              </select>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}
                onClick={handleReassign} disabled={!assignAgent || assigning}>
                {assigning ? <><span className="spinner" /> Reassigning…</> : 'Reassign'}
              </button>
            </div>
          )}

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 12 }}>Quick Stats</h3>
            {[
              ['Status', <StatusBadge status={lead.status} />],
              ['Source', <SourceBadge source={lead.source} />],
              ['Agent', lead.assigned_agent_name || '—'],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--gray-100)', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--gray-500)' }}>{label}</span>
                <span>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showEdit && (
        <LeadFormModal lead={lead} onClose={() => setShowEdit(false)} onSaved={() => { setShowEdit(false); fetchData(); }} />
      )}
    </div>
  );
}
