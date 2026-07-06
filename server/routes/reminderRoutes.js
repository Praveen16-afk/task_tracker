const express = require('express');
const router = express.Router();
const {
  getReminders,
  createReminder,
  deleteReminder,
} = require('../controllers/reminderController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect); // Secure all reminder routes

router.route('/')
  .get(getReminders)
  .post(createReminder);

router.route('/:id')
  .delete(deleteReminder);

module.exports = router;
