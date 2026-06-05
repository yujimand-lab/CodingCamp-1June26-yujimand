# Design Document: To Do List Life Dashboard

## Overview

The To Do List Life Dashboard is a zero-dependency, single-page web application. It runs entirely in the browser — no build step, no server, no framework. All state is persisted in the browser's Local Storage API.

The application is composed of five functional modules:

| Module | Responsibility |
|---|---|
| `Greeting_Panel` | Live clock, date, time-sensitive greeting, user name |
| `Focus_Timer` | 25-minute Pomodoro countdown with start/stop/reset |
| `Task_Manager` | Full-featured CRUD to-do list with sorting |
| `Quick_Links_Manager` | Save and open user-defined URLs |
| `Theme_Controller` | Light/Dark theme toggle with persistence |

A shared `LocalStorage_Manager` utility handles all reads and writes to `window.localStorage`, providing a single point of failure isolation for storage errors.

### Key Design Decisions

- **Zero dependencies**: No frameworks, no CDN imports, no build tools. The application opens directly from a local filesystem via `file://` or any static host.
- **Single responsibility modules**: Each feature area owns its own DOM manipulation and business logic. Modules communicate by calling `LocalStorage_Manager` functions, not by sharing mutable state.
- **Graceful degradation**: If Local Storage is unavailable (private browsing, quota exceeded, etc.), the app continues working in-memory for the session and shows a persistent warning.
- **File structure is a hard requirement**: Exactly one HTML file, one `css/style.css`, one `js/app.js`. No exceptions.

---

## Architecture

The application follows a **layered, module-per-feature** architecture implemented in plain Vanilla JS using an IIFE / module-pattern approach (no ES Modules, so `file://` access works without a server).

```mermaid
graph TD
    HTML[index.html] --> CSS[css/style.css]
    HTML --> JS[js/app.js]

    subgraph js/app.js
        LSM[LocalStorage_Manager]
        TC[Theme_Controller]
        GP[Greeting_Panel]
        FT[Focus_Timer]
        TM[Task_Manager]
        QLM[Quick_Links_Manager]
    end

    TC --> LSM
    GP --> LSM
    TM --> LSM
    QLM --> LSM

    GP --> DOM
    FT --> DOM
    TM --> DOM
    QLM --> DOM
    TC --> DOM
```

### Module Initialization Order

On `DOMContentLoaded`, `js/app.js` initializes modules in this order:

1. `LocalStorage_Manager.init()` — detect storage availability, set in-memory fallback flag, show warning if needed
2. `Theme_Controller.init()` — apply saved/default theme before paint (prevents flash)
3. `Greeting_Panel.init()` — render date/greeting, start 1-second clock interval
4. `Focus_Timer.init()` — render 25:00, wire controls
5. `Task_Manager.init()` — restore tasks from storage, render list
6. `Quick_Links_Manager.init()` — restore links from storage, render list

### Timer Architecture

The Focus Timer uses `setInterval` with a 1-second period. The interval ID is stored in module-level state so `stop()` and `reset()` can call `clearInterval`. The remaining seconds are stored as a plain integer (`remainingSeconds`), not as a `Date` object, to avoid drift issues.

The Greeting Panel clock also uses `setInterval` at 1 second. Both intervals are independent.

---

## Components and Interfaces

### LocalStorage_Manager

Wraps all `window.localStorage` calls. Exposes:

```js
LocalStorage_Manager = {
  isAvailable: Boolean,        // set during init; false = in-memory fallback active
  _store: {},                  // in-memory fallback store

  init(),                      // detect availability, show warning if unavailable
  get(key) → value | null,
  set(key, value) → { ok: Boolean, error: String | null },
  remove(key) → void,
}
```

**Keys used:**

| Key | Type stored | Owner |
|---|---|---|
| `dashboard_username` | `string` | Greeting_Panel |
| `dashboard_tasks` | `JSON string (Task[])` | Task_Manager |
| `dashboard_links` | `JSON string (QuickLink[])` | Quick_Links_Manager |
| `dashboard_theme` | `"light" \| "dark"` | Theme_Controller |

---

### Theme_Controller

