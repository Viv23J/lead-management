import React from 'react';

const STATUS_LABELS = {
  new: 'New', contacted: 'Contacted', qualified: 'Qualified',
  proposal: 'Proposal', negotiation: 'Negotiation', won: 'Won', lost: 'Lost',
};
const ROLE_LABELS = { admin: 'Admin', manager: 'Manager', agent: 'Agent' };

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status] || status}</span>;
}

export function RoleBadge({ role }) {
  return <span className={`badge badge-${role}`}>{ROLE_LABELS[role] || role}</span>;
}

export function SourceBadge({ source }) {
  const labels = {
    website: '🌐 Website', referral: '🤝 Referral', cold_call: '📞 Cold Call',
    social_media: '📱 Social', email_campaign: '📧 Email', other: '📌 Other',
  };
  return <span style={{ fontSize: '0.8rem', color: 'var(--gray-600)' }}>{labels[source] || source || '—'}</span>;
}
