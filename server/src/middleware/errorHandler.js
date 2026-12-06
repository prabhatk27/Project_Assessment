const multer = require('multer');

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File exceeds the 2 MB maximum size limit.' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: 'Too many files uploaded in a single request (max 25).' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: 'Unexpected upload field. Use field name "resumes".' });
    }
    return res.status(400).json({ error: err.message || 'File upload failed.' });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON request body.' });
  }

  const statusCode = Number(err.statusCode) || 500;
  const message =
    statusCode >= 500 && !err.statusCode
      ? 'An unexpected internal server error occurred.'
      : err.message || 'Request failed.';

  if (statusCode >= 500) {
    console.error(`[Server Error ${statusCode}]: ${err.message}`);
  }

  return res.status(statusCode).json({ error: message });
}

module.exports = errorHandler;