```js
Theme_Controller = {
  THEMES: { LIGHT: "light", DARK: "dark" },
  current: String,

  init(),           // read storage → apply theme → wire toggle
  apply(theme),     // set data-theme attribute on <html>, persist to storage
  toggle(),         // flip current theme and call apply()
}
```

Theme is applied by setting `data-theme="light"` or `data-theme="dark"` on the `<html>` element. All CSS color variables are scoped to these selectors.

---

### Greeting_Panel

```js
Greeting_Panel = {
  _intervalId: null,

  init(),           // restore name, start clock interval, render
  _tick(),          // update time display, update greeting
  _getGreeting(hour) → String,    // pure function: hour (0–23) → greeting string
  _setName(name),   // validate, persist, update display
}
```

The clock tick runs every 1000 ms via `setInterval`. `_getGreeting` is a pure function (no side effects), making it directly testable.

---

### Focus_Timer

```js
Focus_Timer = {
  INITIAL_SECONDS: 1500,  // 25 * 60
  _remainingSeconds: 1500,
  _intervalId: null,
  _isRunning: Boolean,

  init(),
  start(),
  stop(),
  reset(),
  _tick(),          // decrement remainingSeconds, update display, check for 00:00
  _formatTime(totalSeconds) → "MM:SS",  // pure function
  _updateControls(),// enable/disable start/stop buttons
  _showCompletionNotification(),
}
```

`_formatTime` is a pure function (integer → string), directly testable as a property.

---

### Task_Manager

```js
Task_Manager = {
  _tasks: Task[],
  _currentSort: String,

  init(),
  addTask(title) → { ok: Boolean, error: String | null },
  toggleTask(id),
  beginEdit(id),
  saveEdit(id, newTitle) → { ok: Boolean, error: String | null },
  discardEdit(id),
  deleteTask(id),
  setSort(option),  // "az" | "za" | "completed" | "pending"
  _getSortedTasks() → Task[],  // pure function — does not mutate _tasks
  _persist(),       // write _tasks to storage
  _render(),        // re-render the task list DOM from current state
  _renderTask(task) → HTMLElement,
}
```

Sorting is non-destructive: `_getSortedTasks()` returns a sorted copy; `_tasks` preserves insertion order.

---

### Quick_Links_Manager

```js
Quick_Links_Manager = {
  MAX_LINKS: 20,
  _links: QuickLink[],

  init(),
  addLink(label, url) → { ok: Boolean, error: String | null },
  deleteLink(id),
  _validateUrl(url) → Boolean,   // pure function
  _persist(),
  _render(),
  _renderLink(link) → HTMLElement,
}
```

`_validateUrl` is a pure function (string → boolean), directly testable.

---

## Data Models

### Task

```js
{
  id: String,        // crypto.randomUUID() or Date.now().toString() fallback
  title: String,     // 1–500 characters
  completed: Boolean,
  createdAt: Number  // Date.now() — for stable insertion-order sort fallback
}
```

### QuickLink

```js
{
  id: String,        // crypto.randomUUID() or Date.now().toString() fallback
  label: String,     // 1–100 characters
  url: String        // 1–2048 characters, must start with "http://" or "https://"
}
```

### Storage Schema

Tasks and links are serialized as JSON arrays:

```json
// dashboard_tasks
[
  { "id": "1718000000001", "title": "Buy groceries", "completed": false, "createdAt": 1718000000001 },
  { "id": "1718000000002", "title": "Call dentist",  "completed": true,  "createdAt": 1718000000002 }
]

// dashboard_links
[
  { "id": "1718000000010", "label": "GitHub", "url": "https://github.com" }
]
```

---

## Correctness Properties


*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting function covers all hours

*For any* integer hour in [0, 23], `_getGreeting(hour)` SHALL return exactly one value from `{"Good Morning", "Good Afternoon", "Good Evening", "Good Night"}`, with each hour mapping to the correct greeting per the defined ranges (Morning: 5–11, Afternoon: 12–17, Evening: 18–21, Night: 22–23 and 0–4).

**Validates: Requirements 1.3, 1.4, 1.5, 1.6, 1.7**

---

### Property 2: Date formatting is well-formed

