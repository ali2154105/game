// For lawful use only. Do not use for impersonation or phishing.
const os = require('os');
const path = require('path');
const dotenv = require('dotenv');
const { createBackendService } = require('./backend');

dotenv.config();

const dataDir = process.env.DATA_DIR || path.join(os.homedir(), 'AppData', 'Roaming', 'LawfulAnalyticsDesktop', 'data');
const port = Number(process.env.PORT || 3010);

const service = createBackendService({ dataDir, defaultPort: port });

service.start(port)
  .then((status) => {
    console.log(`Analytics backend running on http://127.0.0.1:${status.port}`);
    console.log(`SQLite DB: ${status.dbPath}`);
  })
  .catch((error) => {
    console.error('Failed to start backend:', error);
    process.exit(1);
  });

process.on('SIGINT', async () => {
  await service.shutdown();
  process.exit(0);
});
