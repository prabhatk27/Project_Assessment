const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const jobsRoutes = require('./routes/jobsRoutes');
const candidatesRoutes = require('./routes/candidatesRoutes');
const { checkScorerHealth } = require('./services/scorerService');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(
  cors({
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);

app.use(express.json({ limit: '1mb' }));

app.get('/health', async (_req, res) => {
  const scorer = await checkScorerHealth();
  res.json({
    status: 'ok',
    service: 'hirelens-api',
    scorer,
  });
});

app.use('/api/jobs', jobsRoutes);
app.use('/api/candidates', candidatesRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

app.use(errorHandler);

module.exports = app;
