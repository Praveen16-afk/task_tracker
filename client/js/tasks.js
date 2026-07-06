/**
 * tasks.js - Controller logic for task management, CRUD, modals, filtering, sorting, and bulk actions
 */

let taskState = {
  tasks: [],
  categories: [],
  selectedTaskIds: [],
  filters: {
    category: [],
    status: '',
    priority: [],
    search: '',
  },
  sorting: {
    sortBy: 'dueDate',
    order: 'asc',
  },
  pagination: {
    page: 1,
    limit: 10,
    totalPages: 1,
  },
};

window.initTasks = async function () {
  taskState.selectedTaskIds = [];
  taskState.pagination.page = 1;
  
  // 1. Fetch Categories for filters and modals
  await loadCategoriesForFilterAndForm();

  // 2. Fetch and render tasks list
  await fetchAndRenderTasks();

  // 3. Setup event listeners
  setupTaskEventListeners();
};

async function loadCategoriesForFilterAndForm() {
  try {
    const res = await API.get('/categories');
    if (res.success) {
      taskState.categories = res.data;
      
      // Render category checkboxes in sidebar filter
      const filterList = document.getElementById('filter-categories-list');
      if (filterList) {
        filterList.innerHTML = res.data.map((cat) => {
          return `
            <label class="filter-option-item">
              <input type="checkbox" name="category-filter" value="${cat._id}">
              <span style="display:flex; align-items:center; gap:0.35rem;">
                <span style="width:8px; height:8px; border-radius:50%; background-color:${cat.color}"></span>
                ${cat.name}
              </span>
            </label>
          `;
        }).join('');
      }

      // Render categories select in Task Modal
      const modalSelect = document.getElementById('task-category');
      if (modalSelect) {
        modalSelect.innerHTML = `
          <option value="" disabled selected>Choose Category...</option>
          ${res.data.map((cat) => `<option value="${cat._id}">${cat.name}</option>`).join('')}
        `;
      }

      // Render categories select in Bulk Actions bar
      const bulkSelect = document.getElementById('bulk-category-select');
      if (bulkSelect) {
        bulkSelect.innerHTML = `
          <option value="">Move to...</option>
          ${res.data.map((cat) => `<option value="${cat._id}">${cat.name}</option>`).join('')}
        `;
      }
    }
  } catch (err) {
    console.error('Failed to load categories:', err);
  }
}

async function fetchAndRenderTasks() {
  const container = document.getElementById('tasks-list-container');
  if (!container) return;

  // Build query parameters
  let query = `/tasks?page=${taskState.pagination.page}&limit=${taskState.pagination.limit}`;
  query += `&sortBy=${taskState.sorting.sortBy}&order=${taskState.sorting.order}`;
  
  if (taskState.filters.status) {
    query += `&status=${taskState.filters.status}`;
  }
  if (taskState.filters.search) {
    query += `&search=${encodeURIComponent(taskState.filters.search)}`;
  }
  // Array filters
  taskState.filters.category.forEach((catId) => {
    query += `&category=${catId}`;
  });
  taskState.filters.priority.forEach((prio) => {
    query += `&priority=${prio}`;
  });

  try {
    const res = await API.get(query);
    if (res.success) {
      taskState.tasks = res.data;
      taskState.pagination.totalPages = res.pagination.totalPages;

      // Update counters & paginator UI
      document.getElementById('tasks-results-count').textContent = `Showing ${res.data.length} of ${res.pagination.totalItems} tasks`;
      document.getElementById('pagination-info').textContent = `Page ${taskState.pagination.page} of ${res.pagination.totalPages || 1}`;
      
      document.getElementById('pagination-prev').disabled = taskState.pagination.page <= 1;
      document.getElementById('pagination-next').disabled = taskState.pagination.page >= res.pagination.totalPages;

      // Render
      renderTaskList(res.data);
      updateBulkActionsBarVisibility();
    }
  } catch (err) {
    showToast(err.message || 'Failed to fetch tasks', 'danger');
  }
}

