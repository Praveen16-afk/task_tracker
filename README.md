# Student Task & Assignment Tracker

A complete, production-ready, fully modular, and secure Student Task & Assignment Tracker web application. Designed for students to manage academic workloads, track deadlines, analyze productivity, and organize tasks with custom categories, notifications, and reminders.

---

## 🚀 Key Features

- **Authentication & RBAC**: Secure JWT-based auth, refresh tokens, bcrypt password hashing, and role authorization (Student vs. Administrator).
- **Task Management**: Full CRUD, status toggling, pagination, filtering, text search, sorting, and bulk operations.
- **Category Module**: Color-coded category CRUD with automatic soft-deleting task cascades.
- **Dynamic Dashboard**: Personalized user greetings, real-time KPI counts, upcoming deadlines table, visual workload calendar, category focus graphs, and weekly target progress.
- **Scheduler & Reminders**: Background poller checking due tasks and scheduling alerts.
- **Mock Email Service**: Simulates email dispatch logs for alarms and password resets.
- **Admin Console**: User list modifications, system-wide metrics, and audit log queries.
- **Security Protocols**: Helmet headers, CORS, API rate limiting, MongoDB injection protection, and XSS sanitizations.

---

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3 (Light/Dark themes), Vanilla JavaScript (ES6+), Fetch API, Chart.js (CDN). No frameworks or UI libraries.
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB with Mongoose ODM.
- **DevOps**: Docker, Docker Compose.
- **Testing**: Jest, Supertest.

---

## 📁 Folder Structure

```
IBM_GENAI_SE/
├── client/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── theme.js
│   │   ├── router.js
│   │   ├── dashboard.js
│   │   ├── tasks.js
│   │   ├── categories.js
│   │   ├── notifications.js
│   │   ├── profile.js
│   │   └── settings.js
│   ├── views/
│   │   ├── dashboard.html
│   │   ├── tasks.html
│   │   └── ...
│   ├── index.html
│   ├── login.html
│   └── register.html
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── ...
│   ├── database/
│   │   └── seeds.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── ...
│   ├── models/
│   │   ├── User.js
│   │   └── ...
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── ...
│   ├── services/
│   │   ├── emailService.js
│   │   └── ...
│   └── app.js
├── tests/
│   ├── auth.test.js
│   └── ...
├── docs/
│   ├── API_DOCUMENTATION.md
│   └── ...
├── scripts/
│   └── generate_report.js
├── Dockerfile
├── docker-compose.yml
├── .env
├── package.json
└── README.md
```

---

## 📋 Installation & Running Guide

### Prerequisites
- Node.js (v18+)
- MongoDB (running locally at `mongodb://localhost:27017` or Atlas URI)
- Alternatively, Docker and Docker Compose

### Local Execution (No Docker)
1. **Clone & Setup**:
   Extract project and navigate to folder.
2. **Environment Variables**:
   Copy `.env.example` to `.env` and verify credentials.
   ```bash
   cp .env.example .env
   ```
3. **Install Dependencies**:
   ```bash
   npm install
   ```
4. **Seed Database**:
   Seed mock categories, student (`alex`), admin (`admin`), and upcoming task entries.
   ```bash
   npm run seed
   ```
5. **Start Server**:
   ```bash
   npm run dev
   ```
6. **Navigate**: Open [http://localhost:5000](http://localhost:5000) in your browser.
   - Student Credentials: `alex@example.com` / `Password123`
   - Admin Credentials: `admin@example.com` / `Password123`

### Run using Docker Compose
```bash
docker-compose up --build
```
This starts both the MongoDB container and Node application. Seed script can be run inside the container if needed.

---

## 🧪 Testing Guidelines
Run automated unit, integration, and security checks using Jest:
```bash
# Run tests
npm run test

# Run tests and output coverage reports
npm run test:coverage
```

---

## 📊 Documentation & Project Report
Comprehensive REST API documentation is available in `docs/API_DOCUMENTATION.md`.
To compile the official Software Engineering Project Report in PDF and Word DOCX formats, run:
```bash
npm run generate-report
```
The files will be created in `docs/Report.pdf` and `docs/Report.docx` containing architectural blueprints, class diagrams, database schemas, ER diagrams, test summaries, and project abstracts.
