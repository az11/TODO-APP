/**
 * Filter tasks by search query, category, and priority.
 */
export function getFilteredTasks(tasks, { searchQuery = '', filterCategory = 'all', filterPriority = 'all' } = {}) {
  return tasks.filter(task => {
    if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (filterCategory !== 'all' && task.category !== filterCategory) {
      return false;
    }
    if (filterPriority !== 'all' && task.priority !== filterPriority) {
      return false;
    }
    return true;
  });
}

/**
 * Get tasks for a specific tab view.
 * @param {Array} filteredTasks - Already filtered tasks
 * @param {string} activeTab - One of: 'today', 'week', 'upcoming', 'calls', 'archive'
 * @param {Date} [now] - Current date (injectable for testing)
 */
export function getTasksByTab(filteredTasks, activeTab, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekEnd = new Date(today);
  weekEnd.setDate(today.getDate() + 7);

  switch (activeTab) {
    case 'today':
      return filteredTasks
        .filter(task => !task.completed)
        .filter(task => {
          if (!task.dueDate) return true;
          const taskDate = new Date(task.dueDate);
          return taskDate <= today;
        })
        .sort((a, b) => {
          const priorityOrder = { high: 0, medium: 1, low: 2 };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        })
        .slice(0, 3);

    case 'week':
      return filteredTasks
        .filter(task => !task.completed)
        .filter(task => {
          if (!task.dueDate) return true;
          const taskDate = new Date(task.dueDate);
          return taskDate >= today && taskDate < weekEnd;
        })
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    case 'upcoming':
      return filteredTasks
        .filter(task => !task.completed)
        .filter(task => {
          if (!task.dueDate) return true;
          const taskDate = new Date(task.dueDate);
          return taskDate >= weekEnd;
        })
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    case 'calls':
      return filteredTasks
        .filter(task => !task.completed && task.type === 'call')
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    case 'archive':
      return filteredTasks
        .filter(task => task.completed)
        .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

    default:
      return filteredTasks;
  }
}

/**
 * Calculate statistics from tasks.
 * @param {Array} tasks
 * @param {Date} [now] - Current date (injectable for testing)
 */
export function getStats(tasks, now = new Date()) {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const todayCompleted = tasks.filter(t => {
    if (!t.completed || !t.completedAt) return false;
    const completedDate = new Date(t.completedAt);
    return completedDate.toDateString() === now.toDateString();
  }).length;

  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return { total, completed, pending, todayCompleted, completionRate };
}

/**
 * Create a new task object from form data.
 * Returns null if title is empty.
 */
export function createTask(formData) {
  if (!formData.title || !formData.title.trim()) return null;

  return {
    id: Date.now(),
    title: formData.title,
    category: formData.category || 'work',
    priority: formData.priority || 'medium',
    dueDate: formData.dueDate || '',
    dueTime: formData.dueTime || '',
    estimatedTime: formData.estimatedTime || '',
    notes: formData.notes || '',
    recurring: formData.recurring || 'none',
    reminderTime: formData.reminderTime || '15min',
    type: formData.type || 'task',
    completed: false,
    createdAt: new Date().toISOString(),
    reminded: false,
  };
}

/**
 * Toggle a task's completed status.
 */
export function toggleTaskComplete(tasks, id) {
  return tasks.map(task =>
    task.id === id
      ? { ...task, completed: !task.completed, completedAt: !task.completed ? new Date().toISOString() : null }
      : task
  );
}

/**
 * Delete a task by ID.
 */
export function deleteTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}

/**
 * Check which tasks need reminders.
 * Returns an array of task IDs that should be reminded.
 */
export function getTasksNeedingReminder(tasks, now = new Date()) {
  const idsToRemind = [];

  tasks.forEach(task => {
    if (!task.completed && task.dueDate && task.dueTime && !task.reminded) {
      const taskDateTime = new Date(`${task.dueDate}T${task.dueTime}`);
      const timeDiff = taskDateTime - now;

      let reminderMs = 0;
      switch (task.reminderTime) {
        case '15min': reminderMs = 15 * 60 * 1000; break;
        case '1hour': reminderMs = 60 * 60 * 1000; break;
        case '1day': reminderMs = 24 * 60 * 60 * 1000; break;
      }

      if (timeDiff > 0 && timeDiff <= reminderMs) {
        idsToRemind.push(task.id);
      }
    }
  });

  return idsToRemind;
}

/**
 * Safely load tasks from localStorage.
 * Returns an empty array on failure (fixes the crash-on-corrupt-data bug).
 */
export function loadTasksFromStorage(storage = localStorage) {
  try {
    const saved = storage.getItem('todoTasks');
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Save tasks to localStorage.
 */
export function saveTasksToStorage(tasks, storage = localStorage) {
  storage.setItem('todoTasks', JSON.stringify(tasks));
}

/**
 * Determine swipe action based on touch coordinates.
 * Returns 'delete', 'complete', or null.
 */
export function getSwipeAction(touchStart, touchEnd, threshold = 75) {
  if (touchStart - touchEnd > threshold) return 'delete';
  if (touchEnd - touchStart > threshold) return 'complete';
  return null;
}
