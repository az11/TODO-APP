import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getFilteredTasks,
  getTasksByTab,
  getStats,
  createTask,
  toggleTaskComplete,
  deleteTask,
  getTasksNeedingReminder,
  loadTasksFromStorage,
  saveTasksToStorage,
  getSwipeAction,
} from '../src/taskLogic.js';

// ── Test helpers ──

function makeTask(overrides = {}) {
  return {
    id: Date.now() + Math.random(),
    title: 'Test task',
    category: 'work',
    priority: 'medium',
    dueDate: '',
    dueTime: '',
    estimatedTime: '',
    notes: '',
    recurring: 'none',
    reminderTime: '15min',
    type: 'task',
    completed: false,
    createdAt: new Date().toISOString(),
    reminded: false,
    ...overrides,
  };
}

// ── getFilteredTasks ──

describe('getFilteredTasks', () => {
  const tasks = [
    makeTask({ title: 'Buy groceries', category: 'shopping', priority: 'high' }),
    makeTask({ title: 'Write report', category: 'work', priority: 'medium' }),
    makeTask({ title: 'Call doctor', category: 'health', priority: 'low' }),
    makeTask({ title: 'Buy present', category: 'shopping', priority: 'low' }),
  ];

  it('returns all tasks when no filters applied', () => {
    expect(getFilteredTasks(tasks)).toHaveLength(4);
  });

  it('filters by search query (case-insensitive)', () => {
    const result = getFilteredTasks(tasks, { searchQuery: 'buy' });
    expect(result).toHaveLength(2);
    expect(result.every(t => t.title.toLowerCase().includes('buy'))).toBe(true);
  });

  it('filters by category', () => {
    const result = getFilteredTasks(tasks, { filterCategory: 'shopping' });
    expect(result).toHaveLength(2);
    expect(result.every(t => t.category === 'shopping')).toBe(true);
  });

  it('filters by priority', () => {
    const result = getFilteredTasks(tasks, { filterPriority: 'low' });
    expect(result).toHaveLength(2);
    expect(result.every(t => t.priority === 'low')).toBe(true);
  });

  it('combines multiple filters', () => {
    const result = getFilteredTasks(tasks, {
      searchQuery: 'buy',
      filterCategory: 'shopping',
      filterPriority: 'high',
    });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Buy groceries');
  });

  it('returns empty array when nothing matches', () => {
    const result = getFilteredTasks(tasks, { searchQuery: 'nonexistent' });
    expect(result).toHaveLength(0);
  });

  it('returns empty array for empty task list', () => {
    expect(getFilteredTasks([])).toHaveLength(0);
  });
});

// ── getTasksByTab ──

