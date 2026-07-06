const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getWeeklyReport,
  getMonthlyReport,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect); // Secure all analytics routes

router.get('/dashboard', getDashboardStats);
router.get('/weekly', getWeeklyReport);
router.get('/monthly', getMonthlyReport);

module.exports = router;