*For any* valid `Date` object, the date-formatting function SHALL return a string that contains a recognizable day-of-week name, a month name, a numeric day, and a four-digit year in human-readable form (e.g., "Monday, June 26, 2025").

**Validates: Requirements 1.1**

---

### Property 3: Time formatting produces HH:MM:SS

*For any* valid `Date` object, the time-formatting function SHALL return a string that matches the pattern `HH:MM:SS` where HH ∈ [00–23], MM ∈ [00–59], SS ∈ [00–59], with zero-padding applied.

**Validates: Requirements 1.2**

---

### Property 4: Name persistence round-trip

*For any* non-empty string of at most 50 characters, calling `_setName(name)` SHALL cause `LocalStorage_Manager.get("dashboard_username")` to return that same string, and `Greeting_Panel.init()` called subsequently SHALL display that name.

**Validates: Requirements 1.9, 1.10**

---

### Property 5: Whitespace-only names are rejected

*For any* string composed entirely of whitespace characters (space, tab, newline, etc.), calling `_setName(name)` SHALL leave `LocalStorage_Manager.get("dashboard_username")` unchanged from its value before the call.

**Validates: Requirements 1.12**

---

### Property 6: Timer format produces correct MM:SS

*For any* integer `s` in [0, 1500], `_formatTime(s)` SHALL return a string in the form `"MM:SS"` where the numeric values correctly represent the total minutes and remaining seconds with zero-padding (e.g., `_formatTime(90)` → `"01:30"`, `_formatTime(0)` → `"00:00"`).

**Validates: Requirements 2.2, 2.3, 2.6**

---

### Property 7: Valid task addition creates a correct Task

*For any* non-empty string `title` of at most 500 characters, calling `Task_Manager.addTask(title)` SHALL add exactly one new Task to `_tasks` with `title` equal to the input, `completed === false`, and a non-empty unique `id`.

**Validates: Requirements 3.2**

---

### Property 8: Empty or whitespace task titles are rejected

*For any* string that is empty or composed entirely of whitespace characters, calling `Task_Manager.addTask(title)` SHALL return `{ ok: false }` and leave `_tasks.length` unchanged.

**Validates: Requirements 3.3**

---

### Property 9: Task completion toggle is an involution

*For any* Task in `_tasks`, calling `Task_Manager.toggleTask(id)` SHALL flip `completed` from `false` to `true` or from `true` to `false`. Calling `toggleTask(id)` twice in succession SHALL leave the Task's `completed` value identical to its value before either call.

**Validates: Requirements 3.5**

---

### Property 10: Task deletion removes exactly the target task

*For any* non-empty `_tasks` array and any `id` that exists in it, calling `Task_Manager.deleteTask(id)` SHALL result in `_tasks` containing no element with that `id`, and all other tasks SHALL remain present and unchanged.

**Validates: Requirements 3.10**

---

### Property 11: Sort is non-destructive

*For any* `_tasks` array and any valid sort option (`"az"`, `"za"`, `"completed"`, `"pending"`), calling `Task_Manager._getSortedTasks()` SHALL return an array that (a) contains exactly the same elements as `_tasks`, (b) is ordered according to the selected option, and (c) does not mutate the original `_tasks` array.

**Validates: Requirements 3.12**

---

### Property 12: Task list storage round-trip

*For any* sequence of task mutations (add, toggle, edit, delete) applied to `Task_Manager`, after each mutation the JSON stored at `dashboard_tasks` SHALL deserialize to an array equal to `Task_Manager._tasks`. Conversely, initializing `Task_Manager` from a non-empty stored JSON array SHALL restore `_tasks` to the same contents.

**Validates: Requirements 3.13, 3.14**

---

### Property 13: URL validation accepts only http/https

