/**
 * profile.js - Controller logic for user profile display and password management
 */

window.initProfile = async function () {
  await fetchAndRenderProfile();
  setupProfileEventListeners();
};

async function fetchAndRenderProfile() {
  try {
    const res = await API.get('/auth/profile');
    if (res.success) {
      const user = res.data ? res.data : res.user; // support flexible response mapping

      document.getElementById('profile-username').textContent = user.username;
      document.getElementById('profile-email').textContent = user.email;
      
      const roleBadge = document.getElementById('profile-role-badge');
      if (roleBadge) {
        roleBadge.textContent = user.role;
        roleBadge.style.backgroundColor = user.role === 'admin' ? 'var(--danger-light)' : 'var(--primary-light)';
        roleBadge.style.color = user.role === 'admin' ? 'var(--danger)' : 'var(--primary)';
      }

      const avatar = document.getElementById('profile-avatar');
      if (avatar) {
        avatar.textContent = user.username.charAt(0).toUpperCase();
      }

      // Format registration timestamp
      const joinedDate = new Date(user.createdAt || new Date());
      document.getElementById('profile-joined').textContent = joinedDate.toLocaleDateString([], {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
  } catch (err) {
    showToast(err.message || 'Failed to load profile details', 'danger');
  }
}

function setupProfileEventListeners() {
  const form = document.getElementById('change-password-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();

      const currentPassword = document.getElementById('current-password').value;
      const newPassword = document.getElementById('new-password').value;
      const confirmNewPassword = document.getElementById('confirm-new-password').value;

      if (newPassword !== confirmNewPassword) {
        showToast('Confirm password does not match new password', 'warning');
        return;
      }

      try {
        const res = await API.put('/auth/change-password', {
          currentPassword,
          newPassword,
        });

        if (res.success) {
          showToast(res.message, 'success');
          form.reset();
        }
      } catch (err) {
        showToast(err.message || 'Failed to update password', 'danger');
      }
    };
  }
}
