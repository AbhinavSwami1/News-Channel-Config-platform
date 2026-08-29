const express = require('express');
const cors = require('cors');
const config = require('./config');
const { initSchema } = require('./db');
const { runMigrations } = require('./db/runMigrations');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', env: config.nodeEnv, time: new Date().toISOString() });
});

app.get('/api/config', (req, res) => {
  res.json({
    categories: config.categories,
    minSamplesPerCategory: config.minSamplesPerCategory,
    assetTypes: config.assetTypes
  });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/clients', require('./routes/clients'));
app.use('/api/clients', require('./routes/categories'));
app.use('/api/clients', require('./routes/metadataRequirements'));
app.use('/api/clients', require('./routes/assets'));
app.use('/api/clients', require('./routes/completionStatus'));
app.use('/api/clients', require('./routes/export'));
app.use('/api/clients', require('./routes/autoSuggest'));
app.use('/api/clients', require('./routes/activityLog'));
app.use('/api/categories', require('./routes/samples'));
app.use('/api/reference-samples', require('./routes/referenceSamples'));
app.use('/api/channel-scan', require('./routes/channelScan'));
app.use('/api/activity', require('./routes/activityFeed'));

app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    await initSchema();
    await runMigrations();
  } catch (err) {
    console.error('[db] Initialization error:', err);
  }

  app.listen(config.port, () => {
    console.log(`[server] running on http://localhost:${config.port} (${config.nodeEnv})`);
  });
}

startServer();

