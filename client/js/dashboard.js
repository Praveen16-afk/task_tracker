/**
 * dashboard.js - Controller logic for the main dashboard view
 */

let currentCalendarDate = new Date();

window.initDashboard = async function () {
  try {
    // 1. Fetch Dashboard analytics stats
    const res = await API.get('/analytics/dashboard');
    if (!res.success) return;

    const { summary, upcomingDeadlines, categoryFocus } = res.data;

    // 2. Render user greeting
    renderGreeting(summary.dueToday);

    // 3. Render KPI cards
    document.getElementById('kpi-val-next7').textContent = summary.dueNext7Days;
    document.getElementById('kpi-val-today').textContent = summary.dueToday;
    document.getElementById('kpi-val-overdue').textContent = summary.overdue;
    document.getElementById('kpi-val-completed').textContent = summary.completedTasks;

    // 4. Render Upcoming Deadlines Table
    renderUpcomingDeadlines(upcomingDeadlines);

    // 5. Render Category Focus breakdown
    renderCategoryFocus(categoryFocus);

    // 6. Render Focus Widget Progress
    renderFocusProgress(summary.completedTasks, summary.totalTasks);

    // 7. Render Calendar Widget
    await renderCalendarWidget();

  } catch (err) {
    showToast(err.message || 'Failed to load dashboard data', 'danger');
  }
};

function renderGreeting(dueTodayCount) {
  const userStr = localStorage.getItem('user');
  let username = 'Student';
  if (userStr) {
    username = JSON.parse(userStr).username;
  }
  
  const title = document.getElementById('greeting-title');
  const desc = document.getElementById('greeting-desc');

  if (title) title.textContent = `Good morning, ${username}`;
  
  if (desc) {
    if (dueTodayCount === 0) {
      desc.textContent = 'Your schedule is clear for today! Have a great day.';
    } else if (dueTodayCount === 1) {
      desc.textContent = 'You have 1 deadline approaching today. Focus and get it done!';
    } else {
      desc.textContent = `You have ${dueTodayCount} deadlines approaching today. Keep up the pace!`;
    }
  }
}

