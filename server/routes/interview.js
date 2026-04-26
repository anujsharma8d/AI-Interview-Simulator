const express = require('express');
const {
  startInterview,
  getQuestion,
  evaluateAnswer,
  getInterview,
  abandonInterview,
  resetInterview,
  fixQuestionNumbering,
} = require('../controllers/interviewController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All interview routes require authentication
router.use(protect);

router.post('/start', startInterview);
router.post('/question', getQuestion);
router.post('/evaluate', evaluateAnswer);
router.get('/:id', getInterview);
router.patch('/:id/abandon', abandonInterview);
router.patch('/:id/reset', resetInterview);
router.patch('/:id/fix-numbering', fixQuestionNumbering);

module.exports = router;
