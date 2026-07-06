const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Category = require('../models/Category');
const Task = require('../models/Task');
const UserPreference = require('../models/UserPreference');
const Notification = require('../models/Notification');
const Reminder = require('../models/Reminder');
const AuditLog = require('../models/AuditLog');

// Load environment variables
dotenv.config();

const categoriesData = [
  { name: 'Assignments', color: '#6366f1', isSystem: true }, // Indigo
  { name: 'Exams', color: '#ef4444', isSystem: true },        // Red
  { name: 'Projects', color: '#f59e0b', isSystem: true },     // Amber
  { name: 'Personal', color: '#10b981', isSystem: true },     // Emerald
];

const seedDB = async () => {
  try {
    // Connect to database
    console.log('Connecting to database for seeding...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/student-task-tracker');
    console.log('Connected to MongoDB.');

    // Clear existing data
    console.log('Clearing database collections...');
    await Promise.all([
      User.deleteMany(),
      Category.deleteMany(),
      Task.deleteMany(),
      UserPreference.deleteMany(),
      Notification.deleteMany(),
      Reminder.deleteMany(),
      AuditLog.deleteMany(),
    ]);
    console.log('Database collections cleared.');

    // Insert categories
    console.log('Seeding system categories...');
    const createdCategories = await Category.insertMany(categoriesData);
    console.log(`Seeded ${createdCategories.length} categories.`);

    const assignmentCat = createdCategories.find((c) => c.name === 'Assignments');
    const examCat = createdCategories.find((c) => c.name === 'Exams');
    const projectCat = createdCategories.find((c) => c.name === 'Projects');
    const personalCat = createdCategories.find((c) => c.name === 'Personal');

    // Create demo users
    console.log('Seeding users...');
    
    // Student Alex (password: alex123)
    const alex = new User({
      username: 'alex',
      email: 'alex@example.com',
      password: 'Password123', // Must satisfy complexity (both letter and number)
      role: 'student',
    });
    await alex.save();

    // Admin (password: admin123)
    const admin = new User({
      username: 'admin',
      email: 'admin@example.com',
      password: 'Password123',
      role: 'admin',
    });
    await admin.save();
    console.log('Seeded users: student (alex), admin (admin).');

    // User preferences
    console.log('Seeding user preferences...');
    await UserPreference.create([
      {
        user: alex._id,
        theme: 'light',
        emailNotificationsEnabled: true,
        browserNotificationsEnabled: true,
      },
      {
        user: admin._id,
        theme: 'dark',
        emailNotificationsEnabled: true,
        browserNotificationsEnabled: true,
      },
    ]);

    // Welcome Notifications
    console.log('Seeding welcome notifications...');
    await Notification.create([
      {
        user: alex._id,
        message: 'Welcome to Student Task Tracker, alex! Explore your dashboard to organize your schedule.',
        type: 'system',
      },
      {
        user: admin._id,
        message: 'Admin console active. You have full access to User Management and System Audit Logs.',
        type: 'system',
      },
    ]);

    // Seed tasks for student Alex
    console.log('Seeding tasks for student alex...');
    const now = new Date();
    
    // Helper to get relative dates
    const getRelativeDate = (days, hours = 0, minutes = 0) => {
      const d = new Date(now);
      d.setDate(d.getDate() + days);
      d.setHours(d.getHours() + hours);
      d.setMinutes(d.getMinutes() + minutes);
      return d;
    };

    const tasksData = [
      {
        title: 'Thermodynamics Lab Report',
        description: 'Complete calculation sections and write discussion on heat transfer rates. Attach PDF charts.',
        category: assignmentCat._id,
        dueDate: getRelativeDate(0, 10), // Due today
        priority: 'high',
        status: 'pending',
        user: alex._id,
      },
      {
        title: 'Calc III Problem Set #4',
        description: 'Solve multi-variable integration problems 1 to 15 on page 240.',
        category: assignmentCat._id,
        dueDate: getRelativeDate(-1), // Overdue by 1 day
        priority: 'medium',
        status: 'pending',
        user: alex._id,
      },
      {
        title: 'History Essay Draft',
        description: 'Draft the post-war reconstruction outline (minimum 1500 words). Use standard bibliography format.',
        category: personalCat._id,
        dueDate: getRelativeDate(2), // Due in 2 days
        priority: 'low',
        status: 'pending',
        user: alex._id,
      },
      {
        title: 'AI Project Proposal',
        description: 'Prepare presentation deck describing neural network application on tabular medical data.',
        category: projectCat._id,
        dueDate: getRelativeDate(4), // Due in 4 days
        priority: 'high',
        status: 'pending',
        user: alex._id,
      },
      {
        title: 'Midterm: Discrete Structures',
        description: 'Review graph theory, truth tables, and proof by induction chapters. Good luck!',
        category: examCat._id,
        dueDate: getRelativeDate(6), // Due in 6 days
        priority: 'high',
        status: 'pending',
        user: alex._id,
      },
      {
        title: 'Chemistry Mid-term Review',
        description: 'Completed textbook review of chapters 5 through 8 focusing on organic compound structures.',
        category: examCat._id,
        dueDate: getRelativeDate(-2), // Completed overdue task
        priority: 'medium',
        status: 'completed',
        user: alex._id,
      },
      {
        title: 'Renew Gym Membership',
        description: 'Monthly payment for the campus sports center to keep active.',
        category: personalCat._id,
        dueDate: getRelativeDate(-4),
        priority: 'low',
        status: 'completed',
        user: alex._id,
      },
      {
        title: 'Physics Lab Report: Optics',
        description: 'Analyze diffraction patterns and calculate refractive index. Finished calibration analysis.',
        category: assignmentCat._id,
        dueDate: getRelativeDate(-3),
        priority: 'high',
        status: 'completed',
        user: alex._id,
      },
    ];

    const seededTasks = await Task.insertMany(tasksData);
    console.log(`Seeded ${seededTasks.length} tasks for student alex.`);

    // Seed automatic reminders for Alex's pending tasks
    console.log('Generating reminders...');
    const ReminderService = require('../services/reminderService');
    for (const t of seededTasks) {
      if (t.status === 'pending') {
        await ReminderService.scheduleRemindersForTask(t);
      }
    }
    console.log('Reminders generated.');

    // Seed audit logs
    console.log('Seeding initial audit logs...');
    await AuditLog.create([
      {
        user: alex._id,
        action: 'USER_REGISTER',
        details: { username: 'alex', email: 'alex@example.com', role: 'student' },
        ipAddress: '127.0.0.1',
        userAgent: 'Seeding Script',
      },
      {
        user: admin._id,
        action: 'USER_REGISTER',
        details: { username: 'admin', email: 'admin@example.com', role: 'admin' },
        ipAddress: '127.0.0.1',
        userAgent: 'Seeding Script',
      },
    ]);

    console.log('Database successfully seeded!');
    process.exit(0);
  } catch (error) {
    console.error(`Database seeding failed: ${error.message}`);
    process.exit(1);
  }
};

seedDB();
