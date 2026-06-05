# Implementation Plan: To Do List Life Dashboard

## Overview

Implement a zero-dependency, single-page personal productivity dashboard in plain Vanilla JavaScript. The app uses one HTML file, one CSS file (`css/style.css`), and one JavaScript file (`js/app.js`). All state is persisted via `window.localStorage`. Modules are implemented as IIFE-style objects inside `js/app.js`, initialized in a strict order on `DOMContentLoaded`.

## Tasks

- [x] 1. Set up project file structure and HTML skeleton
  - Create `index.html` with semantic markup: header (theme toggle), main sections for Greeting_Panel, Focus_Timer, Task_Manager, Quick_Links_Manager
  - Create `css/style.css` with CSS custom properties for light/dark theme scoped to `[data-theme="light"]` and `[data-theme="dark"]` on `<html>`
  - Create `js/app.js` with the top-level IIFE wrapper and `DOMContentLoaded` listener with empty module stubs in initialization order
  - Add `maxlength` HTML attributes on all input fields per requirements (name: 50, task title: 500, link label: 100, link URL: 2048)
  - _Requirements: 6.1, 6.2, 6.4_

- [x] 2. Implement LocalStorage_Manager
  - [x] 2.1 Implement `LocalStorage_Manager.init()`, `get()`, `set()`, `remove()`
    - Probe `window.localStorage` in a `try/catch`; set `isAvailable` flag; fall back to `_store` in-memory object if unavailable
    - Show a non-dismissible warning banner when `isAvailable === false`
    - All `set()` calls must return `{ ok: Boolean, error: String | null }`
    - _Requirements: 6.3, 6.5_

 

- [x] 3. Implement Theme_Controller
  - [x] 3.1 Implement `Theme_Controller.init()`, `apply()`, `toggle()`
    - Read `dashboard_theme` from storage; apply valid `"light"`/`"dark"` values immediately; fall back to `"light"` on unrecognized/missing value
    - Set `document.documentElement.dataset.theme`; wire toggle button; persist on toggle
    - Apply theme synchronously on init before first paint to prevent flash
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_


- [x] 4. Implement Greeting_Panel
  - [x] 4.1 Implement `Greeting_Panel._getGreeting(hour)` pure function
    - Map hour 5–11 → "Good Morning", 12–17 → "Good Afternoon", 18–21 → "Good Evening", 22–23 and 0–4 → "Good Night"
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 1.7_



  - [x] 4.3 Implement date and time formatting functions
    - Date format: human-readable with weekday, month name, numeric day, four-digit year (e.g., "Monday, June 26, 2025")
    - Time format: `HH:MM:SS` with zero-padding
    - _Requirements: 1.1, 1.2_


  - [x] 4.6 Implement `Greeting_Panel.init()`, `_tick()`, `_setName()`
    - Restore saved name from `dashboard_username`; display "Enter your name" placeholder when none saved
    - Start `setInterval` at 1000 ms calling `_tick()` to update clock and greeting
    - `_setName()`: trim input, reject empty/whitespace-only (do not persist), enforce 50-char max, persist valid name; support both Enter key and confirm button
    - _Requirements: 1.1, 1.2, 1.8, 1.9, 1.10, 1.11, 1.12_



- [ ] 5. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement Focus_Timer
  - [ ] 6.1 Implement `Focus_Timer._formatTime(totalSeconds)` pure function
    - Convert integer seconds [0, 1500] to `"MM:SS"` string with zero-padding
    - _Requirements: 2.2, 2.3, 2.6_



  - [ ] 6.3 Implement `Focus_Timer.init()`, `start()`, `stop()`, `reset()`, `_tick()`, `_updateControls()`, `_showCompletionNotification()`
    - Initialize display to "25:00" (`INITIAL_SECONDS = 1500`)
    - `start()`: begin `setInterval` at 1000 ms; disable Start button, enable Stop button
    - `stop()`: call `clearInterval`; enable Start button, disable Stop button
    - `reset()`: call `clearInterval`, reset `_remainingSeconds` to 1500, update display; re-enable Start, disable Stop
    - `_tick()`: decrement `_remainingSeconds`, update display via `_formatTime`, call `stop()` and `_showCompletionNotification()` at 0
    - `_showCompletionNotification()`: wrapped in `try/catch` so timer stop is unaffected by notification failure
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10_