describe('getTasksByTab', () => {
  // Fix the current date for deterministic tests
  const now = new Date(2026, 2, 7, 12, 0, 0); // March 7, 2026 noon
  const todayStr = '2026-03-07';
  const tomorrowStr = '2026-03-08';
  const nextWeekStr = '2026-03-15';
  const pastStr = '2026-03-05';

  const tasks = [
    makeTask({ id: 1, title: 'Past due', dueDate: pastStr, priority: 'low' }),
    makeTask({ id: 2, title: 'Today high', dueDate: todayStr, priority: 'high' }),
    makeTask({ id: 3, title: 'Today low', dueDate: todayStr, priority: 'low' }),
    makeTask({ id: 4, title: 'Tomorrow', dueDate: tomorrowStr, priority: 'medium' }),
    makeTask({ id: 5, title: 'Next week', dueDate: nextWeekStr, priority: 'medium' }),
    makeTask({ id: 6, title: 'No date', priority: 'medium' }),
    makeTask({ id: 7, title: 'Completed', completed: true, completedAt: now.toISOString() }),
    makeTask({ id: 8, title: 'Call task', type: 'call', dueDate: todayStr, priority: 'high' }),
    makeTask({ id: 9, title: 'Today medium', dueDate: todayStr, priority: 'medium' }),
    makeTask({ id: 10, title: 'Today medium 2', dueDate: todayStr, priority: 'medium' }),
  ];

  describe('today tab', () => {
    it('returns max 3 tasks', () => {
      const result = getTasksByTab(tasks, 'today', now);
      expect(result.length).toBeLessThanOrEqual(3);
    });

    it('sorts by priority (high first)', () => {
      const result = getTasksByTab(tasks, 'today', now);
      expect(result[0].priority).toBe('high');
    });

    it('excludes completed tasks', () => {
      const result = getTasksByTab(tasks, 'today', now);
      expect(result.every(t => !t.completed)).toBe(true);
    });

    it('includes tasks with no due date', () => {
      const onlyNoDate = [makeTask({ id: 99, title: 'No date task' })];
      const result = getTasksByTab(onlyNoDate, 'today', now);
      expect(result).toHaveLength(1);
    });

    it('includes overdue tasks (past due date)', () => {
      // Use a small task list so the overdue task isn't bumped by the top-3 limit
      const smallTasks = [
        makeTask({ id: 1, title: 'Past due', dueDate: pastStr, priority: 'low' }),
        makeTask({ id: 2, title: 'No date', priority: 'medium' }),
      ];
      const result = getTasksByTab(smallTasks, 'today', now);
      const ids = result.map(t => t.id);
      expect(ids).toContain(1);
    });
  });

  describe('week tab', () => {
    it('returns tasks within the next 7 days', () => {
      const result = getTasksByTab(tasks, 'week', now);
      expect(result.some(t => t.title === 'Tomorrow')).toBe(true);
    });

    it('excludes completed tasks', () => {
      const result = getTasksByTab(tasks, 'week', now);
      expect(result.every(t => !t.completed)).toBe(true);
    });

    it('excludes tasks beyond 7 days', () => {
      const result = getTasksByTab(tasks, 'week', now);
      expect(result.every(t => t.title !== 'Next week')).toBe(true);
    });

    it('sorts by due date', () => {
      const result = getTasksByTab(tasks, 'week', now);
      for (let i = 1; i < result.length; i++) {
        if (result[i].dueDate && result[i - 1].dueDate) {
          expect(new Date(result[i].dueDate) >= new Date(result[i - 1].dueDate)).toBe(true);
        }
      }
    });
  });

  describe('upcoming tab', () => {
    it('returns tasks beyond 7 days', () => {
      const result = getTasksByTab(tasks, 'upcoming', now);
      expect(result.some(t => t.title === 'Next week')).toBe(true);
    });

    it('excludes tasks within current week', () => {
      const result = getTasksByTab(tasks, 'upcoming', now);
      expect(result.every(t => t.title !== 'Tomorrow')).toBe(true);
    });
  });

  describe('calls tab', () => {
    it('returns only call-type tasks', () => {
      const result = getTasksByTab(tasks, 'calls', now);
      expect(result.every(t => t.type === 'call')).toBe(true);
    });

    it('excludes completed calls', () => {
      const tasksWithCompletedCall = [
        ...tasks,
        makeTask({ id: 99, title: 'Done call', type: 'call', completed: true }),
      ];
      const result = getTasksByTab(tasksWithCompletedCall, 'calls', now);
      expect(result.every(t => !t.completed)).toBe(true);
    });
  });

  describe('archive tab', () => {
    it('returns only completed tasks', () => {
      const result = getTasksByTab(tasks, 'archive', now);
      expect(result.every(t => t.completed)).toBe(true);
    });

    it('sorts by completion date descending', () => {
      const archiveTasks = [
        makeTask({ completed: true, completedAt: '2026-03-05T10:00:00Z' }),
        makeTask({ completed: true, completedAt: '2026-03-07T10:00:00Z' }),
        makeTask({ completed: true, completedAt: '2026-03-06T10:00:00Z' }),
      ];
      const result = getTasksByTab(archiveTasks, 'archive', now);
      expect(new Date(result[0].completedAt) >= new Date(result[1].completedAt)).toBe(true);
      expect(new Date(result[1].completedAt) >= new Date(result[2].completedAt)).toBe(true);
    });
  });

  describe('default tab', () => {
    it('returns all tasks unmodified', () => {
      const result = getTasksByTab(tasks, 'unknown', now);
      expect(result).toEqual(tasks);
    });
  });
});

// ── getStats ──

