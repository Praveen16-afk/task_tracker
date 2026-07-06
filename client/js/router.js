/**
 * router.js - Simple client-side router fetching view templates and calling page controllers
 */

const routes = {
  '/dashboard': { template: 'views/dashboard.html', controller: 'initDashboard' },
  '/tasks': { template: 'views/tasks.html', controller: 'initTasks' },
  '/categories': { template: 'views/categories.html', controller: 'initCategories' },
  '/notifications': { template: 'views/notifications.html', controller: 'initNotifications' },
  '/analytics': { template: 'views/analytics.html', controller: 'initAnalytics' },
  '/admin': { template: 'views/admin.html', controller: 'initAdmin' },
  '/profile': { template: 'views/profile.html', controller: 'initProfile' },
  '/settings': { template: 'views/settings.html', controller: 'initSettings' },
};

async function navigate() {
  const hash = window.location.hash || '#/dashboard';
  const routePath = hash.substring(1); // strip '#'
  const route = routes[routePath] || routes['/dashboard'];

  // Handle active navigation highlight in sidebar
  document.querySelectorAll('.sidebar .nav-link').forEach((link) => {
    link.classList.remove('active');
  });

  const activeLink = document.querySelector(`.sidebar a[href="${hash}"]`);
  if (activeLink) {
    activeLink.classList.add('active');
  }

  // Update page title matching route path
  const pageTitle = routePath.substring(1).replace('-', ' ');
  document.title = `${pageTitle.charAt(0).toUpperCase() + pageTitle.slice(1)} - Student Task Tracker`;

  const viewport = document.getElementById('content-viewport');
  
  // Show spinner during fetch loading
  viewport.innerHTML = `
    <div style="display:flex; justify-content:center; align-items:center; height:300px;">
      <div class="spinner" style="border-top-color:var(--primary); width:40px; height:40px;"></div>
    </div>
  `;

  try {
    const response = await fetch(route.template);
    if (!response.ok) {
      throw new Error(`Failed to load view template ${route.template}`);
    }
    const htmlContent = await response.text();
    viewport.innerHTML = htmlContent;

    // Invoke page initializer controller if it exists in the scope
    if (typeof window[route.controller] === 'function') {
      window[route.controller]();
    } else {
      console.warn(`Controller function ${route.controller} is not defined.`);
    }

    // Refresh notifications count in shell header/sidebar
    updateUnreadNotificationsBadge();

  } catch (error) {
    console.error('Routing Navigation Error:', error);
    viewport.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation" style="font-size:3rem; color:var(--danger);"></i>
        <h2 class="empty-state-title" style="margin-top:1rem;">Failed to load page</h2>
        <p class="empty-state-desc">${error.message}</p>
        <button class="btn-primary" onclick="window.location.reload()">Retry Loading</button>
      </div>
    `;
  }
}

// Check notification badge count
async function updateUnreadNotificationsBadge() {
  try {
    const res = await API.get('/notifications');
    if (res.success) {
      const unreadCount = res.data.filter((n) => !n.isRead).length;

      const headerBadge = document.getElementById('notif-badge-header');
      const sidebarBadge = document.getElementById('notif-badge-sidebar');

      if (unreadCount > 0) {
        if (headerBadge) {
          headerBadge.style.display = 'block';
        }
        if (sidebarBadge) {
          sidebarBadge.style.display = 'inline-block';
          sidebarBadge.textContent = unreadCount;
          sidebarBadge.style.backgroundColor = 'var(--danger)';
          sidebarBadge.style.color = 'white';
          sidebarBadge.style.fontSize = '0.7rem';
          sidebarBadge.style.padding = '0.1rem 0.4rem';
          sidebarBadge.style.borderRadius = '10px';
          sidebarBadge.style.fontWeight = 'bold';
        }
      } else {
        if (headerBadge) headerBadge.style.display = 'none';
        if (sidebarBadge) sidebarBadge.style.display = 'none';
      }
    }
  } catch (err) {
    console.error('Failed to update notification badges:', err.message);
  }
}

// Router Event Listeners
window.addEventListener('hashchange', navigate);
window.addEventListener('load', () => {
  // If not authenticated, let auth.js handle redirection. Otherwise route.
  if (localStorage.getItem('accessToken')) {
    navigate();
  }
});

// Toast notification helper accessible globally
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconClass = 'fa-solid fa-circle-check';
  if (type === 'warning') iconClass = 'fa-solid fa-circle-exclamation';
  if (type === 'danger') iconClass = 'fa-solid fa-circle-xmark';
  
  toast.innerHTML = `
    <i class="${iconClass}" style="font-size: 1.1rem;"></i>
    <span class="toast-message">${message}</span>
  `;
  container.appendChild(toast);
  
  // Show animation
  setTimeout(() => {
    toast.classList.add('show');
  }, 10);

  // Auto remove
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}