function renderUpcomingDeadlines(tasks) {
  const tbody = document.getElementById('upcoming-deadlines-tbody');
  if (!tbody) return;

  if (tasks.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-tertiary);">
          <i class="fa-solid fa-square-check" style="font-size: 2rem; margin-bottom: 0.5rem; display: block; color: var(--success);"></i>
          No upcoming deadlines. Excellent job!
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = tasks.map((task) => {
    const formattedDate = new Date(task.dueDate).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const isOverdue = new Date(task.dueDate) < new Date() && task.status === 'pending';
    const deadlineClass = isOverdue ? 'style="color: var(--danger); font-weight:600;"' : '';
    const badgeColor = task.category ? task.category.color : '#e2e8f0';

    return `
      <tr>
        <td style="font-weight: 500;">${task.title}</td>
        <td>
          <span class="category-tag" style="background-color: ${badgeColor}20; color: ${badgeColor}; border: 1px solid ${badgeColor}40;">
            ${task.category ? task.category.name : 'Uncategorized'}
          </span>
        </td>
        <td ${deadlineClass}>
          ${formattedDate} ${isOverdue ? '<span class="status-badge overdue" style="font-size:0.6rem; padding: 0.1rem 0.3rem; margin-left:0.25rem;">Overdue</span>' : ''}
        </td>
        <td>
          <span class="priority-badge ${task.priority}">${task.priority}</span>
        </td>
        <td>
          <button class="action-btn-circle" onclick="toggleDashboardTaskStatus('${task._id}')" title="Mark Completed">
            <i class="fa-solid fa-check"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function renderCategoryFocus(breakdowns) {
  const container = document.getElementById('category-focus-list');
  if (!container) return;

  if (breakdowns.length === 0) {
    container.innerHTML = `<span style="font-size:0.85rem; color:var(--text-tertiary); text-align:center;">No category stats available</span>`;
    return;
  }

  container.innerHTML = breakdowns.map((cat) => {
    return `
      <div>
        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; font-weight: 500; margin-bottom: 0.25rem;">
          <span style="display: flex; align-items: center; gap: 0.4rem;">
            <span style="width: 8px; height: 8px; border-radius: 50%; background-color: ${cat.color};"></span>
            ${cat.name}
          </span>
          <span>${cat.count} tasks (${Math.round(cat.percentage)}%)</span>
        </div>
        <div class="focus-progress-bar" style="background-color: var(--bg-tertiary); height: 6px;">
          <div class="focus-progress-fill" style="background-color: ${cat.color}; width: ${cat.percentage}%;"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderFocusProgress(completed, total) {
  const fill = document.getElementById('focus-progress-fill');
  const desc = document.getElementById('focus-widget-desc');

  const ratio = total > 0 ? Math.round((completed / total) * 100) : 0;

  if (fill) fill.style.width = `${ratio}%`;
  if (desc) {
    if (total === 0) {
      desc.textContent = "You don't have any tasks scheduled. Start today by adding one!";
    } else {
      desc.textContent = `You have completed ${completed} of ${total} tasks (${ratio}%). Keep up the good work!`;
    }
  }
}

// Global action handler for dashboard upcoming list
window.toggleDashboardTaskStatus = async function (id) {
  try {
    const res = await API.patch(`/tasks/${id}/toggle-status`);
    if (res.success) {
      showToast('Task status updated!', 'success');
      window.initDashboard(); // Re-trigger load
    }
  } catch (err) {
    showToast(err.message || 'Failed to update status', 'danger');
  }
};

/* Calendar Rendering Engine */
async function renderCalendarWidget() {
  const monthYearLabel = document.getElementById('cal-month-year');
  const daysGrid = document.getElementById('calendar-grid-days');
  if (!monthYearLabel || !daysGrid) return;

  // Clear existing calendar days (preserving weekday labels)
  const labels = Array.from(daysGrid.children).slice(0, 7);
  daysGrid.innerHTML = '';
  labels.forEach((label) => daysGrid.appendChild(label));

  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  monthYearLabel.textContent = `${monthNames[month]} ${year}`;

  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  // Load user tasks for date marking
  let tasksDueDates = [];
  try {
    const tasksRes = await API.get(`/tasks?limit=100`);
    if (tasksRes.success) {
      tasksDueDates = tasksRes.data
        .filter((t) => t.status === 'pending')
        .map((t) => new Date(t.dueDate));
    }
  } catch (err) {
    console.error('Failed to load tasks for calendar indicators:', err);
  }

  // Render empty cells for leading weekday padding
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'calendar-day empty';
    daysGrid.appendChild(emptyCell);
  }

  // Render month days
  const today = new Date();
  for (let day = 1; day <= totalDays; day++) {
    const cell = document.createElement('div');
    cell.className = 'calendar-day';
    cell.textContent = day;

    const cellDate = new Date(year, month, day);

    // Highlight current day
    if (
      cellDate.getDate() === today.getDate() &&
      cellDate.getMonth() === today.getMonth() &&
      cellDate.getFullYear() === today.getFullYear()
    ) {
      cell.classList.add('active');
    }

    // Check if cell date has pending tasks due
    const hasTasks = tasksDueDates.some(
      (dueDate) =>
        dueDate.getDate() === cellDate.getDate() &&
        dueDate.getMonth() === cellDate.getMonth() &&
        dueDate.getFullYear() === cellDate.getFullYear()
    );

    if (hasTasks) {
      cell.classList.add('has-task');
    }

    // Allow user to click to filter tasks by that day
    cell.addEventListener('click', () => {
      const formattedFilterDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      window.location.hash = `#/tasks`;
      // We will implement search filter injection on tasks load
      setTimeout(() => {
        const searchInput = document.getElementById('task-filter-search');
        if (searchInput) {
          // Let tasks view trigger filtering
          searchInput.value = formattedFilterDate;
          searchInput.dispatchEvent(new Event('input'));
        }
      }, 300);
    });

    daysGrid.appendChild(cell);
  }
}

// Bind Calendar nav actions on window load
document.addEventListener('click', (e) => {
  if (e.target.closest('#cal-prev')) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
    renderCalendarWidget();
  }
  if (e.target.closest('#cal-next')) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
    renderCalendarWidget();
  }
});
