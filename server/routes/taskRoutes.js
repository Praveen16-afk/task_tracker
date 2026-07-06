const express = require('express');
const router = express.Router();
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  toggleTaskStatus,
  bulkOperations,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');
const { validateTask } = require('../middleware/validationMiddleware');

router.use(protect); // Secure all task routes

router.route('/')
  .get(getTasks)
  .post(validateTask, createTask);

router.post('/bulk', bulkOperations);

router.route('/:id')
  .get(getTask)
  .put(validateTask, updateTask)
  .delete(deleteTask);

router.patch('/:id/toggle-status', toggleTaskStatus);

module.exports = router;
