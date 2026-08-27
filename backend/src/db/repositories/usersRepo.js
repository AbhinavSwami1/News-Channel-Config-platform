const { db } = require('../index');
const { v4: uuidv4 } = require('uuid');

function createUser({ username, password_hash, is_admin = 0 }) {
  const id = uuidv4();
  db.prepare(`
    INSERT INTO users (id, username, password_hash, is_admin)
    VALUES (@id, @username, @password_hash, @is_admin)
  `).run({ id, username, password_hash, is_admin: is_admin ? 1 : 0 });
  return getUserById(id);
}

function getUserById(id) {
  return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id);
}

function getUserByUsername(username) {
  return db.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
}

function getAllUsers() {
  return db.prepare(`SELECT id, username, is_admin, created_at FROM users ORDER BY created_at DESC`).all();
}

function updatePassword(id, password_hash) {
  const result = db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(password_hash, id);
  return result.changes > 0;
}

function deleteUser(id) {
  const result = db.prepare(`DELETE FROM users WHERE id = ?`).run(id);
  return result.changes > 0;
}

function countUsers() {
  return db.prepare(`SELECT COUNT(*) as count FROM users`).get().count;
}

function countAdmins() {
  return db.prepare(`SELECT COUNT(*) as count FROM users WHERE is_admin = 1`).get().count;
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
