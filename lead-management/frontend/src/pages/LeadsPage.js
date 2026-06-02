import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { leadsAPI } from '../services/leadsService';
import useAuthStore from '../store/authStore';
import LeadFormModal from '../components/leads/LeadFormModal';
import Pagination from '../components/common/Pagination';
import { StatusBadge, SourceBadge } from '../components/common/Badge';
import toast from 'react-hot-toast';

const STATUSES = ['', 'new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
const SOURCES = ['', 'website', 'referral', 'cold_call', 'social_media', 'email_campaign', 'other'];

export default function LeadsPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const canCreate = ['admin', 'manager'].includes(user?.role);

  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editLead, setEditLead] = useState(null);
  const [filters, setFilters] = useState({ search: '', status: '', source: '', sortBy: 'created_at', sortOrder: 'DESC' });

  const fetchLeads = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const res = await leadsAPI.getLeads({ ...filters, page, limit: pagination.limit });
      setLeads(res.data.data);
      setPagination(res.data.pagination);
    } catch {
      toast.error('Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.limit]);

  useEffect(() => { fetchLeads(1); }, [filters]);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete lead "${name}"?`)) return;
    try {
      await leadsAPI.deleteLead(id);
      toast.success('Lead deleted');
      fetchLeads(pagination.page);
    } catch {
      toast.error('Failed to delete lead');
    }
  };

  const handleSort = (field) => {
    setFilters((f) => ({
      ...f, sortBy: field,
      sortOrder: f.sortBy === field && f.sortOrder === 'ASC' ? 'DESC' : 'ASC',
    }));
  };

  const sortIcon = (field) => {
    if (filters.sortBy !== field) return ' ↕';
    return filters.sortOrder === 'ASC' ? ' ↑' : ' ↓';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontWeight: 700 }}>All Leads</h2>
          <p style={{ color: 'var(--gray-500)', fontSize: '0.85rem', marginTop: 2 }}>{pagination.total} total leads</p>
        </div>
        {canCreate && (
          <button className="btn btn-primary" onClick={() => { setEditLead(null); setShowModal(true); }}>
            ＋ New Lead
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-input-wrap">
          <span className="search-icon">🔍</span>
          <input type="text" className="form-control" placeholder="Search by name, email, phone…"
            value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <select className="form-control form-select" style={{ width: 'auto' }}
          value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          {STATUSES.map((s) => <option key={s} value={s}>{s ? s : 'All Statuses'}</option>)}
        </select>
        <select className="form-control form-select" style={{ width: 'auto' }}
          value={filters.source} onChange={(e) => setFilters({ ...filters, source: e.target.value })}>
          {SOURCES.map((s) => <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All Sources'}</option>)}
        </select>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrapper">
          {loading ? (
            <div className="page-loader"><span className="spinner spinner-dark" /></div>
          ) : leads.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <h3>No leads found</h3>
              <p>{canCreate ? 'Create your first lead to get started.' : 'No leads assigned to you yet.'}</p>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('name')}>Name{sortIcon('name')}</th>
                  <th>Contact</th>
                  <th><span style={{ cursor: 'pointer' }} onClick={() => handleSort('source')}>Source{sortIcon('source')}</span></th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('status')}>Status{sortIcon('status')}</th>
                  <th>Assigned To</th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('created_at')}>Created{sortIcon('created_at')}</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--gray-800)' }}>{lead.name}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.82rem' }}>{lead.email || '—'}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--gray-500)' }}>{lead.phone || ''}</div>
                    </td>
                    <td><SourceBadge source={lead.source} /></td>
                    <td><StatusBadge status={lead.status} /></td>
                    <td style={{ fontSize: '0.82rem' }}>{lead.assigned_agent_name || <span style={{ color: 'var(--gray-400)' }}>Unassigned</span>}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>{new Date(lead.created_at).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/leads/${lead.id}`)}>View</button>
                        <button className="btn btn-sm btn-secondary" onClick={() => { setEditLead(lead); setShowModal(true); }}>Edit</button>
                        {canCreate && (
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(lead.id, lead.name)}>Del</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && leads.length > 0 && (
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--gray-100)' }}>
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={(p) => fetchLeads(p)} />
          </div>
        )}
      </div>

      {showModal && (
        <LeadFormModal
          lead={editLead}
          onClose={() => { setShowModal(false); setEditLead(null); }}
          onSaved={() => { setShowModal(false); setEditLead(null); fetchLeads(pagination.page); }}
        />
      )}
    </div>
  );
}
