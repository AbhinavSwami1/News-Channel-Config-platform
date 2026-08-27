const { db } = require('../index');
const { v4: uuidv4 } = require('uuid');

function addCategoryToClient(clientId, categoryName) {
  const id = uuidv4();
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO client_categories (id, client_id, category_name)
    VALUES (@id, @client_id, @category_name)
  `);
  stmt.run({ id, client_id: clientId, category_name: categoryName });

  return db.prepare(`
    SELECT * FROM client_categories WHERE client_id = ? AND category_name = ?
  `).get(clientId, categoryName);
}

function getCategoriesForClient(clientId) {
  return db.prepare(`
    SELECT * FROM client_categories WHERE client_id = ? ORDER BY created_at ASC
  `).all(clientId);
}

function getCategoryById(categoryId) {
  return db.prepare(`SELECT * FROM client_categories WHERE id = ?`).get(categoryId);
}

function removeCategory(categoryId) {
  const result = db.prepare(`DELETE FROM client_categories WHERE id = ?`).run(categoryId);
  return result.changes > 0;
}

module.exports = {
  addCategoryToClient,
  getCategoriesForClient,
  getCategoryById,
  removeCategory
};