- [ ] 7. Implement Task_Manager
  - [x] 7.1 Implement `Task_Manager.addTask(title)` and data model
    - Validate: trim title, reject empty/whitespace-only (return `{ ok: false, error }`), enforce 500-char max
    - Generate unique `id` via `crypto.randomUUID()` with `Date.now().toString()` fallback
    - Set `completed: false`, record `createdAt: Date.now()`
    - Push to `_tasks`, call `_persist()`, call `_render()`
    - _Requirements: 3.1, 3.2, 3.3_



  - [x] 7.4 Implement `Task_Manager.toggleTask(id)`
    - Flip `completed` boolean on the matching task; call `_persist()` and `_render()`
    - _Requirements: 3.5, 3.13_


  - [x] 7.6 Implement `Task_Manager.beginEdit()`, `saveEdit()`, `discardEdit()`
    - `beginEdit(id)`: replace title display with editable input field; expose save and discard controls
    - `saveEdit(id, newTitle)`: validate non-empty (max 500 chars); update `task.title`; call `_persist()` and `_render()`; return `{ ok: false }` with inline error on empty input
    - `discardEdit(id)`: exit editing state without modifying stored title
    - _Requirements: 3.6, 3.7, 3.8, 3.9, 3.13_

  - [x] 7.7 Implement `Task_Manager.deleteTask(id)`
    - Filter `_tasks` to remove task with matching `id`; call `_persist()` and `_render()`
    - _Requirements: 3.10, 3.13_



  - [x] 7.9 Implement `Task_Manager._getSortedTasks()` and `setSort()`
    - `_getSortedTasks()`: return sorted copy of `_tasks` without mutating the original array
    - Sort options: `"az"` (A–Z), `"za"` (Z–A), `"completed"` (completed first), `"pending"` (pending first)
    - `setSort(option)`: update `_currentSort`, call `_render()`
    - _Requirements: 3.11, 3.12_



  - [x] 7.11 Implement `Task_Manager.init()`, `_persist()`, `_render()`, `_renderTask()`
    - `init()`: parse `dashboard_tasks` from storage; on `JSON.parse` failure, set `_tasks = []` and show visible warning; call `_render()`
    - `_render()`: apply `_getSortedTasks()` to re-render the list; apply strikethrough style to completed tasks; show empty-state message if no tasks
    - `_renderTask(task)`: return an `HTMLElement` with title, toggle, edit, and delete controls
    - `_persist()`: serialize `_tasks` to JSON, call `LocalStorage_Manager.set("dashboard_tasks", ...)`; log console warning on failure
    - _Requirements: 3.4, 3.5, 3.13, 3.14, 3.15_



- [ ] 8. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Implement Quick_Links_Manager
  - [x] 9.1 Implement `Quick_Links_Manager._validateUrl(url)` pure function
    - Return `true` if and only if `url` starts with `"http://"` or `"https://"`; return `false` for all other inputs including empty string
    - _Requirements: 4.2, 4.4_



  - [x] 9.3 Implement `Quick_Links_Manager.addLink(label, url)`
    - Validate: trim label (reject empty/whitespace-only), validate URL via `_validateUrl`, enforce 100-char label max and 2048-char URL max, enforce `MAX_LINKS = 20` cap
    - On validation failure: return `{ ok: false, error }` with appropriate inline message
    - On success: push to `_links`; call `_persist()`; if `_persist()` fails, roll back the mutation, show inline error; call `_render()`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.9, 4.11_



  - [x] 9.7 Implement `Quick_Links_Manager.deleteLink(id)`
    - Filter `_links` to remove matching id; call `_persist()`; if `_persist()` fails, roll back (re-insert removed link), show inline error; call `_render()`
    - _Requirements: 4.8, 4.9_



  - [x] 9.9 Implement `Quick_Links_Manager.init()`, `_persist()`, `_render()`, `_renderLink()`
    - `init()`: parse `dashboard_links` from storage; call `_render()`
    - `_render()`: render each link as a clickable element (`target="_blank"`) showing the label; show "No links saved yet" empty-state when `_links` is empty
    - `_renderLink(link)`: return `HTMLElement` with label, open-in-new-tab anchor, and delete control
    - `_persist()`: serialize `_links` to JSON, call `LocalStorage_Manager.set("dashboard_links", ...)`; return result for caller to handle
    - _Requirements: 4.5, 4.6, 4.7, 4.8, 4.10_



