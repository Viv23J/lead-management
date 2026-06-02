const db = require('../db');
const logger = require('../utils/logger');

/**
 * Round-robin assignment using a persistent counter table.
 * Uses SELECT FOR UPDATE to handle concurrency safely.
 */
const assignAgentRoundRobin = async (client) => {
  // Get all active agents ordered by last_assigned_at ascending (least recently assigned first)
  const agentsResult = await client.query(
    `SELECT u.id, u.name, u.email, COALESCE(aac.lead_count, 0) as lead_count, aac.last_assigned_at
     FROM users u
     LEFT JOIN agent_assignment_counter aac ON u.id = aac.agent_id
     WHERE u.role = 'agent' AND u.is_active = true
     ORDER BY aac.last_assigned_at ASC NULLS FIRST, aac.lead_count ASC
     LIMIT 1
     FOR UPDATE OF aac SKIP LOCKED`
  );

  if (agentsResult.rows.length === 0) {
    return null;
  }

  const agent = agentsResult.rows[0];

  // Update counter
  await client.query(
    `INSERT INTO agent_assignment_counter (agent_id, lead_count, last_assigned_at)
     VALUES ($1, 1, NOW())
     ON CONFLICT (agent_id) DO UPDATE
     SET lead_count = agent_assignment_counter.lead_count + 1,
         last_assigned_at = NOW()`,
    [agent.id]
  );

  return agent;
};

/**
 * Least-loaded assignment — assign to agent with fewest active (non-closed) leads.
 */
const assignAgentLeastLoaded = async (client) => {
  const result = await client.query(
    `SELECT u.id, u.name, u.email,
            COUNT(l.id) FILTER (WHERE l.status NOT IN ('won', 'lost')) as active_leads
     FROM users u
     LEFT JOIN leads l ON l.assigned_to = u.id
     WHERE u.role = 'agent' AND u.is_active = true
     GROUP BY u.id, u.name, u.email
     ORDER BY active_leads ASC
     LIMIT 1`
  );

  if (result.rows.length === 0) return null;
  return result.rows[0];
};

/**
 * Main auto-assignment function.
 * Strategy: 'round_robin' (default) or 'least_loaded'
 */
const autoAssignAgent = async (strategy = 'round_robin') => {
  const dbModule = require('../db');
  const client = await dbModule.getClient();
  try {
    await client.query('BEGIN');
    let agent;
    if (strategy === 'least_loaded') {
      agent = await assignAgentLeastLoaded(client);
    } else {
      agent = await assignAgentRoundRobin(client);
    }
    await client.query('COMMIT');
    return agent;
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Auto-assignment failed:', err);
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { autoAssignAgent };
