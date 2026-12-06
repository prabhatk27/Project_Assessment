const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: Number(process.env.PORT) || 5000,
  scorerUrl: (process.env.SCORER_URL || 'http://127.0.0.1:8000').replace(/\/+$/, ''),
  scorerTimeoutMs: Number(process.env.SCORER_TIMEOUT_MS) || 10000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  dataFile: path.resolve(__dirname, '../../', process.env.DATA_FILE || './data/db.json'),
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || './tmp/uploads'),
  templatePath: path.resolve(__dirname, '../../templates/shortlist-report.html'),
  maxFileSizeBytes: 2 * 1024 * 1024, // 2 MB per file
};

module.exports = config;
