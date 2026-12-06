const fs = require('fs');
const path = require('path');
const config = require('./config/env');
const app = require('./app');

// Ensure data directory and upload directory exist on startup
fs.mkdirSync(path.dirname(config.dataFile), { recursive: true });
fs.mkdirSync(config.uploadDir, { recursive: true });

app.listen(config.port, () => {
  console.log(`HireLens API listening on http://localhost:${config.port}`);
  console.log(`Scorer URL configured as ${config.scorerUrl}`);
});
