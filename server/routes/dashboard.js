const express = require('express');
const { getStats, getInterviews, getLeaderboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/stats', getStats);
router.get('/interviews', getInterviews);
router.get('/leaderboard', getLeaderboard);

module.exports = router;
