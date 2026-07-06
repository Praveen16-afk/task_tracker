/**
 * admin.js - Controller logic for Administrator console user management and security log checks
 */

let adminUserState = {
  users: [],
  page: 1,
  totalPages: 1,
  search: '',
};

let adminAuditState = {
  logs: [],
  page: 1,
  totalPages: 1,
  action: '',
};

window.initAdmin = async function () {
  adminUserState.page = 1;
  adminAuditState.page = 1;
  
  // 1. Fetch system statistics
  await fetchAndRenderSystemStats();

  // 2. Fetch users list
  await fetchAndRenderAdminUsers();

  // 3. Fetch system audit logs
  await fetchAndRenderAdminAuditLogs();

  // 4. Set listeners
  setupAdminEventListeners();
};

async function fetchAndRenderSystemStats() {
  try {
    const res = await API.get('/admin/stats');
    if (res.success) {
      const stats = res.data;
      document.getElementById('admin-val-users').textContent = stats.users.total;
      document.getElementById('admin-val-tasks').textContent = stats.tasks.total;
      document.getElementById('admin-val-categories').textContent = stats.categories.total;
      document.getElementById('admin-val-logs').textContent = stats.auditLogs.total;
    }
  } catch (err) {
    console.error('Failed to load system stats:', err);
  }
}

async function fetchAndRenderAdminUsers() {
  const tbody = document.getElementById('admin-users-tbody');
  if (!tbody) return;

  let query = `/admin/users?page=${adminUserState.page}&limit=5`;
  if (adminUserState.search) {
    query += `&search=${encodeURIComponent(adminUserState.search)}`;
  }

  try {
    const res = await API.get(query);
    if (res.success) {
      adminUserState.users = res.data;
      adminUserState.totalPages = res.pagination.totalPages;
      renderAdminUsersTable(res.data);
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--danger); text-align:center;">Failed to load users: ${err.message}</td></tr>`;
  }
}

function renderAdminUsersTable(users) {
  const tbody = document.getElementById('admin-users-tbody');
  if (!tbody) return;

  if (users.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:1.5rem; color:var(--text-tertiary);">No users match search criteria</td></tr>`;
    return;
  }

  const currentUser = JSON.parse(localStorage.getItem('user'));

  tbody.innerHTML = users.map((user) => {
    const timeStr = new Date(user.createdAt).toLocaleDateString();
    const isSelf = currentUser && currentUser.id === user._id;

    // Actions options: self cannot change role or delete
    let actionsHtml = '';
    if (isSelf) {
      actionsHtml = `<span style="font-size:0.75rem; color:var(--text-tertiary); font-weight:600;"><i class="fa-solid fa-user-check"></i> Current Session</span>`;
    } else {
      actionsHtml = `
        <div style="display:flex; justify-content:flex-end; gap:0.75rem; align-items:center;">
          <select class="select-control" style="padding:0.25rem 0.5rem; font-size:0.8rem;" onchange="updateUserRoleTrigger('${user._id}', this.value)" title="Change User Role">
            <option value="student" ${user.role === 'student' ? 'selected' : ''}>Student</option>
            <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
          </select>
          <button class="action-btn-circle delete" onclick="deleteUserTrigger('${user._id}')" title="Delete User"><i class="fa-solid fa-user-minus"></i></button>
        </div>
      `;
    }

    return `
      <tr>
        <td style="font-weight:600;">${user.username}</td>
        <td>${user.email}</td>
        <td>
          <span class="status-badge" style="background-color:${user.role === 'admin' ? 'var(--danger-light)' : 'var(--primary-light)'}; color:${user.role === 'admin' ? 'var(--danger)' : 'var(--primary)'}">
            ${user.role}
          </span>
        </td>
        <td>${timeStr}</td>
        <td style="text-align:right;">${actionsHtml}</td>
      </tr>
    `;
  }).join('');
}

async function fetchAndRenderAdminAuditLogs() {
  const tbody = document.getElementById('admin-audit-tbody');
  if (!tbody) return;

  let query = `/audit/all?page=${adminAuditState.page}&limit=10`;
  if (adminAuditState.action) {
    query += `&action=${adminAuditState.action}`;
  }

  try {
    const res = await API.get(query);
    if (res.success) {
      renderAdminAuditTable(res.data);
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:var(--danger); text-align:center;">Failed to load audit logs: ${err.message}</td></tr>`;
  }
}

function renderAdminAuditTable(logs) {
  const tbody = document.getElementById('admin-audit-tbody');
  if (!tbody) return;

  if (logs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:1.5rem; color:var(--text-tertiary);">No audit logs found</td></tr>`;
    return;
  }

  tbody.innerHTML = logs.map((log) => {
    const timeFormatted = new Date(log.createdAt).toLocaleString();
    const actor = log.user ? log.user.username : 'Guest/System';
    const detailString = typeof log.details === 'object' ? JSON.stringify(log.details) : log.details;

    return `
      <tr>
        <td style="font-size:0.8rem; color:var(--text-tertiary);">${timeFormatted}</td>
        <td style="font-weight:600;">${actor}</td>
        <td><span class="status-badge" style="font-size:0.75rem; background-color:var(--bg-tertiary);">${log.action}</span></td>
        <td style="font-size:0.8rem; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title='${detailString}'>${detailString}</td>
        <td><code>${log.ipAddress}</code></td>
        <td style="font-size:0.75rem; color:var(--text-tertiary); max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${log.userAgent}">${log.userAgent}</td>
      </tr>
    `;
  }).join('');
}

function setupAdminEventListeners() {
  // Search users input
  const searchInput = document.getElementById('admin-user-search');
  if (searchInput) {
    let timer;
    searchInput.oninput = (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        adminUserState.search = e.target.value;
        adminUserState.page = 1;
        fetchAndRenderAdminUsers();
      }, 300);
    };
  }

  // Refresh logs button
  const refreshBtn = document.getElementById('admin-audit-refresh-btn');
  if (refreshBtn) {
    refreshBtn.onclick = () => {
      fetchAndRenderSystemStats();
      fetchAndRenderAdminAuditLogs();
      showToast('Audit records refreshed', 'success');
    };
  }

  // Action log filter
  const actionFilter = document.getElementById('admin-audit-action-filter');
  if (actionFilter) {
    actionFilter.onchange = (e) => {
      adminAuditState.action = e.target.value;
      adminAuditState.page = 1;
      fetchAndRenderAdminAuditLogs();
    };
  }
}

// User action triggers
window.updateUserRoleTrigger = async function (userId, role) {
  try {
    const res = await API.put(`/admin/users/${userId}`, { role });
    if (res.success) {
      showToast(res.message, 'success');
      fetchAndRenderSystemStats();
      fetchAndRenderAdminUsers();
    }
  } catch (err) {
    showToast(err.message || 'Failed to update user role', 'danger');
    fetchAndRenderAdminUsers(); // reload to reset dropdown
  }
};

window.deleteUserTrigger = async function (userId) {
  if (!confirm('WARNING: Deleting a user will permanently clear all tasks, preferences, categories, and logs associated with their account. Do you want to continue?')) {
    return;
  }

  try {
    const res = await API.delete(`/admin/users/${userId}`);
    if (res.success) {
      showToast(res.message, 'success');
      fetchAndRenderSystemStats();
      fetchAndRenderAdminUsers();
    }
  } catch (err) {
    showToast(err.message || 'Failed to delete user', 'danger');
  }
};