describe('getStats', () => {
  const now = new Date(2026, 2, 7, 12, 0, 0);

  it('returns zeros for empty task list', () => {
    const stats = getStats([], now);
    expect(stats).toEqual({
      total: 0,
      completed: 0,
      pending: 0,
      todayCompleted: 0,
      completionRate: 0,
    });
  });

  it('counts total, completed, and pending', () => {
    const tasks = [
      makeTask({ completed: false }),
      makeTask({ completed: true, completedAt: '2026-03-06T10:00:00Z' }),
      makeTask({ completed: true, completedAt: '2026-03-07T10:00:00Z' }),
    ];
    const stats = getStats(tasks, now);
    expect(stats.total).toBe(3);
    expect(stats.completed).toBe(2);
    expect(stats.pending).toBe(1);
  });

  it('counts tasks completed today', () => {
    const tasks = [
      makeTask({ completed: true, completedAt: '2026-03-07T08:00:00Z' }),
      makeTask({ completed: true, completedAt: '2026-03-07T15:00:00Z' }),
      makeTask({ completed: true, completedAt: '2026-03-06T10:00:00Z' }),
    ];
    const stats = getStats(tasks, now);
    expect(stats.todayCompleted).toBe(2);
  });

  it('calculates completion rate correctly', () => {
    const tasks = [
      makeTask({ completed: true, completedAt: now.toISOString() }),
      makeTask({ completed: false }),
      makeTask({ completed: false }),
      makeTask({ completed: true, completedAt: now.toISOString() }),
    ];
    const stats = getStats(tasks, now);
    expect(stats.completionRate).toBe(50);
  });

  it('handles completed task without completedAt for todayCompleted', () => {
    const tasks = [makeTask({ completed: true })]; // no completedAt
    const stats = getStats(tasks, now);
    expect(stats.todayCompleted).toBe(0);
    expect(stats.completed).toBe(1);
  });
});

// ── createTask ──

describe('createTask', () => {
  it('returns null for empty title', () => {
    expect(createTask({ title: '' })).toBeNull();
    expect(createTask({ title: '   ' })).toBeNull();
  });

  it('returns null for missing title', () => {
    expect(createTask({})).toBeNull();
  });

  it('creates task with correct defaults', () => {
    const task = createTask({ title: 'Test' });
    expect(task).toMatchObject({
      title: 'Test',
      category: 'work',
      priority: 'medium',
      completed: false,
      reminded: false,
      type: 'task',
    });
    expect(task.id).toBeDefined();
    expect(task.createdAt).toBeDefined();
  });

  it('uses provided values over defaults', () => {
    const task = createTask({
      title: 'Call someone',
      category: 'personal',
      priority: 'high',
      type: 'call',
    });
    expect(task.category).toBe('personal');
    expect(task.priority).toBe('high');
    expect(task.type).toBe('call');
  });
});

// ── toggleTaskComplete ──

describe('toggleTaskComplete', () => {
  it('marks an incomplete task as completed', () => {
    const tasks = [makeTask({ id: 1, completed: false })];
    const result = toggleTaskComplete(tasks, 1);
    expect(result[0].completed).toBe(true);
    expect(result[0].completedAt).toBeTruthy();
  });

  it('marks a completed task as incomplete', () => {
    const tasks = [makeTask({ id: 1, completed: true, completedAt: '2026-01-01' })];
    const result = toggleTaskComplete(tasks, 1);
    expect(result[0].completed).toBe(false);
    expect(result[0].completedAt).toBeNull();
  });

  it('does not affect other tasks', () => {
    const tasks = [
      makeTask({ id: 1, completed: false }),
      makeTask({ id: 2, completed: false }),
    ];
    const result = toggleTaskComplete(tasks, 1);
    expect(result[1].completed).toBe(false);
  });

  it('returns new array (immutable)', () => {
    const tasks = [makeTask({ id: 1 })];
    const result = toggleTaskComplete(tasks, 1);
    expect(result).not.toBe(tasks);
    expect(result[0]).not.toBe(tasks[0]);
  });
});

// ── deleteTask ──

describe('deleteTask', () => {
  it('removes the task with matching ID', () => {
    const tasks = [makeTask({ id: 1 }), makeTask({ id: 2 })];
    const result = deleteTask(tasks, 1);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(2);
  });

  it('returns all tasks if ID not found', () => {
    const tasks = [makeTask({ id: 1 })];
    const result = deleteTask(tasks, 999);
    expect(result).toHaveLength(1);
  });

  it('returns empty array when deleting last task', () => {
    const tasks = [makeTask({ id: 1 })];
    expect(deleteTask(tasks, 1)).toHaveLength(0);
  });
});

// ── getTasksNeedingReminder ──

