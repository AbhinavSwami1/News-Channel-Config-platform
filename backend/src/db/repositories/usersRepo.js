const { pool } = require('../index');
const { v4: uuidv4 } = require('uuid');

async function createUser({ username, password_hash, is_admin = 0 }) {
  const id = uuidv4();
  const res = await pool.query(`
    INSERT INTO users (id, username, password_hash, is_admin)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `, [id, username, password_hash, is_admin ? 1 : 0]);
  return res.rows[0] || null;
}

async function getUserById(id) {
  const res = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return res.rows[0] || null;
}

async function getUserByUsername(username) {
  const res = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
  return res.rows[0] || null;
}

async function getAllUsers() {
  const res = await pool.query('SELECT id, username, is_admin, created_at FROM users ORDER BY created_at DESC');
  return res.rows;
}

async function updatePassword(id, password_hash) {
  const res = await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [password_hash, id]);
  return res.rowCount > 0;
}

async function deleteUser(id) {
  const res = await pool.query('DELETE FROM users WHERE id = $1', [id]);
  return res.rowCount > 0;
}

async function countUsers() {
  const res = await pool.query('SELECT COUNT(*) as count FROM users');
  return parseInt(res.rows[0].count, 10);
}

async function countAdmins() {
  const res = await pool.query('SELECT COUNT(*) as count FROM users WHERE is_admin = 1');
  return parseInt(res.rows[0].count, 10);
}

module.exports = {
  createUser,
  getUserById,
  getUserByUsername,
  getAllUsers,
  updatePassword,
  deleteUser,
  countUsers,
  countAdmins
};

