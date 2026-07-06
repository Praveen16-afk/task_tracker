/**
 * analytics.js - Controller logic for performance reports, completion ratios, and Chart.js rendering
 */

let weeklyChartInstance = null;
let categoryChartInstance = null;

window.initAnalytics = async function () {
  try {
    // 1. Fetch dashboard analytics metrics
    const dashboardRes = await API.get('/analytics/dashboard');
    if (!dashboardRes.success) return;

    const { summary, categoryFocus } = dashboardRes.data;

    // Render Stats
    const total = summary.totalTasks;
    const completed = summary.completedTasks;
    const ratio = total > 0 ? Math.round((completed / total) * 100) : 0;

    document.getElementById('analytics-val-ratio').textContent = `${ratio}%`;
    document.getElementById('analytics-lbl-ratio-desc').textContent = `${completed} completed / ${total} total tasks`;
    document.getElementById('analytics-val-pending').textContent = summary.pendingTasks;
    document.getElementById('analytics-val-overdue').textContent = summary.overdue;

    // 2. Fetch weekly completions
    const weeklyRes = await API.get('/analytics/weekly');
    if (weeklyRes.success) {
      renderWeeklyBarChart(weeklyRes.data);
    }

    // 3. Render category focus chart
    renderCategoryDoughnutChart(categoryFocus);

    // 4. Fetch monthly analytics table data
    const monthlyRes = await API.get('/analytics/monthly');
    if (monthlyRes.success) {
      renderMonthlyTable(monthlyRes.data);
    }

  } catch (err) {
    showToast(err.message || 'Failed to render analytics graphs', 'danger');
  }
};

function renderWeeklyBarChart(data) {
  const ctx = document.getElementById('weekly-report-chart');
  if (!ctx) return;

  // Destroy previous instance to avoid overlapping render bugs on state changes
  if (weeklyChartInstance) {
    weeklyChartInstance.destroy();
  }

  const labels = data.map((item) => item.day);
  const counts = data.map((item) => item.completedCount);

  // Styling properties depending on current CSS theme
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#9ca3af' : '#475569';
  const gridColor = isDark ? '#374151' : '#e2e8f0';

  weeklyChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Tasks Completed',
        data: counts,
        backgroundColor: '#6366f1',
        borderRadius: 6,
        borderWidth: 0,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: {
          grid: { color: gridColor },
          ticks: { color: textColor, stepSize: 1 }
        },
        x: {
          grid: { display: false },
          ticks: { color: textColor }
        }
      }
    }
  });
}

function renderCategoryDoughnutChart(categories) {
  const ctx = document.getElementById('category-report-chart');
  if (!ctx) return;

  if (categoryChartInstance) {
    categoryChartInstance.destroy();
  }

  if (categories.length === 0) {
    // Render placeholder inside canvas parent
    ctx.style.display = 'none';
    const container = ctx.parentElement;
    const existsPlaceholder = container.querySelector('.chart-placeholder');
    if (!existsPlaceholder) {
      const placeholder = document.createElement('div');
      placeholder.className = 'chart-placeholder';
      placeholder.style = 'display:flex; justify-content:center; align-items:center; height:100%; color:var(--text-tertiary); font-size:0.9rem;';
      placeholder.textContent = 'No task categorizations available';
      container.appendChild(placeholder);
    }
    return;
  }

  ctx.style.display = 'block';
  const placeholder = ctx.parentElement.querySelector('.chart-placeholder');
  if (placeholder) placeholder.remove();

  const labels = categories.map((cat) => cat.name);
  const counts = categories.map((cat) => cat.count);
  const colors = categories.map((cat) => cat.color);

  categoryChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: counts,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: document.documentElement.getAttribute('data-theme') === 'dark' ? '#111827' : '#ffffff',
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: document.documentElement.getAttribute('data-theme') === 'dark' ? '#9ca3af' : '#475569',
            font: { size: 11 }
          }
        }
      }
    }
  });
}

function renderMonthlyTable(data) {
  const tbody = document.getElementById('monthly-analytics-tbody');
  if (!tbody) return;

  if (data.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="3" style="text-align:center; padding: 1.5rem; color: var(--text-tertiary);">No completed monthly records yet.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = data.map((item) => {
    return `
      <tr>
        <td style="font-weight:600;">${item.week}</td>
        <td>${item.completedCount}</td>
        <td>
          <span class="status-badge completed">Closed</span>
        </td>
      </tr>
    `;
  }).join('');
}
