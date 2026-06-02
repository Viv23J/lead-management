import React, { useEffect, useState } from 'react';
import { usersAPI } from '../services/leadsService';
import useAuthStore from '../store/authStore';

const STATUS_COLORS = {
  new: '#2563eb', contacted: '#d97706', qualified: '#16a34a',
  proposal: '#7c3aed', negotiation: '#c2410c', won: '#166534', lost: '#dc2626',
};

const ACTION_ICONS = {
  lead_created: '➕', lead_updated: '✏️', lead_assigned: '👤',
  status_changed: '🔄', lead_deleted: '🗑️',
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    usersAPI.getDashboard()
      .then((res) => setStats(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loader"><span className="spinner spinner-dark" /></div>;

  const statCards = [
    { label: 'Total Leads', value: stats?.totalLeads ?? 0, icon: '👥', bg: '#eff6ff', color: '#2563eb' },
    { label: 'Won', value: stats?.byStatus?.find(s => s.status === 'won')?.count ?? 0, icon: '🏆', bg: '#f0fdf4', color: '#16a34a' },
    { label: 'In Progress', value: stats?.byStatus?.filter(s => !['won','lost','new'].includes(s.status)).reduce((a,b) => a + parseInt(b.count), 0) ?? 0, icon: '⚡', bg: '#fdf4ff', color: '#7c3aed' },
    { label: 'Lost', value: stats?.byStatus?.find(s => s.status === 'lost')?.count ?? 0, icon: '📉', bg: '#fef2f2', color: '#dc2626' },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: 700 }}>
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h2>
        <p style={{ color: 'var(--gray-500)', marginTop: 4, fontSize: '0.9rem' }}>
          Here's what's happening with your leads today.
        </p>
      </div>

      <div className="stats-grid">
        {statCards.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
            <div>
              <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* By Status */}
        <div className="card">
          <div className="card-header"><h3 className="card-title">Leads by Status</h3></div>
          {stats?.byStatus?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stats.byStatus.map((s) => {
                const pct = stats.totalLeads ? Math.round((parseInt(s.count) / stats.totalLeads) * 100) : 0;
                return (
                  <div key={s.status}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.85rem' }}>
                      <span style={{ textTransform: 'capitalize' }}>{s.status}</span>
                      <span style={{ fontWeight: 600 }}>{s.count} ({pct}%)</span>
                    </div>
                    <div style={{ height: 6, background: 'var(--gray-100)', borderRadius: 4 }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: STATUS_COLORS[s.status] || '#6b7280', borderRadius: 4, transition: 'width 0.5s' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : <p style={{ color: 'var(--gray-400)', fontSize: '0.875rem' }}>No data yet</p>}
        </div>

        {/* By Source */}
        <div className="card">
          <div className="card-header"><h3 className="card-title">Leads by Source</h3></div>
          {stats?.bySource?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {stats.bySource.map((s) => (
                <div key={s.source} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--gray-100)' }}>
                  <span style={{ fontSize: '0.875rem', textTransform: 'capitalize' }}>{s.source?.replace('_', ' ') || 'Unknown'}</span>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem', background: 'var(--gray-100)', padding: '2px 10px', borderRadius: 12 }}>{s.count}</span>
                </div>
              ))}
            </div>
          ) : <p style={{ color: 'var(--gray-400)', fontSize: '0.875rem' }}>No data yet</p>}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header"><h3 className="card-title">Recent Activity</h3></div>
        {stats?.recentActivity?.length ? (
          <div className="activity-list">
            {stats.recentActivity.map((a) => (
              <div className="activity-item" key={a.id}>
                <div style={{ fontSize: '1rem', marginTop: 2 }}>{ACTION_ICONS[a.action] || '📌'}</div>
                <div className="activity-content">
                  <div className="activity-desc">{a.description}</div>
                  <div className="activity-meta">{a.user_name && `by ${a.user_name} · `}{timeAgo(a.created_at)}</div>
                </div>
              </div>
            ))}
          </div>
        ) : <p style={{ color: 'var(--gray-400)', fontSize: '0.875rem' }}>No recent activity</p>}
      </div>
    </div>
  );
}