function renderTaskList(tasks) {
  const container = document.getElementById('tasks-list-container');
  if (!container) return;

  if (tasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-folder-open" style="font-size:3.5rem; color:var(--text-tertiary); margin-bottom:1rem;"></i>
        <h3 class="empty-state-title">No tasks found</h3>
        <p class="empty-state-desc">Try clearing filters, searching different keywords, or add your first task!</p>
        <button class="btn-primary" onclick="openTaskModal()"><i class="fa-solid fa-plus"></i> Create Task</button>
      </div>
    `;
    return;
  }

  container.innerHTML = tasks.map((task) => {
    const formattedDate = new Date(task.dueDate).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const isChecked = taskState.selectedTaskIds.includes(task._id) ? 'checked' : '';
    const isCompleted = task.status === 'completed';
    const isOverdue = new Date(task.dueDate) < new Date() && !isCompleted;
    
    const overdueStyle = isOverdue ? 'style="color: var(--danger); font-weight:600;"' : '';
    const completedClass = isCompleted ? 'completed' : '';
    
    const catColor = task.category ? task.category.color : '#e2e8f0';

    return `
      <div class="task-card-row ${completedClass}">
        <div class="task-checkbox-col">
          <input type="checkbox" class="task-checkbox" data-id="${task._id}" ${isChecked}>
        </div>
        <div class="task-title-col">
          <span class="task-title">${task.title}</span>
          <span class="task-desc" title="${task.description || ''}">${task.description || 'No description'}</span>
        </div>
        <div>
          <span class="category-tag" style="background-color: ${catColor}20; color: ${catColor}; border: 1px solid ${catColor}40;">
            ${task.category ? task.category.name : 'Uncategorized'}
          </span>
        </div>
        <div ${overdueStyle}>
          <i class="fa-regular fa-clock" style="margin-right:0.25rem;"></i>
          ${formattedDate} ${isOverdue ? '<span class="status-badge overdue" style="font-size:0.6rem; padding: 0.1rem 0.3rem;">Overdue</span>' : ''}
        </div>
        <div>
          <span class="priority-badge ${task.priority}">${task.priority}</span>
        </div>
        <div class="task-actions-col">
          <button class="action-btn-circle" onclick="toggleTaskCompletion('${task._id}')" title="${isCompleted ? 'Mark Pending' : 'Mark Completed'}">
            <i class="fa-solid ${isCompleted ? 'fa-rotate-left' : 'fa-check'}"></i>
          </button>
          <button class="action-btn-circle edit" onclick="openTaskModal('${task._id}')" title="Edit Task">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="action-btn-circle delete" onclick="deleteSingleTask('${task._id}')" title="Delete Task">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  // Bind checkbox selection listeners
  container.querySelectorAll('.task-checkbox').forEach((box) => {
    box.addEventListener('change', (e) => {
      const id = e.target.getAttribute('data-id');
      if (e.target.checked) {
        taskState.selectedTaskIds.push(id);
      } else {
        taskState.selectedTaskIds = taskState.selectedTaskIds.filter((item) => item !== id);
      }
      updateBulkActionsBarVisibility();
    });
  });
}

function updateBulkActionsBarVisibility() {
  const bar = document.getElementById('bulk-actions-bar');
  const count = document.getElementById('bulk-selected-count');
  if (!bar || !count) return;

  const totalSelected = taskState.selectedTaskIds.length;
  if (totalSelected > 0) {
    bar.style.display = 'flex';
    count.textContent = `${totalSelected} tasks selected`;
  } else {
    bar.style.display = 'none';
  }
}

function setupTaskEventListeners() {
  // Bind Sidebar Filters
  const sidebar = document.querySelector('.task-sidebar-filters');
  if (!sidebar) return;

  // Search filter
  const searchInput = document.getElementById('task-filter-search');
  if (searchInput) {
    // Debounced search handler
    let timer;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        taskState.filters.search = e.target.value;
        taskState.pagination.page = 1;
        fetchAndRenderTasks();
      }, 300);
    });
  }

  // Category filter
  sidebar.addEventListener('change', (e) => {
    if (e.target.name === 'category-filter') {
      const checkedBoxes = Array.from(sidebar.querySelectorAll('input[name="category-filter"]:checked'));
      taskState.filters.category = checkedBoxes.map((box) => box.value);
      taskState.pagination.page = 1;
      fetchAndRenderTasks();
    }

    if (e.target.name === 'status-filter') {
      taskState.filters.status = e.target.value;
      taskState.pagination.page = 1;
      fetchAndRenderTasks();
    }

    if (e.target.name === 'priority-filter') {
      const checkedBoxes = Array.from(sidebar.querySelectorAll('input[name="priority-filter"]:checked'));
      taskState.filters.priority = checkedBoxes.map((box) => box.value);
      taskState.pagination.page = 1;
      fetchAndRenderTasks();
    }
  });

  // Sort change
  const sortSelect = document.getElementById('task-sort-by');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      const option = e.target.options[e.target.selectedIndex];
      taskState.sorting.sortBy = option.value;
      taskState.sorting.order = option.getAttribute('data-order');
      taskState.pagination.page = 1;
      fetchAndRenderTasks();
    });
  }

  // Pagination clicks
  document.getElementById('pagination-prev').onclick = () => {
    if (taskState.pagination.page > 1) {
      taskState.pagination.page--;
      fetchAndRenderTasks();
    }
  };

  document.getElementById('pagination-next').onclick = () => {
    if (taskState.pagination.page < taskState.pagination.totalPages) {
      taskState.pagination.page++;
      fetchAndRenderTasks();
    }
  };

  // Bulk Actions
  document.getElementById('bulk-btn-complete').onclick = () => executeBulk('complete');
  document.getElementById('bulk-btn-delete').onclick = () => executeBulk('delete');
  document.getElementById('bulk-category-select').onchange = (e) => {
    if (e.target.value) {
      executeBulk('change_category', e.target.value);
      e.target.value = ''; // reset selection
    }
  };

  // Modal actions
  document.getElementById('new-task-btn').onclick = () => openTaskModal();
  document.getElementById('task-modal-close').onclick = closeTaskModal;
  document.getElementById('task-modal-cancel').onclick = closeTaskModal;
  document.getElementById('task-modal-save').onclick = submitTaskForm;

  // Bind Priority Buttons inside modal
  const priorityBtns = document.querySelectorAll('.priority-selector .priority-option');
  priorityBtns.forEach((btn) => {
    btn.onclick = () => {
      priorityBtns.forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    };
  });
}

