const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server/app');
const User = require('../server/models/User');
const AuditLog = require('../server/models/AuditLog');

const testDbUri = 'mongodb://localhost:27017/student-task-tracker-test';

let adminToken;
let studentToken;
let studentId;

beforeAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  await mongoose.connect(testDbUri);

  await Promise.all([
    User.deleteMany(),
    AuditLog.deleteMany(),
  ]);

  // Create Admin
  const adminRes = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'adminuser',
      email: 'adminuser@example.com',
      password: 'Password123',
      role: 'admin',
    });
  adminToken = adminRes.body.token;

  // Create Student
  const studentRes = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'studentuser',
      email: 'studentuser@example.com',
      password: 'Password123',
      role: 'student',
    });
  studentToken = studentRes.body.token;
  studentId = studentRes.body.user.id;
});

afterAll(async () => {
  await Promise.all([
    User.deleteMany(),
    AuditLog.deleteMany(),
  ]);
  await mongoose.disconnect();
});

describe('Admin APIs & Access Control Tests', () => {
  test('GET /api/admin/users - Should succeed for admin user', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test('GET /api/admin/users - Should fail for student user (RBAC)', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('PUT /api/admin/users/:id - Should update user role (Admin only)', async () => {
    const res = await request(app)
      .put(`/api/admin/users/${studentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'admin' });

    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('admin');
  });
});
