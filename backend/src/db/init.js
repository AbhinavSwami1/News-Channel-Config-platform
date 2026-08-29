const { initSchema } = require('./index');
const { runMigrations } = require('./runMigrations');

async function main() {
  await initSchema();
  await runMigrations();
  console.log('[db] done.');
  process.exit(0);
}

main().catch(err => {
  console.error('[db] init error:', err);
  process.exit(1);
});