// Bulk API dispatch
async function executeBulk(operation, targetCategory = null) {
  if (taskState.selectedTaskIds.length === 0) return;
  
  if (operation === 'delete' && !confirm('Are you sure you want to delete these tasks?')) {
    return;
  }

  try {
    const res = await API.post('/tasks/bulk', {
      taskIds: taskState.selectedTaskIds,
      operation,
      targetCategory,
    });

    if (res.success) {
      showToast(res.message, 'success');
      taskState.selectedTaskIds = [];
      fetchAndRenderTasks();
    }
  } catch (err) {
    showToast(err.message || 'Bulk operation failed', 'danger');
  }
}

// Single task deletions
window.deleteSingleTask = async function (id) {
  if (!confirm('Are you sure you want to delete this task?')) return;

  try {
    const res = await API.delete(`/tasks/${id}`);
    if (res.success) {
      showToast(res.message, 'success');
      fetchAndRenderTasks();
    }
  } catch (err) {
    showToast(err.message || 'Failed to delete task', 'danger');
  }
};

// Quick status toggling
window.toggleTaskCompletion = async function (id) {
  try {
    const res = await API.patch(`/tasks/${id}/toggle-status`);
    if (res.success) {
      showToast('Task updated!', 'success');
      fetchAndRenderTasks();
    }
  } catch (err) {
    showToast(err.message || 'Failed to update status', 'danger');
  }
};

/* Modal Form Controllers */
window.openTaskModal = async function (id = null) {
  const modal = document.getElementById('task-modal');
  const titleEl = document.getElementById('task-modal-title');
  const form = document.getElementById('task-form');

  form.reset();
  
  // Set priority default select
  document.querySelectorAll('.priority-selector .priority-option').forEach((b) => b.classList.remove('selected'));
  document.querySelector('.priority-selector .priority-option.medium').classList.add('selected');

  if (id) {
    titleEl.textContent = 'Edit Task';
    document.getElementById('task-id-field').value = id;

    // Load existing task
    try {
      const res = await API.get(`/tasks/${id}`);
      if (res.success) {
        const task = res.data;
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-desc').value = task.description || '';
        document.getElementById('task-category').value = task.category ? task.category._id : '';
        
        // Format ISO date to datetime-local local input format (YYYY-MM-DDThh:mm)
        const d = new Date(task.dueDate);
        const tzoffset = d.getTimezoneOffset() * 60000; //offset in milliseconds
        const localISOTime = (new Date(d.getTime() - tzoffset)).toISOString().slice(0, 16);
        document.getElementById('task-due').value = localISOTime;

        // Select priority
        document.querySelectorAll('.priority-selector .priority-option').forEach((b) => b.classList.remove('selected'));
        document.querySelector(`.priority-selector .priority-option.${task.priority}`).classList.add('selected');
      }
    } catch (err) {
      showToast('Failed to retrieve task data', 'danger');
      return;
    }
  } else {
    titleEl.textContent = 'New Task';
    document.getElementById('task-id-field').value = '';
    
    // Set default due date to 24h later
    const tomorrow = new Date();
    tomorrow.setHours(tomorrow.getHours() + 24);
    tomorrow.setMinutes(0);
    const tzoffset = tomorrow.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(tomorrow.getTime() - tzoffset)).toISOString().slice(0, 16);
    document.getElementById('task-due').value = localISOTime;
  }

  modal.classList.add('show');
};

function closeTaskModal() {
  document.getElementById('task-modal').classList.remove('show');
}

async function submitTaskForm() {
  const title = document.getElementById('task-title').value;
  const description = document.getElementById('task-desc').value;
  const category = document.getElementById('task-category').value;
  const dueDate = document.getElementById('task-due').value;
  const id = document.getElementById('task-id-field').value;

  const priorityEl = document.querySelector('.priority-selector .priority-option.selected');
  const priority = priorityEl ? priorityEl.getAttribute('data-priority') : 'medium';

  // Client Validation checks
  if (!title.trim()) {
    showToast('Task title is required', 'warning');
    return;
  }
  if (!category) {
    showToast('Please select a category', 'warning');
    return;
  }
  if (!dueDate) {
    showToast('Due date is required', 'warning');
    return;
  }

  const payload = { title, description, category, dueDate, priority };

  try {
    let res;
    if (id) {
      res = await API.put(`/tasks/${id}`, payload);
    } else {
      res = await API.post('/tasks', payload);
    }

    if (res.success) {
      showToast(id ? 'Task updated successfully!' : 'Task created successfully!', 'success');
      closeTaskModal();
      fetchAndRenderTasks();
    }
  } catch (err) {
    showToast(err.message || 'Failed to submit form', 'danger');
  }
}
