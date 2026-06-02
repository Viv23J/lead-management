const db = require('../db');

const getAgents = async () => {
  const result = await db.query(
    `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
            COALESCE(aac.lead_count, 0) as total_assigned,
            COUNT(l.id) FILTER (WHERE l.status NOT IN ('won', 'lost')) as active_leads
     FROM users u
     LEFT JOIN agent_assignment_counter aac ON u.id = aac.agent_id
     LEFT JOIN leads l ON l.assigned_to = u.id
     WHERE u.role = 'agent'
     GROUP BY u.id, u.name, u.email, u.role, u.is_active, u.created_at, aac.lead_count
     ORDER BY u.name`
  );
  return result.rows;
};

const getAllUsers = async () => {
  const result = await db.query(
    'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
  );
  return result.rows;
};

const toggleUserStatus = async (userId) => {
  const result = await db.query(
    'UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, name, email, role, is_active',
    [userId]
  );
  if (result.rows.length === 0) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  return result.rows[0];
};

const getDashboardStats = async (userId, userRole) => {
  let leadFilter = '';
  const params = [];

  if (userRole === 'agent') {
    leadFilter = 'WHERE assigned_to = $1';
    params.push(userId);
  }

  const [totalLeads, byStatus, bySource, recentActivity] = await Promise.all([
    db.query(`SELECT COUNT(*) as total FROM leads ${leadFilter}`, params),
    db.query(
      `SELECT status, COUNT(*) as count FROM leads ${leadFilter} GROUP BY status ORDER BY count DESC`,
      params
    ),
    db.query(
      `SELECT source, COUNT(*) as count FROM leads ${leadFilter} GROUP BY source ORDER BY count DESC`,
      params
    ),
    db.query(
      `SELECT al.*, u.name as user_name, l.name as lead_name
       FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id
       LEFT JOIN leads l ON al.lead_id = l.id
       ${userRole === 'agent' ? 'WHERE l.assigned_to = $1' : ''}
       ORDER BY al.created_at DESC LIMIT 10`,
      userRole === 'agent' ? [userId] : []
    ),
  ]);

  return {
    totalLeads: parseInt(totalLeads.rows[0].total),
    byStatus: byStatus.rows,
    bySource: bySource.rows,
    recentActivity: recentActivity.rows,
  };
};

module.exports = { getAgents, getAllUsers, toggleUserStatus, getDashboardStats };
