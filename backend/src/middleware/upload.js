const multer = require('multer');

const storage = multer.memoryStorage();

// 200MB limit - PSDs and motion graphics can be large
const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 }
});

module.exports = upload;

