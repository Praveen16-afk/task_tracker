/**
 * categories.js - Controller logic for category CRUD and color selector management
 */

let selectedColor = '#6366f1'; // default selection

window.initCategories = async function () {
  selectedColor = '#6366f1';
  
  // Reset form
  resetCategoryForm();

  // Load and render categories
  await fetchAndRenderCategories();

  // Setup listeners
  setupCategoryEventListeners();
};

async function fetchAndRenderCategories() {
  const container = document.getElementById('categories-list-container');
  if (!container) return;

  try {
    const res = await API.get('/categories');
    if (res.success) {
      renderCategoriesList(res.data);
    }
  } catch (err) {
    showToast(err.message || 'Failed to fetch categories', 'danger');
  }
}

function renderCategoriesList(categories) {
  const container = document.getElementById('categories-list-container');
  if (!container) return;

  if (categories.length === 0) {
    container.innerHTML = `<span style="padding: 1.5rem; color:var(--text-tertiary); text-align:center;">No categories configured</span>`;
    return;
  }

  container.innerHTML = categories.map((cat) => {
    // Determine buttons depending on system vs user custom category
    let actionsHtml = '';
    if (cat.isSystem) {
      actionsHtml = `<span style="font-size:0.75rem; color:var(--text-tertiary); font-weight:600;"><i class="fa-solid fa-lock" style="margin-right:0.25rem;"></i> System Default</span>`;
    } else {
      actionsHtml = `
        <div style="display:flex; gap:0.25rem;">
          <button class="action-btn-circle edit" onclick="startEditCategory('${cat._id}', '${cat.name}', '${cat.color}')" title="Edit Category">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="action-btn-circle delete" onclick="deleteCategoryTrigger('${cat._id}')" title="Delete Category">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      `;
    }

    return `
      <div style="display:flex; align-items:center; justify-content:space-between; padding:0.75rem 1rem; border:1px solid var(--border); border-radius:8px; background-color:var(--bg-primary);">
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <span style="width:14px; height:14px; border-radius:50%; background-color:${cat.color}; display:inline-block; border: 1px solid var(--border);"></span>
          <span style="font-weight:600; font-size:0.95rem;">${cat.name}</span>
        </div>
        <div>
          ${actionsHtml}
        </div>
      </div>
    `;
  }).join('');
}

function setupCategoryEventListeners() {
  const colorGrid = document.getElementById('category-color-picker');
  if (colorGrid) {
    colorGrid.querySelectorAll('.color-dot').forEach((dot) => {
      dot.onclick = () => {
        colorGrid.querySelectorAll('.color-dot').forEach((d) => d.classList.remove('selected'));
        dot.classList.add('selected');
        selectedColor = dot.getAttribute('data-color');
      };
    });
  }

  const form = document.getElementById('category-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      
      const name = document.getElementById('category-name').value.trim();
      const id = document.getElementById('category-id-field').value;

      if (!name) {
        showToast('Category name is required', 'warning');
        return;
      }

      try {
        let res;
        if (id) {
          res = await API.put(`/categories/${id}`, { name, color: selectedColor });
        } else {
          res = await API.post('/categories', { name, color: selectedColor });
        }

        if (res.success) {
          showToast(id ? 'Category updated!' : 'Category created successfully!', 'success');
          resetCategoryForm();
          fetchAndRenderCategories();
        }
      } catch (err) {
        showToast(err.message || 'Category request failed', 'danger');
      }
    };
  }

  // Cancel edit button
  const cancelBtn = document.getElementById('category-form-cancel');
  if (cancelBtn) {
    cancelBtn.onclick = resetCategoryForm;
  }
}

window.startEditCategory = function (id, name, color) {
  document.getElementById('category-form-title').textContent = 'Edit Category';
  document.getElementById('category-name').value = name;
  document.getElementById('category-id-field').value = id;

  // Show cancel button
  document.getElementById('category-form-cancel').style.display = 'inline-block';
  document.getElementById('category-submit-btn').textContent = 'Save Changes';

  // Highlight color dot
  selectedColor = color;
  const dots = document.querySelectorAll('#category-color-picker .color-dot');
  dots.forEach((dot) => {
    dot.classList.remove('selected');
    if (dot.getAttribute('data-color') === color) {
      dot.classList.add('selected');
    }
  });
};

function resetCategoryForm() {
  document.getElementById('category-form-title').textContent = 'Create Category';
  const nameInput = document.getElementById('category-name');
  if (nameInput) nameInput.value = '';
  const idInput = document.getElementById('category-id-field');
  if (idInput) idInput.value = '';

  const cancelBtn = document.getElementById('category-form-cancel');
  if (cancelBtn) cancelBtn.style.display = 'none';
  
  const submitBtn = document.getElementById('category-submit-btn');
  if (submitBtn) submitBtn.textContent = 'Create Category';

  // Reset color select
  selectedColor = '#6366f1';
  const dots = document.querySelectorAll('#category-color-picker .color-dot');
  dots.forEach((dot) => {
    dot.classList.remove('selected');
    if (dot.getAttribute('data-color') === selectedColor) {
      dot.classList.add('selected');
    }
  });
}

window.deleteCategoryTrigger = async function (id) {
  if (
    !confirm(
      'Warning: Deleting this category will automatically SOFT-DELETE all associated tasks. Do you want to continue?'
    )
  ) {
    return;
  }

  try {
    const res = await API.delete(`/categories/${id}`);
    if (res.success) {
      showToast(res.message, 'success');
      fetchAndRenderCategories();
    }
  } catch (err) {
    showToast(err.message || 'Failed to delete category', 'danger');
  }
};