*For any* string `url`, `Quick_Links_Manager._validateUrl(url)` SHALL return `true` if and only if `url` begins with `"http://"` or `"https://"`. For any other string (empty string, ftp://, mailto:, bare domain, etc.), it SHALL return `false`.

**Validates: Requirements 4.2, 4.4**

---

### Property 14: Valid link addition adds the link

*For any* non-empty `label` of at most 100 characters and valid `url` (passes Property 13) of at most 2048 characters, calling `Quick_Links_Manager.addLink(label, url)` on a list with fewer than 20 entries SHALL add exactly one new QuickLink to `_links` with the correct `label` and `url`.

**Validates: Requirements 4.2**

---

### Property 15: Empty or whitespace labels reject link addition

*For any* string `label` that is empty or composed entirely of whitespace, calling `Quick_Links_Manager.addLink(label, url)` SHALL return `{ ok: false }` and leave `_links` unchanged.

**Validates: Requirements 4.3**

---

### Property 16: Link deletion removes exactly the target link

*For any* non-empty `_links` array and any `id` that exists in it, calling `Quick_Links_Manager.deleteLink(id)` SHALL result in `_links` containing no element with that `id`, and all other links SHALL remain present and unchanged.

**Validates: Requirements 4.8**

---

### Property 17: Link list storage round-trip

*For any* sequence of link mutations (add, delete) applied to `Quick_Links_Manager`, after each mutation the JSON stored at `dashboard_links` SHALL deserialize to an array equal to `Quick_Links_Manager._links`. Conversely, initializing `Quick_Links_Manager` from a non-empty stored JSON array SHALL restore `_links` to the same contents.

**Validates: Requirements 4.9, 4.10**

---

### Property 18: Maximum link count enforced

*For any* state where `_links.length === 20`, calling `Quick_Links_Manager.addLink(label, url)` with any valid label and URL SHALL return `{ ok: false }` and leave `_links.length === 20`. More generally, for any valid add operation, `_links.length` SHALL never exceed 20.

**Validates: Requirements 4.11**

---

### Property 19: Theme persistence round-trip

*For any* theme value in `{"light", "dark"}`, calling `Theme_Controller.apply(theme)` SHALL set `document.documentElement.dataset.theme` to that value and persist it to `dashboard_theme`. Initializing `Theme_Controller` with `dashboard_theme` set to `"light"` or `"dark"` SHALL apply exactly that theme; any other stored value SHALL result in `"light"` being applied.

**Validates: Requirements 5.3, 5.4**

---

### Property 20: All storage keys use the `dashboard_` prefix

*For any* call to `LocalStorage_Manager.set(key, value)` made by any module, `key` SHALL start with `"dashboard_"`. No module SHALL read or write a key that does not begin with `"dashboard_"`.

**Validates: Requirements 6.3**

---

## Error Handling

### Local Storage Unavailability

`LocalStorage_Manager.init()` wraps a `localStorage.setItem` / `localStorage.removeItem` probe in a `try/catch`. If it throws (private browsing, quota, security policy), `isAvailable` is set to `false` and all subsequent `get`/`set` calls use the `_store` in-memory object instead. A non-dismissible warning banner is rendered at the top of the page.

### Storage Write Failures (Quick Links)

`Quick_Links_Manager.addLink` and `deleteLink` call `LocalStorage_Manager.set()` and check the returned `{ ok, error }`. If `ok === false`, the in-memory mutation is **rolled back** (the link is removed or re-added) and an inline error message is shown. This matches Requirement 4.9's requirement to reject the operation.

### Storage Write Failures (Tasks)

Task mutations do not require rollback on storage failure per the requirements (no equivalent clause). `Task_Manager._persist()` calls `LocalStorage_Manager.set()` and logs a console warning on failure.

### Task Restore Failure

If `JSON.parse` throws when restoring tasks (corrupted data), `Task_Manager.init()` catches the error, initializes `_tasks = []`, and shows the visible warning described in Requirement 3.15.

### Focus Timer Notification Failure

`_showCompletionNotification()` is wrapped in a `try/catch`. Timer state is set to stopped before the notification call, so a thrown error from the notification has no effect on timer state (Requirement 2.8).

### Name Validation

`Greeting_Panel._setName()` trims the input and checks `.length > 0` before calling `LocalStorage_Manager.set()`. If the trimmed value is empty, the function returns early without writing to storage.

### Input Length Enforcement

Input fields have `maxlength` HTML attributes set as a primary defense. JavaScript validation acts as a secondary check and returns an error object rather than throwing.

---

