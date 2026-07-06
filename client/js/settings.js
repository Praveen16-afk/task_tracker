/**
 * settings.js - Controller logic for user preference configurations (themes & alerts)
 */

window.initSettings = async function () {
  await fetchAndRenderPreferences();
  setupSettingsEventListeners();
};

async function fetchAndRenderPreferences() {
  try {
    const res = await API.get('/auth/profile');
    if (res.success) {
      const preferences = res.preferences;

      // Select theme radio
      const themeVal = preferences.theme || 'light';
      const themeRadio = document.querySelector(`input[name="settings-theme"][value="${themeVal}"]`);
      if (themeRadio) themeRadio.checked = true;

      // Check notification flags
      const emailCheck = document.getElementById('pref-email-notifications');
      const browserCheck = document.getElementById('pref-browser-notifications');

      if (emailCheck) emailCheck.checked = preferences.emailNotificationsEnabled;
      if (browserCheck) browserCheck.checked = preferences.browserNotificationsEnabled;
    }
  } catch (err) {
    showToast(err.message || 'Failed to load user preferences', 'danger');
  }
}

function setupSettingsEventListeners() {
  const form = document.getElementById('preferences-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();

      const themeRadio = document.querySelector('input[name="settings-theme"]:checked');
      const theme = themeRadio ? themeRadio.value : 'light';
      
      const emailNotificationsEnabled = document.getElementById('pref-email-notifications').checked;
      const browserNotificationsEnabled = document.getElementById('pref-browser-notifications').checked;

      try {
        const res = await API.put('/auth/preferences', {
          theme,
          emailNotificationsEnabled,
          browserNotificationsEnabled,
        });

        if (res.success) {
          showToast(res.message, 'success');
          
          // Re-apply theme locally directly
          if (typeof applyTheme === 'function') {
            applyTheme(theme);
          }
          
          // Save locally to refresh
          localStorage.setItem('theme', theme);
        }
      } catch (err) {
        showToast(err.message || 'Failed to save preferences', 'danger');
      }
    };
  }
}
