require('dotenv').config();

module.exports = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  dbPath: process.env.DB_PATH || './data/channels.db',
  uploadsDir: process.env.UPLOADS_DIR || './uploads',
  ytDlpPath: process.env.YT_DLP_PATH || 'yt-dlp',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-this-in-production',
  jwtExpiry: '1d',
  geminiApiKey: process.env.GEMINI_API_KEY || null,
  categories: [
    'Speech',
    'Interview',
    'Special Report',
    'News Bulletin',
    'Discussion Show',
    'Press Conference'
  ],
  minSamplesPerCategory: 2,
  assetTypes: [
    'horizontal_thumbnail_psd',
    'vertical_thumbnail_psd',
    'thumbnail_guidelines',
    'jacket',
    'overlay',
    'motion_graphic',
    'font',
    'other'
  ]
};
