/**
 * theme.js - Manages light/dark theme toggle, localStorage theme caching, and page load rehydration
 */
document.addEventListener('DOMContentLoaded', () => {
  // Read theme cache
  let theme = localStorage.getItem('theme') || 'light';
  applyTheme(theme);

  // Bind to toggle button in header
  const toggleBtn = document.getElementById('theme-toggle-btn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      
      applyTheme(newTheme);
      
      // Update database user preference if logged in
      if (localStorage.getItem('accessToken')) {
        API.put('/auth/preferences', { theme: newTheme }).catch((err) =>
          console.error('Failed to sync theme preference to DB:', err)
        );
      }
    });
  }
});

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);

  // Sync icon class in header button
  const icon = document.getElementById('theme-icon');
  if (icon) {
    if (theme === 'dark') {
      icon.className = 'fa-solid fa-sun'; // Show sun to switch to light
    } else {
      icon.className = 'fa-solid fa-moon'; // Show moon to switch to dark
    }
  }

  // Update setting radio button if on setting page
  const radio = document.querySelector(`input[name="settings-theme"][value="${theme}"]`);
  if (radio) {
    radio.checked = true;
  }
}
