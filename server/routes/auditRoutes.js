const express = require('express');
const router = express.Router();
const { getMyLogs, getAllLogs } = require('../controllers/auditController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/my-logs', getMyLogs);
router.get('/all', authorize('admin'), getAllLogs); // Admin only to view all logs

module.exports = router;
