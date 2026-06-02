const bcrypt = require('bcryptjs');
const db = require('../db');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getRefreshTokenExpiry,
} = require('../utils/jwt');
const { sendWelcomeEmail } = require('../utils/email');
const logger = require('../utils/logger');

const register = async ({ name, email, password, role }) => {
  // Check if user already exists
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash, role || 'agent']
  );

  const user = result.rows[0];

  // If agent, add to assignment counter
  if (user.role === 'agent') {
    await db.query(
      `INSERT INTO agent_assignment_counter (agent_id, lead_count)
       VALUES ($1, 0) ON CONFLICT (agent_id) DO NOTHING`,
      [user.id]
    );
  }

  // Send welcome email (non-blocking)
  sendWelcomeEmail({ email: user.email, name: user.name, role: user.role }).catch((e) =>
    logger.error('Welcome email failed:', e)
  );

  const accessToken = generateAccessToken({ userId: user.id, role: user.role });
  const refreshToken = generateRefreshToken({ userId: user.id });

  await db.query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
    [user.id, refreshToken, getRefreshTokenExpiry()]
  );

  return { user, accessToken, refreshToken };
};

const login = async ({ email, password }) => {
  const result = await db.query(
    'SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = $1',
    [email]
  );

  if (result.rows.length === 0) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const user = result.rows[0];

  if (!user.is_active) {
    const err = new Error('Account deactivated. Contact admin.');
    err.statusCode = 403;
    throw err;
  }

  const passwordMatch = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatch) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const accessToken = generateAccessToken({ userId: user.id, role: user.role });
  const refreshToken = generateRefreshToken({ userId: user.id });

  await db.query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
    [user.id, refreshToken, getRefreshTokenExpiry()]
  );

  const { password_hash, ...safeUser } = user;
  return { user: safeUser, accessToken, refreshToken };
};

const refreshToken = async (token) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    const err = new Error('Invalid or expired refresh token');
    err.statusCode = 401;
    throw err;
  }

  const stored = await db.query(
    `SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()`,
    [token]
  );
  if (stored.rows.length === 0) {
    const err = new Error('Refresh token not found or expired');
    err.statusCode = 401;
    throw err;
  }

  const userResult = await db.query(
    'SELECT id, role FROM users WHERE id = $1 AND is_active = true',
    [decoded.userId]
  );
  if (userResult.rows.length === 0) {
    const err = new Error('User not found');
    err.statusCode = 401;
    throw err;
  }

  const user = userResult.rows[0];
  const newAccessToken = generateAccessToken({ userId: user.id, role: user.role });
  const newRefreshToken = generateRefreshToken({ userId: user.id });

  // Rotate refresh token
  await db.query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
  await db.query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
    [user.id, newRefreshToken, getRefreshTokenExpiry()]
  );

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

const logout = async (token) => {
  await db.query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
};

const getProfile = async (userId) => {
  const result = await db.query(
    'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = $1',
    [userId]
  );
  return result.rows[0];
};

module.exports = { register, login, refreshToken, logout, getProfile };
