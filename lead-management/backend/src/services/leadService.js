const db = require('../db');
const { autoAssignAgent } = require('./assignmentService');
const { logActivity, LOG_ACTIONS } = require('./activityService');
const { sendLeadAssignmentEmail } = require('../utils/email');
const logger = require('../utils/logger');

const createLead = async ({ name, email, phone, source, status, notes, createdBy }) => {
  // Auto-assign to an agent
  const assignedAgent = await autoAssignAgent('round_robin');

  const result = await db.query(
    `INSERT INTO leads (name, email, phone, source, status, notes, assigned_to, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [name, email, phone, source, status || 'new', notes, assignedAgent?.id || null, createdBy]
  );

  const lead = result.rows[0];

  // Log creation
  await logActivity({
    leadId: lead.id,
    userId: createdBy,
    action: LOG_ACTIONS.LEAD_CREATED,
    description: `Lead "${lead.name}" created`,
    metadata: { source: lead.source, status: lead.status },
  });

  // Log assignment
  if (assignedAgent) {
    await logActivity({
      leadId: lead.id,
      userId: createdBy,
      action: LOG_ACTIONS.LEAD_ASSIGNED,
      description: `Lead assigned to agent ${assignedAgent.name}`,
      metadata: { agent_id: assignedAgent.id, agent_name: assignedAgent.name },
    });

    // Send email (non-blocking)
    sendLeadAssignmentEmail({
      agentEmail: assignedAgent.email,
      agentName: assignedAgent.name,
      leadName: lead.name,
      leadId: lead.id,
    }).catch((e) => logger.error('Assignment email failed:', e));
  }

  return { ...lead, assigned_agent: assignedAgent };
};

const getLeads = async ({
  page = 1,
  limit = 10,
  search = '',
  status,
  source,
  sortBy = 'created_at',
  sortOrder = 'DESC',
  userId,
  userRole,
}) => {
  const offset = (page - 1) * limit;
  const conditions = [];
  const params = [];
  let paramIndex = 1;

  // Role-based filtering: agents see only their leads
  if (userRole === 'agent') {
    conditions.push(`l.assigned_to = $${paramIndex++}`);
    params.push(userId);
  }

  if (search) {
    conditions.push(
      `(l.name ILIKE $${paramIndex} OR l.email ILIKE $${paramIndex} OR l.phone ILIKE $${paramIndex})`
    );
    params.push(`%${search}%`);
    paramIndex++;
  }

  if (status) {
    conditions.push(`l.status = $${paramIndex++}`);
    params.push(status);
  }

  if (source) {
    conditions.push(`l.source = $${paramIndex++}`);
    params.push(source);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const allowedSortFields = ['created_at', 'name', 'status', 'source', 'updated_at'];
  const safeSort = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
  const safeOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const countResult = await db.query(
    `SELECT COUNT(*) FROM leads l ${whereClause}`,
    params
  );

  const result = await db.query(
    `SELECT l.*,
            u.name as assigned_agent_name,
            u.email as assigned_agent_email,
            cb.name as created_by_name
     FROM leads l
     LEFT JOIN users u ON l.assigned_to = u.id
     LEFT JOIN users cb ON l.created_by = cb.id
     ${whereClause}
     ORDER BY l.${safeSort} ${safeOrder}
     LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
    [...params, limit, offset]
  );

  return {
    leads: result.rows,
    total: parseInt(countResult.rows[0].count),
    page: parseInt(page),
    limit: parseInt(limit),
  };
};

const getLeadById = async (id, userId, userRole) => {
  const result = await db.query(
    `SELECT l.*,
            u.name as assigned_agent_name,
            u.email as assigned_agent_email,
            cb.name as created_by_name
     FROM leads l
     LEFT JOIN users u ON l.assigned_to = u.id
     LEFT JOIN users cb ON l.created_by = cb.id
     WHERE l.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    const err = new Error('Lead not found');
    err.statusCode = 404;
    throw err;
  }

  const lead = result.rows[0];

  // Agents can only see their own leads
  if (userRole === 'agent' && lead.assigned_to !== userId) {
    const err = new Error('Access denied');
    err.statusCode = 403;
    throw err;
  }

  return lead;
};

const updateLead = async (id, updates, userId, userRole) => {
  // Check lead exists and user has access
  const existing = await getLeadById(id, userId, userRole);

  const { name, email, phone, source, status, notes } = updates;
  const prevStatus = existing.status;

  const result = await db.query(
    `UPDATE leads SET
       name = COALESCE($1, name),
       email = COALESCE($2, email),
       phone = COALESCE($3, phone),
       source = COALESCE($4, source),
       status = COALESCE($5, status),
       notes = COALESCE($6, notes)
     WHERE id = $7
     RETURNING *`,
    [name, email, phone, source, status, notes, id]
  );

  const updated = result.rows[0];

  await logActivity({
    leadId: id,
    userId,
    action: LOG_ACTIONS.LEAD_UPDATED,
    description: `Lead "${updated.name}" updated`,
    metadata: { changes: updates },
  });

  if (status && status !== prevStatus) {
    await logActivity({
      leadId: id,
      userId,
      action: LOG_ACTIONS.STATUS_CHANGED,
      description: `Status changed from "${prevStatus}" to "${status}"`,
      metadata: { from: prevStatus, to: status },
    });
  }

  return updated;
};

const deleteLead = async (id, userId, userRole) => {
  await getLeadById(id, userId, userRole); // access check

  await db.query('DELETE FROM leads WHERE id = $1', [id]);

  await logActivity({
    leadId: id,
    userId,
    action: LOG_ACTIONS.LEAD_DELETED,
    description: `Lead deleted`,
    metadata: {},
  });
};

const reassignLead = async (leadId, agentId, requesterId) => {
  // Verify agent exists
  const agentResult = await db.query(
    "SELECT id, name, email FROM users WHERE id = $1 AND role = 'agent' AND is_active = true",
    [agentId]
  );
  if (agentResult.rows.length === 0) {
    const err = new Error('Agent not found or not active');
    err.statusCode = 404;
    throw err;
  }

  const agent = agentResult.rows[0];

  const result = await db.query(
    'UPDATE leads SET assigned_to = $1 WHERE id = $2 RETURNING *',
    [agentId, leadId]
  );

  if (result.rows.length === 0) {
    const err = new Error('Lead not found');
    err.statusCode = 404;
    throw err;
  }

  await logActivity({
    leadId,
    userId: requesterId,
    action: LOG_ACTIONS.LEAD_ASSIGNED,
    description: `Lead manually reassigned to agent ${agent.name}`,
    metadata: { agent_id: agent.id, agent_name: agent.name },
  });

  // Update assignment counter
  await db.query(
    `INSERT INTO agent_assignment_counter (agent_id, lead_count, last_assigned_at)
     VALUES ($1, 1, NOW())
     ON CONFLICT (agent_id) DO UPDATE
     SET lead_count = agent_assignment_counter.lead_count + 1, last_assigned_at = NOW()`,
    [agentId]
  );

  sendLeadAssignmentEmail({
    agentEmail: agent.email,
    agentName: agent.name,
    leadName: result.rows[0].name,
    leadId,
  }).catch((e) => logger.error('Reassignment email failed:', e));

  return result.rows[0];
};

module.exports = { createLead, getLeads, getLeadById, updateLead, deleteLead, reassignLead };
