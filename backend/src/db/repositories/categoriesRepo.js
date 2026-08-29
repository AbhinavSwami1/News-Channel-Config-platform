const { pool } = require('../index');
const { v4: uuidv4 } = require('uuid');

async function addCategoryToClient(clientId, categoryName) {
  const id = uuidv4();
  await pool.query(`
    INSERT INTO client_categories (id, client_id, category_name)
    VALUES ($1, $2, $3)
    ON CONFLICT (client_id, category_name) DO NOTHING
  `, [id, clientId, categoryName]);

  const res = await pool.query(`
    SELECT * FROM client_categories WHERE client_id = $1 AND category_name = $2
  `, [clientId, categoryName]);

  return res.rows[0] || null;
}

async function getCategoriesForClient(clientId) {
  const res = await pool.query(`
    SELECT * FROM client_categories WHERE client_id = $1 ORDER BY created_at ASC
  `, [clientId]);
  return res.rows;
}

async function getCategoryById(categoryId) {
  const res = await pool.query('SELECT * FROM client_categories WHERE id = $1', [categoryId]);
  return res.rows[0] || null;
}

async function removeCategory(categoryId) {
  const res = await pool.query('DELETE FROM client_categories WHERE id = $1', [categoryId]);
  return res.rowCount > 0;
}

module.exports = {
  addCategoryToClient,
  getCategoriesForClient,
  getCategoryById,
  removeCategory
};

