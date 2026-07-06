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

  // Clear collections
  await Promise.all([
    User.deleteMany(),
    Category.deleteMany(),
    Task.deleteMany(),
  ]);

  // Create User
  const userRes = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'taskstudent',
      email: 'taskstudent@example.com',
      password: 'Password123',
    });
  token = userRes.body.token;
  userId = userRes.body.user.id;

  // Create Category
  const cat = new Category({
    name: 'Academic Test',
    color: '#3b82f6',
    user: userId,
  });
  await cat.save();
  categoryId = cat._id.toString();
});

afterAll(async () => {
  await Promise.all([
    User.deleteMany(),
    Category.deleteMany(),
    Task.deleteMany(),
  ]);
  await mongoose.disconnect();
});

beforeEach(async () => {
  await Task.deleteMany();
});

describe('Tasks API CRUD & Query Tests', () => {
  test('POST /api/tasks - Should create a task successfully', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Complete Lab 3',
        description: 'Read the instructions and submit',
        category: categoryId,
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        priority: 'high',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Complete Lab 3');
  });

  test('GET /api/tasks - Should list tasks with pagination', async () => {
    // Insert 3 tasks
    await Task.create([
      { title: 'Task 1', category: categoryId, dueDate: new Date(), user: userId },
      { title: 'Task 2', category: categoryId, dueDate: new Date(), user: userId },
      { title: 'Task 3', category: categoryId, dueDate: new Date(), user: userId },
    ]);

    const res = await request(app)
      .get('/api/tasks?limit=2&page=1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.pagination.totalItems).toBe(3);
  });

  test('PUT /api/tasks/:id - Should update task details', async () => {
    const task = await Task.create({
      title: 'Original Title',
      category: categoryId,
      dueDate: new Date(),
      user: userId,
    });

    const res = await request(app)
      .put(`/api/tasks/${task._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Updated Title',
        category: categoryId,
        dueDate: task.dueDate.toISOString(),
      });

    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Updated Title');
  });

  test('DELETE /api/tasks/:id - Should soft delete task', async () => {
    const task = await Task.create({
      title: 'To Delete',
      category: categoryId,
      dueDate: new Date(),
      user: userId,
    });

    const res = await request(app)
      .delete(`/api/tasks/${task._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const deletedTask = await Task.findById(task._id);
    expect(deletedTask.isDeleted).toBe(true);
  });

  test('POST /api/tasks/bulk - Should bulk mark completed', async () => {
    const t1 = await Task.create({ title: 'T1', category: categoryId, dueDate: new Date(), user: userId });
    const t2 = await Task.create({ title: 'T2', category: categoryId, dueDate: new Date(), user: userId });

    const res = await request(app)
      .post('/api/tasks/bulk')
      .set('Authorization', `Bearer ${token}`)
      .send({
        taskIds: [t1._id, t2._id],
        operation: 'complete',
      });

    expect(res.status).toBe(200);
    expect(res.body.modifiedCount).toBe(2);

    const tasks = await Task.find({ _id: { $in: [t1._id, t2._id] } });
    expect(tasks[0].status).toBe('completed');
    expect(tasks[1].status).toBe('completed');
  });
});
