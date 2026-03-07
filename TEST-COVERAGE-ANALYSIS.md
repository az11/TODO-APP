# Test Coverage Analysis

## Current State

**Test coverage: 0%** — The project has no tests, no testing framework, no test configuration, and no `package.json`. All ~930 lines of application code (across `todo-app.jsx`, `service-worker.js`, `index.html`) are completely untested.

---

## Recommended Testing Strategy

Since this is a CDN-based React app without a build system, the first step is to set up a testing infrastructure. The recommended stack:

- **Vitest** — fast, modern test runner
- **React Testing Library** — component testing
- **jsdom** — browser environment simulation
- **msw** (optional) — mocking browser APIs like localStorage and Notification

---

## Priority Areas for Test Coverage

### 1. Core Business Logic (HIGH priority)

These are pure-logic functions that can be extracted and unit tested with zero mocking:

| Function | File | Lines | What to Test |
|----------|------|-------|-------------|
| `getFilteredTasks()` | todo-app.jsx | 170-191 | Search query matching, category filtering, priority filtering, combined filters |
| `getTasksByTab()` | todo-app.jsx | 194-255 | Today view returns top 3 by priority, week view date range, upcoming view, calls filter, archive sorting |
| `getStats()` | todo-app.jsx | 258-272 | Total/completed/pending counts, today's completions, completion rate percentage, empty state (0 tasks) |
| `getCategoryInfo()` | todo-app.jsx | 275-277 | Valid category lookup, fallback to "other" for unknown IDs |
| `addTask()` | todo-app.jsx | 128-154 | Task creation with defaults, empty title rejection, ID generation, form reset |

**Why this is highest priority:** These functions contain the core app logic — filtering, sorting, and statistics. Bugs here directly affect what users see. They're also the easiest to test since they're mostly pure logic.

**Example test cases for `getFilteredTasks`:**
- Returns all tasks when no filters are active
- Filters by search query (case-insensitive)
- Filters by category
- Filters by priority
- Combines search + category + priority filters correctly
- Returns empty array when no tasks match

**Example test cases for `getTasksByTab`:**
- `today` tab returns max 3 tasks, sorted by priority (high > medium > low)
- `today` tab excludes completed tasks
- `today` tab includes tasks with no due date
- `week` tab returns tasks within the next 7 days
- `upcoming` tab returns tasks beyond 7 days
- `calls` tab only returns tasks with `type === 'call'`
- `archive` tab returns only completed tasks, sorted by completion date descending

### 2. Task CRUD Operations (HIGH priority)

| Operation | Lines | What to Test |
|-----------|-------|-------------|
| `addTask()` | 128-154 | Creates task with correct shape, generates unique ID, rejects empty titles |
| `toggleComplete()` | 157-162 | Toggles completed flag, sets/clears `completedAt` timestamp |
| `deleteTask()` | 165-167 | Removes task from list, doesn't affect other tasks |

**Why this matters:** These are the core user actions. A bug in `toggleComplete` (e.g., not setting `completedAt`) would break the archive view and statistics.

### 3. Reminder System (MEDIUM priority)

| Function | Lines | What to Test |
|----------|-------|-------------|
| `checkReminders()` | 58-83 | Reminder timing for 15min/1hour/1day thresholds, skips completed tasks, skips already-reminded tasks, skips tasks without dates |

**Example test cases:**
- Task due in 10 minutes with 15min reminder → triggers
- Task due in 20 minutes with 15min reminder → does not trigger
- Task already reminded → does not trigger again
- Completed task → skipped entirely
- Task with no `dueDate` or `dueTime` → skipped

### 4. localStorage Persistence (MEDIUM priority)

| Behavior | Lines | What to Test |
|----------|-------|-------------|
| Load on mount | 41-46 | Loads saved tasks from localStorage, handles missing/empty storage, handles corrupted JSON |
| Save on change | 53-55 | Saves tasks to localStorage when state changes |

**Why this matters:** Data loss is the worst UX bug. Test that corrupted localStorage doesn't crash the app (currently `JSON.parse` would throw on invalid data).

**Known issue found:** There is no error handling for `JSON.parse(savedTasks)` on line 44. If localStorage contains corrupted data, the app will crash on load. This should be wrapped in a try/catch.

### 5. Swipe Gesture Handling (MEDIUM priority)

| Behavior | Lines | What to Test |
|----------|-------|-------------|
| Swipe left → delete | 304-321 | Threshold of 75px, direction detection |
| Swipe right → complete | 304-321 | Threshold of 75px, direction detection |
| Small swipe → no action | — | Swipe less than 75px does nothing |

### 6. Service Worker (LOW priority)

| Event Handler | Lines | What to Test |
|---------------|-------|-------------|
| `install` | 15-28 | Caches all required URLs |
| `activate` | 31-48 | Cleans up old caches, claims clients |
| `fetch` | 51-92 | Cache-first strategy, fallback to network, offline response |
| `notificationclick` | 95-102 | Closes notification, opens app |

**Why lower priority:** Service worker testing requires specialized tooling and the logic is relatively straightforward. Focus on the app logic first.

### 7. Component Rendering (LOW priority)

| Component | What to Test |
|-----------|-------------|
| `TodoApp` | Renders correct header for each tab, shows empty state message, renders task list |
| `TaskItem` | Displays task title, category icon, priority badge, due date |
| `PriorityBadge` | Renders correct color and label for each priority level |
| Modals | Add modal opens/closes, filter modal resets, stats modal shows correct numbers |

---

## Bugs & Issues Discovered During Analysis

1. **No error handling on localStorage parse** (line 44): `JSON.parse(savedTasks)` will crash if data is corrupted
2. **`checkReminders` references stale `tasks`** (line 60): The function reads `tasks` from closure but is set up in a `useEffect` with `[]` deps — it will always reference the initial empty array
3. **`Date.now()` for IDs** (line 132): Two tasks created in the same millisecond would share the same ID
4. **No input sanitization**: Task titles and notes accept arbitrary strings that are rendered directly (XSS risk if rendered as HTML, though React's JSX handles this safely)

---

## Recommended Implementation Order

1. **Set up infrastructure**: Add `package.json`, install Vitest + React Testing Library
2. **Extract pure logic**: Pull `getFilteredTasks`, `getTasksByTab`, `getStats`, and reminder logic into separate modules so they can be unit tested without React
3. **Write unit tests for pure logic** (priority 1 & 2 above): ~20-30 test cases
4. **Write component tests** (priority 5-7): ~15-20 test cases for rendering and user interactions
5. **Add integration tests for localStorage**: ~5-8 test cases
6. **Add service worker tests** (if needed): ~5 test cases

**Estimated total: ~50-65 test cases** to reach solid coverage of all critical paths.