describe('getTasksNeedingReminder', () => {
  // now = March 7, 2026 12:00
  const now = new Date(2026, 2, 7, 12, 0, 0);

  it('returns task due within 15min window', () => {
    const tasks = [
      makeTask({
        id: 1,
        dueDate: '2026-03-07',
        dueTime: '12:10',
        reminderTime: '15min',
      }),
    ];
    const result = getTasksNeedingReminder(tasks, now);
    expect(result).toContain(1);
  });

  it('does not return task outside 15min window', () => {
    const tasks = [
      makeTask({
        id: 1,
        dueDate: '2026-03-07',
        dueTime: '12:20',
        reminderTime: '15min',
      }),
    ];
    const result = getTasksNeedingReminder(tasks, now);
    expect(result).not.toContain(1);
  });

  it('returns task due within 1hour window', () => {
    const tasks = [
      makeTask({
        id: 1,
        dueDate: '2026-03-07',
        dueTime: '12:45',
        reminderTime: '1hour',
      }),
    ];
    const result = getTasksNeedingReminder(tasks, now);
    expect(result).toContain(1);
  });

  it('returns task due within 1day window', () => {
    const tasks = [
      makeTask({
        id: 1,
        dueDate: '2026-03-08',
        dueTime: '10:00',
        reminderTime: '1day',
      }),
    ];
    const result = getTasksNeedingReminder(tasks, now);
    expect(result).toContain(1);
  });

  it('skips completed tasks', () => {
    const tasks = [
      makeTask({
        id: 1,
        completed: true,
        dueDate: '2026-03-07',
        dueTime: '12:10',
        reminderTime: '15min',
      }),
    ];
    expect(getTasksNeedingReminder(tasks, now)).toHaveLength(0);
  });

  it('skips already reminded tasks', () => {
    const tasks = [
      makeTask({
        id: 1,
        reminded: true,
        dueDate: '2026-03-07',
        dueTime: '12:10',
        reminderTime: '15min',
      }),
    ];
    expect(getTasksNeedingReminder(tasks, now)).toHaveLength(0);
  });

  it('skips tasks without dueDate or dueTime', () => {
    const tasks = [
      makeTask({ id: 1, dueDate: '2026-03-07', dueTime: '' }),
      makeTask({ id: 2, dueDate: '', dueTime: '12:10' }),
    ];
    expect(getTasksNeedingReminder(tasks, now)).toHaveLength(0);
  });

  it('skips tasks already past due (timeDiff <= 0)', () => {
    const tasks = [
      makeTask({
        id: 1,
        dueDate: '2026-03-07',
        dueTime: '11:00', // already past
        reminderTime: '15min',
      }),
    ];
    expect(getTasksNeedingReminder(tasks, now)).toHaveLength(0);
  });
});

// ── localStorage persistence ──

describe('loadTasksFromStorage', () => {
  it('returns empty array when storage is empty', () => {
    const storage = { getItem: () => null };
    expect(loadTasksFromStorage(storage)).toEqual([]);
  });

  it('loads valid JSON array', () => {
    const tasks = [{ id: 1, title: 'Test' }];
    const storage = { getItem: () => JSON.stringify(tasks) };
    expect(loadTasksFromStorage(storage)).toEqual(tasks);
  });

  it('returns empty array for corrupted JSON', () => {
    const storage = { getItem: () => 'not valid json {{{' };
    expect(loadTasksFromStorage(storage)).toEqual([]);
  });

  it('returns empty array if stored value is not an array', () => {
    const storage = { getItem: () => JSON.stringify({ key: 'value' }) };
    expect(loadTasksFromStorage(storage)).toEqual([]);
  });

  it('returns empty array if getItem throws', () => {
    const storage = {
      getItem: () => {
        throw new Error('storage error');
      },
    };
    expect(loadTasksFromStorage(storage)).toEqual([]);
  });
});

describe('saveTasksToStorage', () => {
  it('saves tasks as JSON string', () => {
    const tasks = [{ id: 1, title: 'Test' }];
    const storage = { setItem: vi.fn() };
    saveTasksToStorage(tasks, storage);
    expect(storage.setItem).toHaveBeenCalledWith('todoTasks', JSON.stringify(tasks));
  });
});

// ── getSwipeAction ──

describe('getSwipeAction', () => {
  it('returns "delete" for left swipe exceeding threshold', () => {
    expect(getSwipeAction(200, 100)).toBe('delete');
  });

  it('returns "complete" for right swipe exceeding threshold', () => {
    expect(getSwipeAction(100, 200)).toBe('complete');
  });

  it('returns null for small swipe', () => {
    expect(getSwipeAction(100, 150)).toBeNull();
  });

  it('returns null for exact threshold (not exceeded)', () => {
    expect(getSwipeAction(100, 175)).toBeNull();
  });

  it('respects custom threshold', () => {
    expect(getSwipeAction(100, 160, 50)).toBe('complete');
    expect(getSwipeAction(100, 140, 50)).toBeNull();
  });
});
