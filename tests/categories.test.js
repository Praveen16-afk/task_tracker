const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server/app');
const User = require('../server/models/User');
const Category = require('../server/models/Category');
const Task = require('../server/models/Task');

const testDbUri = 'mongodb://localhost:27017/student-task-tracker-test';

let token;
let userId;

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
      username: 'catstudent',
      email: 'catstudent@example.com',
      password: 'Password123',
    });
  token = userRes.body.token;
  userId = userRes.body.user.id;
});

afterAll(async () => {
  await Promise.all([
    User.deleteMany(),
    Category.deleteMany(),
    Task.deleteMany(),
  ]);
  await mongoose.disconnect();
});

describe('Categories API Endpoint Tests', () => {
  test('POST /api/categories - Should create a user category', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Math 101',
        color: '#10b981',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Math 101');
  });

  test('GET /api/categories - Should retrieve user and system categories', async () => {
    // Add a system category
    await Category.create({ name: 'System Core', color: '#000', isSystem: true });

    const res = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.some((c) => c.isSystem)).toBe(true);
    expect(res.body.data.some((c) => c.name === 'Math 101')).toBe(true);
  });

  test('DELETE /api/categories/:id - Should delete category and soft delete linked tasks', async () => {
    const cat = await Category.create({ name: 'Shortlived', color: '#ff0000', user: userId });
    const task = await Task.create({
      title: 'Lab Task',
      category: cat._id,
      dueDate: new Date(),
      user: userId,
    });

    const res = await request(app)
      .delete(`/api/categories/${cat._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify category deleted
    const checkCat = await Category.findById(cat._id);
    expect(checkCat).toBeNull();

    // Verify task soft-deleted
    const checkTask = await Task.findById(task._id);
    expect(checkTask.isDeleted).toBe(true);
  });
});
