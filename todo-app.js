import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Bell, Plus, Search, Settings, CheckCircle2, Circle, Phone, Calendar, Clock, Tag, Trash2, Filter, BarChart3, Archive, Star, ChevronDown, X, Lock } from 'lucide-react';

// Hash a string with SHA-256 so the password / security answer are never
// stored in plain text in localStorage. Returns a hex string.
const hashText = async text => {
  const data = new TextEncoder().encode(text);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
};
const TodoApp = () => {
  const [activeTab, setActiveTab] = useState('today');
  const [tasks, setTasks] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [darkMode, setDarkMode] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // App lock (PIN/password) state
  const [appLock, setAppLock] = useState(null); // { passwordHash, securityQuestion, securityAnswerHash }
  const [isLocked, setIsLocked] = useState(false);
  const [showLockModal, setShowLockModal] = useState(false);
  const [unlockInput, setUnlockInput] = useState('');
  const [lockError, setLockError] = useState('');
  const [forgotMode, setForgotMode] = useState(false); // reset flow on the lock screen
  const [resetAnswer, setResetAnswer] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [lockForm, setLockForm] = useState({
    current: '',
    password: '',
    confirm: '',
    question: '',
    answer: ''
  });

  // New task form state
  const [newTask, setNewTask] = useState({
    title: '',
    category: 'work',
    priority: 'medium',
    dueDate: '',
    dueTime: '',
    estimatedTime: '',
    notes: '',
    recurring: 'none',
    reminderTime: '15min',
    type: 'task' // task or call
  });

  // Categories
  const categories = [{
    id: 'work',
    label: 'Delo',
    color: 'bg-blue-500',
    icon: '💼'
  }, {
    id: 'personal',
    label: 'Osebno',
    color: 'bg-green-500',
    icon: '🏠'
  }, {
    id: 'shopping',
    label: 'Nakupi',
    color: 'bg-purple-500',
    icon: '🛒'
  }, {
    id: 'health',
    label: 'Zdravje',
    color: 'bg-red-500',
    icon: '❤️'
  }, {
    id: 'finance',
    label: 'Finance',
    color: 'bg-yellow-500',
    icon: '💰'
  }, {
    id: 'other',
    label: 'Ostalo',
    color: 'bg-gray-500',
    icon: '📌'
  }];

  // Load tasks from localStorage on mount
  useEffect(() => {
    const savedTasks = localStorage.getItem('todoTasks');
    if (savedTasks) {
      setTasks(JSON.parse(savedTasks));
    }

    // Restore the app lock and lock the app until the user enters the password
    const savedLock = localStorage.getItem('todoAppLock');
    if (savedLock) {
      setAppLock(JSON.parse(savedLock));
      setIsLocked(true);
    }

    // Check for due reminders every minute
    const intervalId = setInterval(checkReminders, 60000);
    return () => clearInterval(intervalId);
  }, []);

  // Save tasks to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('todoTasks', JSON.stringify(tasks));
  }, [tasks]);

  // Check for due reminders
  const checkReminders = () => {
    const now = new Date();
    tasks.forEach(task => {
      if (!task.completed && task.dueDate && task.dueTime && notificationsEnabled) {
        const taskDateTime = new Date(`${task.dueDate}T${task.dueTime}`);
        const timeDiff = taskDateTime - now;

        // Remind based on user preference
        let reminderMs = 0;
        switch (task.reminderTime) {
          case '15min':
            reminderMs = 15 * 60 * 1000;
            break;
          case '1hour':
            reminderMs = 60 * 60 * 1000;
            break;
          case '1day':
            reminderMs = 24 * 60 * 60 * 1000;
            break;
        }
        if (timeDiff > 0 && timeDiff <= reminderMs && !task.reminded) {
          playNotificationSound();
          showNotification(task);
          // Mark as reminded
          setTasks(prev => prev.map(t => t.id === task.id ? {
            ...t,
            reminded: true
          } : t));
        }
      }
    });
  };

  // Play notification sound
  const playNotificationSound = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);

    // Vibrate if supported (iOS Safari partial support)
    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }
  };

  // Show notification
  const showNotification = task => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Opomnik za nalogo', {
        body: task.title,
        icon: '✅',
        badge: '✅'
      });
    }
  };

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Add new task
  const addTask = () => {
    if (!newTask.title.trim()) return;
    const task = {
      id: Date.now(),
      ...newTask,
      completed: false,
      createdAt: new Date().toISOString(),
      reminded: false
    };
    setTasks(prev => [task, ...prev]);
    setNewTask({
      title: '',
      category: 'work',
      priority: 'medium',
      dueDate: '',
      dueTime: '',
      estimatedTime: '',
      notes: '',
      recurring: 'none',
      reminderTime: '15min',
      type: 'task'
    });
    setShowAddModal(false);
    playNotificationSound();
  };

  // Toggle task completion
  const toggleComplete = id => {
    setTasks(prev => prev.map(task => task.id === id ? {
      ...task,
      completed: !task.completed,
      completedAt: !task.completed ? new Date().toISOString() : null
    } : task));
    playNotificationSound();
  };

  // Delete task
  const deleteTask = id => {
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  // --- App lock / password reset ---

  // Persist (or clear) the lock config in localStorage and state.
  const persistLock = config => {
    if (config) {
      localStorage.setItem('todoAppLock', JSON.stringify(config));
    } else {
      localStorage.removeItem('todoAppLock');
    }
    setAppLock(config);
  };
  const resetLockForm = () => {
    setLockForm({
      current: '',
      password: '',
      confirm: '',
      question: '',
      answer: ''
    });
    setLockError('');
  };

  // Set a new password / change an existing one (from the settings modal).
  const handleSaveLock = async () => {
    setLockError('');

    // Changing an existing password requires the current one.
    if (appLock) {
      const currentHash = await hashText(lockForm.current);
      if (currentHash !== appLock.passwordHash) {
        setLockError('Napačno trenutno geslo.');
        return;
      }
    }
    if (lockForm.password.length < 4) {
      setLockError('Geslo mora imeti vsaj 4 znake.');
      return;
    }
    if (lockForm.password !== lockForm.confirm) {
      setLockError('Gesli se ne ujemata.');
      return;
    }
    if (!lockForm.question.trim() || !lockForm.answer.trim()) {
      setLockError('Vnesi varnostno vprašanje in odgovor (za ponastavitev gesla).');
      return;
    }
    persistLock({
      passwordHash: await hashText(lockForm.password),
      securityQuestion: lockForm.question.trim(),
      securityAnswerHash: await hashText(lockForm.answer.trim().toLowerCase())
    });
    resetLockForm();
    setShowLockModal(false);
  };

  // Remove the lock entirely (requires the current password).
  const handleRemoveLock = async () => {
    setLockError('');
    const currentHash = await hashText(lockForm.current);
    if (currentHash !== appLock.passwordHash) {
      setLockError('Napačno trenutno geslo.');
      return;
    }
    persistLock(null);
    resetLockForm();
    setShowLockModal(false);
  };

  // Unlock the app from the lock screen.
  const handleUnlock = async () => {
    const inputHash = await hashText(unlockInput);
    if (inputHash === appLock.passwordHash) {
      setIsLocked(false);
      setUnlockInput('');
      setLockError('');
    } else {
      setLockError('Napačno geslo.');
    }
  };

  // Reset the password via the security question (the "forgot password" flow).
  const handleResetPassword = async () => {
    setLockError('');
    const answerHash = await hashText(resetAnswer.trim().toLowerCase());
    if (answerHash !== appLock.securityAnswerHash) {
      setLockError('Napačen odgovor na varnostno vprašanje.');
      return;
    }
    if (resetNewPassword.length < 4) {
      setLockError('Novo geslo mora imeti vsaj 4 znake.');
      return;
    }
    persistLock({
      ...appLock,
      passwordHash: await hashText(resetNewPassword)
    });
    // Successful reset also unlocks the app.
    setIsLocked(false);
    setForgotMode(false);
    setResetAnswer('');
    setResetNewPassword('');
    setUnlockInput('');
    setLockError('');
  };

  // Get filtered tasks
  const getFilteredTasks = () => {
    let filtered = tasks.filter(task => {
      // Search filter
      if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }

      // Category filter
      if (filterCategory !== 'all' && task.category !== filterCategory) {
        return false;
      }

      // Priority filter
      if (filterPriority !== 'all' && task.priority !== filterPriority) {
        return false;
      }
      return true;
    });
    return filtered;
  };

  // Get tasks by tab
  const getTasksByTab = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekEnd = new Date(today);
    weekEnd.setDate(today.getDate() + 7);
    let filtered = getFilteredTasks();
    switch (activeTab) {
      case 'today':
        // Top 3 tasks for today
        return filtered.filter(task => !task.completed).filter(task => {
          if (!task.dueDate) return true;
          const taskDate = new Date(task.dueDate);
          return taskDate <= today;
        }).sort((a, b) => {
          const priorityOrder = {
            high: 0,
            medium: 1,
            low: 2
          };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }).slice(0, 3);
      case 'week':
        // Tasks for this week
        return filtered.filter(task => !task.completed).filter(task => {
          if (!task.dueDate) return true;
          const taskDate = new Date(task.dueDate);
          return taskDate >= today && taskDate < weekEnd;
        }).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      case 'upcoming':
        // Tasks beyond this week
        return filtered.filter(task => !task.completed).filter(task => {
          if (!task.dueDate) return true;
          const taskDate = new Date(task.dueDate);
          return taskDate >= weekEnd;
        }).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      case 'calls':
        // Phone calls
        return filtered.filter(task => !task.completed && task.type === 'call').sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      case 'archive':
        // Completed tasks
        return filtered.filter(task => task.completed).sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
      default:
        return filtered;
    }
  };

  // Get statistics
  const getStats = () => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const todayCompleted = tasks.filter(t => {
      if (!t.completed || !t.completedAt) return false;
      const completedDate = new Date(t.completedAt);
      const today = new Date();
      return completedDate.toDateString() === today.toDateString();
    }).length;
    const completionRate = total > 0 ? Math.round(completed / total * 100) : 0;
    return {
      total,
      completed,
      pending,
      todayCompleted,
      completionRate
    };
  };

  // Get category from ID
  const getCategoryInfo = categoryId => {
    return categories.find(c => c.id === categoryId) || categories[categories.length - 1];
  };

  // Priority badge
  const PriorityBadge = ({
    priority
  }) => {
    const colors = {
      high: 'bg-red-500',
      medium: 'bg-yellow-500',
      low: 'bg-green-500'
    };
    const labels = {
      high: 'Visoka',
      medium: 'Srednja',
      low: 'Nizka'
    };
    return /*#__PURE__*/React.createElement("span", {
      className: `px-2 py-1 rounded-full text-xs ${colors[priority]} text-white`
    }, labels[priority]);
  };

  // Task item component
  const TaskItem = ({
    task
  }) => {
    const category = getCategoryInfo(task.category);
    const [touchStart, setTouchStart] = useState(0);
    const [touchEnd, setTouchEnd] = useState(0);
    const handleTouchStart = e => {
      setTouchStart(e.targetTouches[0].clientX);
    };
    const handleTouchMove = e => {
      setTouchEnd(e.targetTouches[0].clientX);
    };
    const handleTouchEnd = () => {
      if (touchStart - touchEnd > 75) {
        // Swiped left - delete
        deleteTask(task.id);
      }
      if (touchEnd - touchStart > 75) {
        // Swiped right - complete
        toggleComplete(task.id);
      }
    };
    return /*#__PURE__*/React.createElement("div", {
      className: `p-4 rounded-xl mb-3 ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm border ${darkMode ? 'border-gray-700' : 'border-gray-100'} transition-all`,
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-start gap-3"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => toggleComplete(task.id),
      className: "mt-1 flex-shrink-0"
    }, task.completed ? /*#__PURE__*/React.createElement(CheckCircle2, {
      className: "w-6 h-6 text-green-500"
    }) : /*#__PURE__*/React.createElement(Circle, {
      className: "w-6 h-6 text-gray-400"
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 mb-1"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-lg"
    }, category.icon), /*#__PURE__*/React.createElement("h3", {
      className: `font-semibold ${task.completed ? 'line-through text-gray-400' : darkMode ? 'text-white' : 'text-gray-900'}`
    }, task.title), task.type === 'call' && /*#__PURE__*/React.createElement(Phone, {
      className: "w-4 h-4 text-blue-500"
    })), task.notes && /*#__PURE__*/React.createElement("p", {
      className: `text-sm mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`
    }, task.notes), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap gap-2 items-center"
    }, /*#__PURE__*/React.createElement(PriorityBadge, {
      priority: task.priority
    }), /*#__PURE__*/React.createElement("span", {
      className: `text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`
    }, category.label), task.dueDate && /*#__PURE__*/React.createElement("span", {
      className: `text-xs flex items-center gap-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`
    }, /*#__PURE__*/React.createElement(Calendar, {
      className: "w-3 h-3"
    }), new Date(task.dueDate).toLocaleDateString('sl-SI')), task.dueTime && /*#__PURE__*/React.createElement("span", {
      className: `text-xs flex items-center gap-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`
    }, /*#__PURE__*/React.createElement(Clock, {
      className: "w-3 h-3"
    }), task.dueTime), task.estimatedTime && /*#__PURE__*/React.createElement("span", {
      className: `text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`
    }, "\u23F1\uFE0F ", task.estimatedTime, " min"))), /*#__PURE__*/React.createElement("button", {
      onClick: () => deleteTask(task.id),
      className: "flex-shrink-0 text-red-500 hover:text-red-600"
    }, /*#__PURE__*/React.createElement(Trash2, {
      className: "w-5 h-5"
    }))));
  };

  // Lock screen — shown instead of the app while it is locked.
  if (isLocked && appLock) {
    return /*#__PURE__*/React.createElement("div", {
      className: `min-h-screen flex items-center justify-center p-6 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: `w-full max-w-sm rounded-3xl p-6 shadow-xl ${darkMode ? 'bg-gray-800' : 'bg-white'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center mb-6"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center mb-3"
    }, /*#__PURE__*/React.createElement(Lock, {
      className: "w-8 h-8 text-white"
    })), /*#__PURE__*/React.createElement("h2", {
      className: `text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`
    }, forgotMode ? 'Ponastavi geslo' : 'Aplikacija zaklenjena')), !forgotMode ? /*#__PURE__*/React.createElement("div", {
      className: "space-y-4"
    }, /*#__PURE__*/React.createElement("input", {
      type: "password",
      inputMode: "numeric",
      placeholder: "Vnesi geslo",
      value: unlockInput,
      onChange: e => {
        setUnlockInput(e.target.value);
        setLockError('');
      },
      onKeyDown: e => {
        if (e.key === 'Enter') handleUnlock();
      },
      autoFocus: true,
      className: `w-full p-3 rounded-xl border text-center ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
    }), lockError && /*#__PURE__*/React.createElement("p", {
      className: "text-sm text-red-500 text-center"
    }, lockError), /*#__PURE__*/React.createElement("button", {
      onClick: handleUnlock,
      className: "w-full py-3 bg-blue-500 text-white rounded-xl font-semibold"
    }, "\uD83D\uDD13 Odkleni"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setForgotMode(true);
        setLockError('');
      },
      className: "w-full text-sm text-blue-500 font-medium"
    }, "Pozabljeno geslo?")) : /*#__PURE__*/React.createElement("div", {
      className: "space-y-4"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
      className: `block mb-2 text-sm font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`
    }, appLock.securityQuestion), /*#__PURE__*/React.createElement("input", {
      type: "text",
      placeholder: "Odgovor",
      value: resetAnswer,
      onChange: e => {
        setResetAnswer(e.target.value);
        setLockError('');
      },
      className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
    })), /*#__PURE__*/React.createElement("input", {
      type: "password",
      inputMode: "numeric",
      placeholder: "Novo geslo (vsaj 4 znake)",
      value: resetNewPassword,
      onChange: e => {
        setResetNewPassword(e.target.value);
        setLockError('');
      },
      className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
    }), lockError && /*#__PURE__*/React.createElement("p", {
      className: "text-sm text-red-500 text-center"
    }, lockError), /*#__PURE__*/React.createElement("button", {
      onClick: handleResetPassword,
      className: "w-full py-3 bg-blue-500 text-white rounded-xl font-semibold"
    }, "Ponastavi in odkleni"), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setForgotMode(false);
        setResetAnswer('');
        setResetNewPassword('');
        setLockError('');
      },
      className: "w-full text-sm text-blue-500 font-medium"
    }, "Nazaj na prijavo"))));
  }
  const displayTasks = getTasksByTab();
  const stats = getStats();
  return /*#__PURE__*/React.createElement("div", {
    className: `min-h-screen ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100'} pb-24`
  }, /*#__PURE__*/React.createElement("div", {
    className: `${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg sticky top-0 z-10`
  }, /*#__PURE__*/React.createElement("div", {
    className: "p-4 safe-top"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-4"
  }, /*#__PURE__*/React.createElement("h1", {
    className: `text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`
  }, activeTab === 'today' && '⭐ Danes - Top 3', activeTab === 'week' && '📅 Ta teden', activeTab === 'upcoming' && '🔮 Prihodnje', activeTab === 'calls' && '📞 Klici', activeTab === 'archive' && '📦 Arhiv'), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowStatsModal(true),
    className: `p-2 rounded-full ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`
  }, /*#__PURE__*/React.createElement(BarChart3, {
    className: `w-5 h-5 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      resetLockForm();
      setShowLockModal(true);
    },
    className: `p-2 rounded-full ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`
  }, /*#__PURE__*/React.createElement(Lock, {
    className: `w-5 h-5 ${appLock ? 'text-blue-500' : darkMode ? 'text-gray-300' : 'text-gray-700'}`
  })), /*#__PURE__*/React.createElement("button", {
    onClick: () => setDarkMode(!darkMode),
    className: `p-2 rounded-full ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`
  }, darkMode ? '🌙' : '☀️'))), /*#__PURE__*/React.createElement("div", {
    className: "relative mb-3"
  }, /*#__PURE__*/React.createElement(Search, {
    className: `absolute left-3 top-3 w-5 h-5 ${darkMode ? 'text-gray-400' : 'text-gray-400'}`
  }), /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "Iskanje nalog...",
    value: searchQuery,
    onChange: e => setSearchQuery(e.target.value),
    className: `w-full pl-10 pr-4 py-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowFilterModal(true),
    className: `flex-1 py-2 px-4 rounded-lg flex items-center justify-center gap-2 ${darkMode ? 'bg-gray-700' : 'bg-blue-500'} text-white`
  }, /*#__PURE__*/React.createElement(Filter, {
    className: "w-4 h-4"
  }), "Filter"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setActiveTab('archive'),
    className: `py-2 px-4 rounded-lg flex items-center gap-2 ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} ${darkMode ? 'text-white' : 'text-gray-700'}`
  }, /*#__PURE__*/React.createElement(Archive, {
    className: "w-4 h-4"
  }), "Arhiv")))), /*#__PURE__*/React.createElement("div", {
    className: "p-4"
  }, activeTab === 'today' && /*#__PURE__*/React.createElement("div", {
    className: `mb-4 p-4 rounded-xl ${darkMode ? 'bg-yellow-900/20 border border-yellow-700' : 'bg-yellow-50 border border-yellow-200'}`
  }, /*#__PURE__*/React.createElement("p", {
    className: `text-sm ${darkMode ? 'text-yellow-300' : 'text-yellow-800'}`
  }, "\uD83D\uDCAA ", /*#__PURE__*/React.createElement("strong", null, "Focus Mode:"), " Osredoto\u010Di se na 3 najpomembnej\u0161e naloge danes!")), displayTasks.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: `text-center py-12 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-6xl mb-4"
  }, "\u2728"), /*#__PURE__*/React.createElement("p", {
    className: "text-lg"
  }, "Ni nalog za prikaz"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm mt-2"
  }, "Dodaj novo nalogo z gumbom +")) : /*#__PURE__*/React.createElement("div", null, displayTasks.map(task => /*#__PURE__*/React.createElement(TaskItem, {
    key: task.id,
    task: task
  })))), showAddModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end"
  }, /*#__PURE__*/React.createElement("div", {
    className: `w-full ${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-t-3xl p-6 safe-bottom max-h-[90vh] overflow-y-auto`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-6"
  }, /*#__PURE__*/React.createElement("h2", {
    className: `text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`
  }, "Nova naloga"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowAddModal(false)
  }, /*#__PURE__*/React.createElement(X, {
    className: `w-6 h-6 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "Naslov naloge *",
    value: newTask.title,
    onChange: e => setNewTask({
      ...newTask,
      title: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
  }), /*#__PURE__*/React.createElement("select", {
    value: newTask.type,
    onChange: e => setNewTask({
      ...newTask,
      type: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }, /*#__PURE__*/React.createElement("option", {
    value: "task"
  }, "\uD83D\uDCCB Naloga"), /*#__PURE__*/React.createElement("option", {
    value: "call"
  }, "\uD83D\uDCDE Klic")), /*#__PURE__*/React.createElement("select", {
    value: newTask.category,
    onChange: e => setNewTask({
      ...newTask,
      category: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }, categories.map(cat => /*#__PURE__*/React.createElement("option", {
    key: cat.id,
    value: cat.id
  }, cat.icon, " ", cat.label))), /*#__PURE__*/React.createElement("select", {
    value: newTask.priority,
    onChange: e => setNewTask({
      ...newTask,
      priority: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }, /*#__PURE__*/React.createElement("option", {
    value: "high"
  }, "\uD83D\uDD34 Visoka prioriteta"), /*#__PURE__*/React.createElement("option", {
    value: "medium"
  }, "\uD83D\uDFE1 Srednja prioriteta"), /*#__PURE__*/React.createElement("option", {
    value: "low"
  }, "\uD83D\uDFE2 Nizka prioriteta")), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-2 gap-3"
  }, /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: newTask.dueDate,
    onChange: e => setNewTask({
      ...newTask,
      dueDate: e.target.value
    }),
    className: `p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }), /*#__PURE__*/React.createElement("input", {
    type: "time",
    value: newTask.dueTime,
    onChange: e => setNewTask({
      ...newTask,
      dueTime: e.target.value
    }),
    className: `p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  })), /*#__PURE__*/React.createElement("input", {
    type: "number",
    placeholder: "Ocenjeno trajanje (min)",
    value: newTask.estimatedTime,
    onChange: e => setNewTask({
      ...newTask,
      estimatedTime: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }), /*#__PURE__*/React.createElement("select", {
    value: newTask.reminderTime,
    onChange: e => setNewTask({
      ...newTask,
      reminderTime: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }, /*#__PURE__*/React.createElement("option", {
    value: "15min"
  }, "\uD83D\uDD14 Opomni 15 min prej"), /*#__PURE__*/React.createElement("option", {
    value: "1hour"
  }, "\uD83D\uDD14 Opomni 1 uro prej"), /*#__PURE__*/React.createElement("option", {
    value: "1day"
  }, "\uD83D\uDD14 Opomni 1 dan prej")), /*#__PURE__*/React.createElement("select", {
    value: newTask.recurring,
    onChange: e => setNewTask({
      ...newTask,
      recurring: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }, /*#__PURE__*/React.createElement("option", {
    value: "none"
  }, "\uD83D\uDD04 Brez ponavljanja"), /*#__PURE__*/React.createElement("option", {
    value: "daily"
  }, "\uD83D\uDD04 Dnevno"), /*#__PURE__*/React.createElement("option", {
    value: "weekly"
  }, "\uD83D\uDD04 Tedensko"), /*#__PURE__*/React.createElement("option", {
    value: "monthly"
  }, "\uD83D\uDD04 Mese\u010Dno")), /*#__PURE__*/React.createElement("textarea", {
    placeholder: "Opombe...",
    value: newTask.notes,
    onChange: e => setNewTask({
      ...newTask,
      notes: e.target.value
    }),
    rows: "3",
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
  }), /*#__PURE__*/React.createElement("button", {
    onClick: addTask,
    disabled: !newTask.title.trim(),
    className: "w-full py-4 bg-blue-500 text-white rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
  }, "\u2705 Dodaj nalogo")))), showFilterModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end"
  }, /*#__PURE__*/React.createElement("div", {
    className: `w-full ${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-t-3xl p-6 safe-bottom`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-6"
  }, /*#__PURE__*/React.createElement("h2", {
    className: `text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`
  }, "Filtri"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowFilterModal(false)
  }, /*#__PURE__*/React.createElement(X, {
    className: `w-6 h-6 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: `block mb-2 font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`
  }, "Kategorija"), /*#__PURE__*/React.createElement("select", {
    value: filterCategory,
    onChange: e => setFilterCategory(e.target.value),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }, /*#__PURE__*/React.createElement("option", {
    value: "all"
  }, "Vse kategorije"), categories.map(cat => /*#__PURE__*/React.createElement("option", {
    key: cat.id,
    value: cat.id
  }, cat.icon, " ", cat.label)))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: `block mb-2 font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`
  }, "Prioriteta"), /*#__PURE__*/React.createElement("select", {
    value: filterPriority,
    onChange: e => setFilterPriority(e.target.value),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'}`
  }, /*#__PURE__*/React.createElement("option", {
    value: "all"
  }, "Vse prioritete"), /*#__PURE__*/React.createElement("option", {
    value: "high"
  }, "\uD83D\uDD34 Visoka"), /*#__PURE__*/React.createElement("option", {
    value: "medium"
  }, "\uD83D\uDFE1 Srednja"), /*#__PURE__*/React.createElement("option", {
    value: "low"
  }, "\uD83D\uDFE2 Nizka"))), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setFilterCategory('all');
      setFilterPriority('all');
    },
    className: `w-full py-3 ${darkMode ? 'bg-gray-700' : 'bg-gray-200'} ${darkMode ? 'text-white' : 'text-gray-900'} rounded-xl font-semibold`
  }, "Ponastavi filtre")))), showStatsModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end"
  }, /*#__PURE__*/React.createElement("div", {
    className: `w-full ${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-t-3xl p-6 safe-bottom`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-6"
  }, /*#__PURE__*/React.createElement("h2", {
    className: `text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`
  }, "\uD83D\uDCCA Statistika"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowStatsModal(false)
  }, /*#__PURE__*/React.createElement(X, {
    className: `w-6 h-6 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: `p-4 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-blue-50'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: `${darkMode ? 'text-gray-300' : 'text-gray-600'}`
  }, "Skupaj nalog"), /*#__PURE__*/React.createElement("span", {
    className: `text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`
  }, stats.total))), /*#__PURE__*/React.createElement("div", {
    className: `p-4 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-green-50'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: `${darkMode ? 'text-gray-300' : 'text-gray-600'}`
  }, "\u2705 Dokon\u010Dano"), /*#__PURE__*/React.createElement("span", {
    className: "text-2xl font-bold text-green-500"
  }, stats.completed))), /*#__PURE__*/React.createElement("div", {
    className: `p-4 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-yellow-50'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: `${darkMode ? 'text-gray-300' : 'text-gray-600'}`
  }, "\u23F3 V teku"), /*#__PURE__*/React.createElement("span", {
    className: "text-2xl font-bold text-yellow-500"
  }, stats.pending))), /*#__PURE__*/React.createElement("div", {
    className: `p-4 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-purple-50'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: `${darkMode ? 'text-gray-300' : 'text-gray-600'}`
  }, "\uD83C\uDFAF Danes dokon\u010Dano"), /*#__PURE__*/React.createElement("span", {
    className: "text-2xl font-bold text-purple-500"
  }, stats.todayCompleted))), /*#__PURE__*/React.createElement("div", {
    className: `p-4 rounded-xl ${darkMode ? 'bg-gray-700' : 'bg-indigo-50'}`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: `${darkMode ? 'text-gray-300' : 'text-gray-600'}`
  }, "\uD83D\uDCC8 Stopnja dokon\u010Danja"), /*#__PURE__*/React.createElement("span", {
    className: "text-2xl font-bold text-indigo-500"
  }, stats.completionRate, "%")), /*#__PURE__*/React.createElement("div", {
    className: `w-full h-2 rounded-full ${darkMode ? 'bg-gray-600' : 'bg-gray-200'} overflow-hidden`
  }, /*#__PURE__*/React.createElement("div", {
    className: "h-full bg-indigo-500 transition-all duration-500",
    style: {
      width: `${stats.completionRate}%`
    }
  })))))), showLockModal && /*#__PURE__*/React.createElement("div", {
    className: "fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end"
  }, /*#__PURE__*/React.createElement("div", {
    className: `w-full ${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-t-3xl p-6 safe-bottom max-h-[90vh] overflow-y-auto`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center mb-6"
  }, /*#__PURE__*/React.createElement("h2", {
    className: `text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`
  }, "\uD83D\uDD12 ", appLock ? 'Spremeni geslo' : 'Nastavi geslo'), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setShowLockModal(false);
      resetLockForm();
    }
  }, /*#__PURE__*/React.createElement(X, {
    className: `w-6 h-6 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-4"
  }, appLock && /*#__PURE__*/React.createElement("input", {
    type: "password",
    placeholder: "Trenutno geslo",
    value: lockForm.current,
    onChange: e => setLockForm({
      ...lockForm,
      current: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
  }), /*#__PURE__*/React.createElement("input", {
    type: "password",
    placeholder: appLock ? 'Novo geslo (vsaj 4 znake)' : 'Geslo (vsaj 4 znake)',
    value: lockForm.password,
    onChange: e => setLockForm({
      ...lockForm,
      password: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
  }), /*#__PURE__*/React.createElement("input", {
    type: "password",
    placeholder: "Ponovi geslo",
    value: lockForm.confirm,
    onChange: e => setLockForm({
      ...lockForm,
      confirm: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
  }), /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "Varnostno vpra\u0161anje (npr. Ime hi\u0161nega ljubljen\u010Dka?)",
    value: lockForm.question,
    onChange: e => setLockForm({
      ...lockForm,
      question: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
  }), /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "Odgovor (za ponastavitev gesla)",
    value: lockForm.answer,
    onChange: e => setLockForm({
      ...lockForm,
      answer: e.target.value
    }),
    className: `w-full p-3 rounded-xl border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`
  }), lockError && /*#__PURE__*/React.createElement("p", {
    className: "text-sm text-red-500"
  }, lockError), /*#__PURE__*/React.createElement("button", {
    onClick: handleSaveLock,
    className: "w-full py-4 bg-blue-500 text-white rounded-xl font-semibold"
  }, appLock ? '💾 Shrani spremembe' : '🔒 Vklopi zaklep'), appLock && /*#__PURE__*/React.createElement("button", {
    onClick: handleRemoveLock,
    className: "w-full py-3 text-red-500 font-semibold"
  }, "Odstrani zaklep")))), /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowAddModal(true),
    className: "fixed bottom-24 right-6 w-16 h-16 bg-blue-500 text-white rounded-full shadow-2xl flex items-center justify-center z-40 hover:bg-blue-600 transition-all hover:scale-110"
  }, /*#__PURE__*/React.createElement(Plus, {
    className: "w-8 h-8"
  })), /*#__PURE__*/React.createElement("div", {
    className: `fixed bottom-0 left-0 right-0 ${darkMode ? 'bg-gray-800 border-t border-gray-700' : 'bg-white border-t border-gray-200'} safe-bottom z-30`
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-around p-2"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setActiveTab('today'),
    className: `flex flex-col items-center p-2 rounded-lg transition-colors ${activeTab === 'today' ? 'text-blue-500' : darkMode ? 'text-gray-400' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement(Star, {
    className: "w-6 h-6 mb-1"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-medium"
  }, "Top 3")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setActiveTab('week'),
    className: `flex flex-col items-center p-2 rounded-lg transition-colors ${activeTab === 'week' ? 'text-blue-500' : darkMode ? 'text-gray-400' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement(Calendar, {
    className: "w-6 h-6 mb-1"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-medium"
  }, "Ta teden")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setActiveTab('upcoming'),
    className: `flex flex-col items-center p-2 rounded-lg transition-colors ${activeTab === 'upcoming' ? 'text-blue-500' : darkMode ? 'text-gray-400' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement(Clock, {
    className: "w-6 h-6 mb-1"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-medium"
  }, "Prihodnje")), /*#__PURE__*/React.createElement("button", {
    onClick: () => setActiveTab('calls'),
    className: `flex flex-col items-center p-2 rounded-lg transition-colors relative ${activeTab === 'calls' ? 'text-blue-500' : darkMode ? 'text-gray-400' : 'text-gray-600'}`
  }, /*#__PURE__*/React.createElement(Phone, {
    className: "w-6 h-6 mb-1"
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-medium"
  }, "Klici"), tasks.filter(t => !t.completed && t.type === 'call').length > 0 && /*#__PURE__*/React.createElement("span", {
    className: "absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center"
  }, tasks.filter(t => !t.completed && t.type === 'call').length)))), /*#__PURE__*/React.createElement("style", {
    jsx: true
  }, `
        .safe-top { padding-top: env(safe-area-inset-top); }
        .safe-bottom { padding-bottom: env(safe-area-inset-bottom); }
      `));
};
// Render the app
createRoot(document.getElementById('root')).render(React.createElement(TodoApp));
