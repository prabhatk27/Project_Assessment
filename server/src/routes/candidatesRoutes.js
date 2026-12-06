const express = require('express');
const { updateCandidate } = require('../controllers/candidatesController');

const router = express.Router();

router.patch('/:id', updateCandidate);

module.exports = router;
