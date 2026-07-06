/**
 * notifications.js - Controller logic for user alerts and message history tracking
 */

window.initNotifications = async function () {
  await fetchAndRenderNotifications();
  setupNotificationsEventListeners();
};

async function fetchAndRenderNotifications() {
  const container = document.getElementById('notifications-list-container');
  if (!container) return;

  try {
    const res = await API.get('/notifications');
    if (res.success) {
      renderNotificationsList(res.data);
    }
  } catch (err) {
    showToast(err.message || 'Failed to fetch notifications', 'danger');
  }
}

function renderNotificationsList(notifications) {
  const container = document.getElementById('notifications-list-container');
  if (!container) return;

  if (notifications.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 2rem;">
        <i class="fa-regular fa-bell-slash" style="font-size:3rem; color:var(--text-tertiary); margin-bottom:1rem;"></i>
        <h3 class="empty-state-title">All caught up!</h3>
        <p class="empty-state-desc">You have no unread notifications or historical alerts.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = notifications.map((notif) => {
    const timeFormatted = new Date(notif.createdAt).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const isUnread = !notif.isRead;
    const unreadClass = isUnread ? 'unread' : '';
    
    // Choose icon depending on type
    let iconHtml = '';
    if (notif.type === 'due_date') {
      iconHtml = `<div class="notif-icon due_date"><i class="fa-solid fa-clock"></i></div>`;
    } else if (notif.type === 'alert') {
      iconHtml = `<div class="notif-icon alert"><i class="fa-solid fa-triangle-exclamation"></i></div>`;
    } else {
      iconHtml = `<div class="notif-icon system"><i class="fa-solid fa-circle-info"></i></div>`;
    }

    // Unread item mark read action or default remove action
    const actionButton = isUnread
      ? `<button class="action-btn-circle" onclick="markNotificationAsRead('${notif._id}')" title="Mark Read"><i class="fa-solid fa-envelope-open"></i></button>`
      : `<button class="action-btn-circle delete" onclick="deleteNotificationTrigger('${notif._id}')" title="Remove"><i class="fa-solid fa-trash"></i></button>`;

    return `
      <div class="notification-item ${unreadClass}">
        ${iconHtml}
        <div class="notif-details">
          <p class="notif-message">${notif.message}</p>
          <span class="notif-date">${timeFormatted}</span>
        </div>
        <div>
          ${actionButton}
        </div>
      </div>
    `;
  }).join('');
}

function setupNotificationsEventListeners() {
  const readAllBtn = document.getElementById('notif-btn-read-all');
  if (readAllBtn) {
    readAllBtn.onclick = async () => {
      try {
        const res = await API.patch('/notifications/read-all');
        if (res.success) {
          showToast(res.message, 'success');
          fetchAndRenderNotifications();
        }
      } catch (err) {
        showToast(err.message || 'Action failed', 'danger');
      }
    };
  }

  const clearBtn = document.getElementById('notif-btn-clear');
  if (clearBtn) {
    clearBtn.onclick = async () => {
      if (!confirm('Are you sure you want to clear your notification history?')) return;
      try {
        const res = await API.delete('/notifications');
        if (res.success) {
          showToast(res.message, 'success');
          fetchAndRenderNotifications();
        }
      } catch (err) {
        showToast(err.message || 'Action failed', 'danger');
      }
    };
  }
}

window.markNotificationAsRead = async function (id) {
  try {
    const res = await API.patch(`/notifications/${id}/read`);
    if (res.success) {
      fetchAndRenderNotifications();
    }
  } catch (err) {
    showToast(err.message || 'Failed to update notification', 'danger');
  }
};

window.deleteNotificationTrigger = async function (id) {
  try {
    const res = await API.delete(`/notifications/${id}`);
    if (res.success) {
      fetchAndRenderNotifications();
    }
  } catch (err) {
    showToast(err.message || 'Failed to remove notification', 'danger');
  }
};
