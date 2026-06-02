const db = require('../db');
const logger = require('../utils/logger');

const LOG_ACTIONS = {
  LEAD_CREATED: 'lead_created',
  LEAD_UPDATED: 'lead_updated',
  LEAD_DELETED: 'lead_deleted',
  LEAD_ASSIGNED: 'lead_assigned',
  STATUS_CHANGED: 'status_changed',
};

const logActivity = async ({ leadId, userId, action, description, metadata = {} }) => {
  try {
    await db.query(
      `INSERT INTO activity_logs (lead_id, user_id, action, description, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [leadId, userId, action, description, JSON.stringify(metadata)]
    );
  } catch (err) {
    logger.error('Failed to log activity:', err);
    // Don't throw — activity logging should never break the main flow
  }
};

const getActivityLogs = async (leadId, { page = 1, limit = 20 } = {}) => {
  const offset = (page - 1) * limit;

  const countResult = await db.query(
    'SELECT COUNT(*) FROM activity_logs WHERE lead_id = $1',
    [leadId]
  );

  const result = await db.query(
    `SELECT al.*, u.name as user_name, u.role as user_role
     FROM activity_logs al
     LEFT JOIN users u ON al.user_id = u.id
     WHERE al.lead_id = $1
     ORDER BY al.created_at DESC
     LIMIT $2 OFFSET $3`,
    [leadId, limit, offset]
  );

  return {
    logs: result.rows,
    total: parseInt(countResult.rows[0].count),
    page,
    limit,
  };
};

module.exports = { logActivity, getActivityLogs, LOG_ACTIONS };
