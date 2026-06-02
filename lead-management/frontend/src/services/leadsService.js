import api from './api';

export const leadsAPI = {
  getLeads: (params) => api.get('/leads', { params }),
  getLeadById: (id) => api.get(`/leads/${id}`),
  createLead: (data) => api.post('/leads', data),
  updateLead: (id, data) => api.put(`/leads/${id}`, data),
  deleteLead: (id) => api.delete(`/leads/${id}`),
  reassignLead: (id, agentId) => api.patch(`/leads/${id}/assign`, { agentId }),
  getLeadActivity: (id, params) => api.get(`/leads/${id}/activity`, { params }),
};

export const usersAPI = {
  getDashboard: () => api.get('/users/dashboard'),
  getAgents: () => api.get('/users/agents'),
  getAllUsers: () => api.get('/users'),
  toggleUserStatus: (id) => api.patch(`/users/${id}/toggle-status`),
};
