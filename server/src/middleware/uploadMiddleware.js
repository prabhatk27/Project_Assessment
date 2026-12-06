const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/env');

const ALLOWED_EXTENSIONS = new Set(['.txt', '.pdf']);

function ensureUploadDir() {
  if (!fs.existsSync(config.uploadDir)) {
    fs.mkdirSync(config.uploadDir, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadDir();
    cb(null, config.uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    if (!Array.isArray(req.rejectedFiles)) {
      req.rejectedFiles = [];
    }
    req.rejectedFiles.push({
      filename: file.originalname || 'unknown',
      status: 'failed',
      error: `Unsupported file type (${ext || 'unknown'}). Only .txt and .pdf files are allowed.`,
    });
    return cb(null, false);
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxFileSizeBytes,
    files: 25,
  },
});

module.exports = {
  uploadResumesMiddleware: upload.array('resumes', 25),
  ALLOWED_EXTENSIONS,
};