- [x] 10. Implement responsive CSS layout and visual styles
  - Apply CSS Grid or Flexbox layout so the dashboard renders correctly from 320px to 2560px without clipping, overlap, or hidden content
  - Style all five panels, input fields, buttons, and controls; apply distinct strikethrough style to completed tasks
  - Style theme toggle to visually reflect the active theme at all times using `[data-theme]` attribute selectors
  - Style the non-dismissible Local Storage warning banner
  - Style inline validation messages for all form inputs
  - _Requirements: 5.1, 6.6_

- [x] 11. Wire all modules and finalize integration
  - [x] 11.1 Wire `DOMContentLoaded` initialization sequence in `js/app.js`
    - Call modules in order: `LocalStorage_Manager.init()` → `Theme_Controller.init()` → `Greeting_Panel.init()` → `Focus_Timer.init()` → `Task_Manager.init()` → `Quick_Links_Manager.init()`
    - Ensure no uncaught JS exceptions and no failed resource loads on open via `file://`
    - _Requirements: 6.2, 6.4_


- [ ] 12. Set up test infrastructure and run all tests
  - [ ] 12.1 Set up fast-check test runner
    - Create `tests/unit/` and `tests/integration/` directories with test files: `greeting.test.js`, `timer.test.js`, `tasks.test.js`, `links.test.js`, `theme.test.js`, `storage.test.js`, `persistence.test.js`
    - Configure a test runner (e.g., Jest or Node's built-in test runner) to execute all test files
    - Export testable pure functions from `js/app.js` or expose them via a test hook
    - _Requirements: 6.2_



- [ ] 13. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests (Properties 1–20) validate universal correctness guarantees using fast-check
- Unit tests validate specific interaction flows, edge cases, and error conditions
- The file structure constraint (one HTML, one CSS, one JS) is mandatory and must not be relaxed

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1"] },
    { "id": 1, "tasks": ["2.2", "3.1"] },
    { "id": 2, "tasks": ["3.2", "4.1"] },
    { "id": 3, "tasks": ["4.2", "4.3"] },
    { "id": 4, "tasks": ["4.4", "4.5", "4.6", "6.1"] },
    { "id": 5, "tasks": ["4.7", "4.8", "6.2", "6.3", "7.1"] },
    { "id": 6, "tasks": ["7.2", "7.3", "7.4"] },
    { "id": 7, "tasks": ["7.5", "7.6", "7.7"] },
    { "id": 8, "tasks": ["7.8", "7.9"] },
    { "id": 9, "tasks": ["7.10", "7.11"] },
    { "id": 10, "tasks": ["7.12", "9.1"] },
    { "id": 11, "tasks": ["9.2", "9.3"] },
    { "id": 12, "tasks": ["9.4", "9.5", "9.6", "9.7"] },
    { "id": 13, "tasks": ["9.8", "9.9"] },
    { "id": 14, "tasks": ["9.10", "11.1"] },
    { "id": 15, "tasks": ["11.2", "12.1"] },
    { "id": 16, "tasks": ["12.2", "12.3", "12.4"] }
  ]
}
```
