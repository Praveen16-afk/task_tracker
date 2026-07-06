/**
 * Session management, login status checks, UI profile sync, and logout routing
 */
document.addEventListener('DOMContentLoaded', () => {
  // Exclude login.html and register.html from check
  const path = window.location.pathname;
  if (path.includes('login.html') || path.includes('register.html')) {
    return;
  }

  // Verify access token
  const token = localStorage.getItem('accessToken');
  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  // Update UI user info
  syncUserProfileUI();

  // Register Logout event handler
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await API.post('/auth/logout');
      } catch (err) {
        console.error('API logout error:', err);
      } finally {
        API.clearSession();
      }
    });
  }
});

function syncUserProfileUI() {
  const userStr = localStorage.getItem('user');
  if (!userStr) return;

  try {
    const user = JSON.parse(userStr);
    
    // Update elements
    const widgetUsername = document.getElementById('widget-username');
    const widgetRole = document.getElementById('widget-role');
    const widgetAvatar = document.getElementById('widget-avatar');

    if (widgetUsername) widgetUsername.textContent = user.username;
    if (widgetRole) widgetRole.textContent = user.role === 'admin' ? 'Administrator' : 'Student';
    
    if (widgetAvatar) {
      widgetAvatar.textContent = user.username.charAt(0).toUpperCase();
    }

    // Toggle Admin Navigation console link if user is admin
    const adminNavTitle = document.getElementById('admin-nav-title');
    const adminNavLinks = document.getElementById('admin-nav-links');

    if (user.role === 'admin') {
      if (adminNavTitle) adminNavTitle.style.display = 'block';
      if (adminNavLinks) adminNavLinks.style.display = 'block';
    } else {
      if (adminNavTitle) adminNavTitle.style.display = 'none';
      if (adminNavLinks) adminNavLinks.style.display = 'none';
    }
  } catch (err) {
    console.error('Failed to parse user session info:', err);
  }
}
