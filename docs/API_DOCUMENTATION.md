# Student Task & Assignment Tracker - REST API Reference

All requests and responses use the application JSON format. Standard API routes are prefixed with `/api`.

---

## 🔐 Authentication APIs

### 1. Register User
- **Route**: `POST /api/auth/register`
- **Access**: Public
- **Request Body**:
  ```json
  {
    "username": "alex",
    "email": "alex@example.com",
    "password": "Password123"
  }
  ```
- **Responses**:
  - `201 Created`: Returns user object and JWT access + refresh tokens.
  - `400 Bad Request`: Email/username already exists or validation error.

### 2. Login User
- **Route**: `POST /api/auth/login`
- **Access**: Public
- **Request Body**:
  ```json
  {
    "email": "alex@example.com",
    "password": "Password123"
  }
  ```
- **Responses**:
  - `200 OK`: Sets JWT cookie, returns tokens and user object.
  - `401 Unauthorized`: Invalid credentials.

### 3. Refresh Access Token
- **Route**: `POST /api/auth/refresh`
- **Access**: Public
- **Request Body**:
  ```json
  {
    "refreshToken": "string"
  }
  ```
- **Responses**:
  - `200 OK`: Returns new JWT access token.
  - `401 Unauthorized`: Invalid or expired refresh token.

### 4. Update Preferences
- **Route**: `PUT /api/auth/preferences`
- **Access**: Private (Authenticated user)
- **Request Body**:
  ```json
  {
    "theme": "dark",
    "emailNotificationsEnabled": true,
    "browserNotificationsEnabled": false
  }
  ```
- **Responses**:
  - `200 OK`: User preference updated.

---

## 📝 Task APIs

### 1. Get Tasks (Filter, Search, Sort & Paginate)
- **Route**: `GET /api/tasks`
- **Access**: Private
- **Query Parameters**:
  - `page`: Page index (default 1).
  - `limit`: Items per page (default 10).
  - `search`: Keyword string.
  - `status`: Filter by status (`pending` or `completed`).
  - `priority`: Filter by priority (`low`, `medium`, or `high`).
  - `category`: Filter by Category Object ID.
  - `sortBy`: Sort field (`dueDate`, `priority`, `title`, `createdAt`).
  - `order`: Sort order (`asc` or `desc`).
- **Response**:
  - `200 OK`: Returns a list of tasks with pagination metadata.

### 2. Create Task
- **Route**: `POST /api/tasks`
- **Access**: Private
- **Request Body**:
  ```json
  {
    "title": "Solve calculus worksheet",
    "description": "Integration problems 1-10",
    "category": "645a278bc902c34d8ef7321e",
    "dueDate": "2026-06-30T10:00:00.000Z",
    "priority": "high"
  }
  ```
- **Response**:
  - `201 Created`: Returns the saved task and triggers reminder scheduling.

### 3. Update Task
- **Route**: `PUT /api/tasks/:id`
- **Access**: Private
- **Request Body**: (Allows partial updates)
- **Response**:
  - `200 OK`: Returns modified task.

### 4. Delete Task (Soft Delete)
- **Route**: `DELETE /api/tasks/:id`
- **Access**: Private
- **Response**:
  - `200 OK`: Sets `isDeleted: true` and purges unsent reminders.

### 5. Bulk Operations
- **Route**: `POST /api/tasks/bulk`
- **Access**: Private
- **Request Body**:
  ```json
  {
    "taskIds": ["645a...1", "645a...2"],
    "operation": "complete",
    "targetCategory": null
  }
  ```
- **Operations**: `complete`, `incomplete`, `delete`, `change_category`.

---

## 🏷️ Category APIs

### 1. Get Categories
- **Route**: `GET /api/categories`
- **Access**: Private
- **Response**:
  - `200 OK`: Returns list of all system categories and user-specific custom categories.

### 2. Create Category
- **Route**: `POST /api/categories`
- **Access**: Private
- **Request Body**:
  ```json
  {
    "name": "Maths Lab",
    "color": "#10b981"
  }
  ```

---

## 📈 Analytics APIs

### 1. Dashboard Statistics
- **Route**: `GET /api/analytics/dashboard`
- **Access**: Private
- **Response**:
  - `200 OK`: Returns stats metrics counts, upcoming deadlines, and category concentration splits.

### 2. Weekly Productivity
- **Route**: `GET /api/analytics/weekly`
- **Access**: Private
- **Response**:
  - `200 OK`: Returns task completions count grouped by day of week.

---

## 🛡️ Admin & Audit APIs

### 1. System overall stats (Admin only)
- **Route**: `GET /api/admin/stats`
- **Access**: Private/Admin

### 2. User role updates (Admin only)
- **Route**: `PUT /api/admin/users/:id`
- **Access**: Private/Admin
- **Request Body**: `{"role": "admin"}`

### 3. Get Security Logs (Admin only)
- **Route**: `GET /api/audit/all`
- **Access**: Private/Admin
- **Query Filters**: `action`, `userId`, `search`.
