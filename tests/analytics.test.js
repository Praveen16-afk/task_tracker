const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server/app');
const User = require('../server/models/User');
const Category = require('../server/models/Category');
const Task = require('../server/models/Task');

const testDbUri = 'mongodb://localhost:27017/student-task-tracker-test';

let token;
let userId;
let categoryId;

beforeAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  await mongoose.connect(testDbUri);

  await Promise.all([
    User.deleteMany(),
    Category.deleteMany(),
    Task.deleteMany(),
  ]);

  const userRes = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'analyststudent',
      email: 'analyststudent@example.com',
      password: 'Password123',
    });
  token = userRes.body.token;
  userId = userRes.body.user.id;

  const cat = await Category.create({ name: 'Calculus', color: '#6366f1', user: userId });
  categoryId = cat._id;
});

afterAll(async () => {
  await Promise.all([
    User.deleteMany(),
    Category.deleteMany(),
    Task.deleteMany(),
  ]);
  await mongoose.disconnect();
});

describe('Analytics API Endpoint Tests', () => {
  test('GET /api/analytics/dashboard - Should aggregate counts correctly', async () => {
    // Add 1 completed task, 1 pending task, 1 overdue task
    const today = new Date();
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    await Task.create([
      { title: 'T Completed', category: categoryId, status: 'completed', dueDate: today, user: userId },
      { title: 'T Pending', category: categoryId, status: 'pending', dueDate: tomorrow, user: userId },
      { title: 'T Overdue', category: categoryId, status: 'pending', dueDate: yesterday, user: userId },
    ]);

    const res = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.summary.totalTasks).toBe(3);
    expect(res.body.data.summary.completedTasks).toBe(1);
    expect(res.body.data.summary.pendingTasks).toBe(2);
    expect(res.body.data.summary.overdue).toBe(1);
  });
});
