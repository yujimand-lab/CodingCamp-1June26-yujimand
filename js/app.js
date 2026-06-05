/* ============================================================
   js/app.js — To Do List Life Dashboard
   Zero-dependency IIFE/module-pattern (no ES Modules).
   Works via file:// protocol directly in browser.
   ============================================================ */

(function () {
  "use strict";

  /* ----------------------------------------------------------
     LocalStorage_Manager
     Wraps all window.localStorage calls; provides in-memory
     fallback when storage is unavailable.
  ---------------------------------------------------------- */
  var LocalStorage_Manager = {
    isAvailable: false,
    _store: {},

    /** Detect storage availability; show warning if unavailable. */
    init: function () {
      try {
        var testKey = "__ls_probe__";
        window.localStorage.setItem(testKey, "1");
        window.localStorage.removeItem(testKey);
        this.isAvailable = true;
      } catch (e) {
        this.isAvailable = false;
        // Reveal the non-dismissible warning banner
        var banner = document.getElementById("ls-warning-banner");
        if (banner) {
          banner.removeAttribute("hidden");
        }
      }
    },

    /**
     * @param {string} key
     * @returns {string|null}
     */
    get: function (key) {
      if (this.isAvailable) {
        try {
          var val = window.localStorage.getItem(key);
          return val !== undefined ? val : null;
        } catch (e) {
          return null;
        }
      }
      return Object.prototype.hasOwnProperty.call(this._store, key)
        ? this._store[key]
        : null;
    },

    /**
     * @param {string} key
     * @param {string} value
     * @returns {{ ok: boolean, error: string|null }}
     */
    set: function (key, value) {
      if (this.isAvailable) {
        try {
          window.localStorage.setItem(key, value);
          return { ok: true, error: null };
        } catch (e) {
          return { ok: false, error: e.message || "localStorage write failed" };
        }
      }
      try {
        this._store[key] = value;
        return { ok: true, error: null };
      } catch (e) {
        return { ok: false, error: e.message || "In-memory store write failed" };
      }
    },

    /**
     * @param {string} key
     */
    remove: function (key) {
      if (this.isAvailable) {
        try {
          window.localStorage.removeItem(key);
        } catch (e) {
          // best-effort; nothing to propagate
        }
      } else {
        delete this._store[key];
      }
    },
  };

  /* ----------------------------------------------------------
     Theme_Controller
     Applies and persists light/dark theme.
  ---------------------------------------------------------- */
  var Theme_Controller = {
    THEMES: { LIGHT: "light", DARK: "dark" },
    current: "light",

    /** Read saved theme, apply before first paint, wire toggle button. */
    init: function () {
      // Read saved theme from storage; fall back to "light" for any
      // unrecognized or missing value (Requirements 5.4, 5.5).
      var saved = LocalStorage_Manager.get("dashboard_theme");
      var theme =
        saved === this.THEMES.LIGHT || saved === this.THEMES.DARK
          ? saved
          : this.THEMES.LIGHT;

      // Apply synchronously so the correct theme is in place before
      // the first paint — prevents flash of wrong theme (Req 5.4).
      this.apply(theme);

      // Wire the toggle button click handler (Req 5.1).
      var self = this;
      var btn = document.getElementById("theme-toggle");
      if (btn) {
        btn.addEventListener("click", function () {
          self.toggle();
        });
      }
    },

    /**
     * Set data-theme on <html> and persist.
     * @param {string} theme  "light" | "dark"
     */
    apply: function (theme) {
      // Update the data-theme attribute on <html> — all CSS custom
      // properties are scoped to this attribute (Req 5.2).
      document.documentElement.dataset.theme = theme;
      this.current = theme;

      // Persist the preference so it survives page reloads (Req 5.3).
      LocalStorage_Manager.set("dashboard_theme", theme);
    },

    /** Flip current theme and call apply(). */
    toggle: function () {
      var next =
        this.current === this.THEMES.DARK
          ? this.THEMES.LIGHT
          : this.THEMES.DARK;
      this.apply(next);
    },
  };

  /* ----------------------------------------------------------
     Greeting_Panel
     Live clock, date, time-sensitive greeting, user name.
  ---------------------------------------------------------- */
  var Greeting_Panel = {
    _intervalId: null,

    /** Restore saved name, start clock interval, render. */
    init: function () {
      var self = this;

      // Restore saved name from storage (Req 1.10, 1.11)
      var savedName = LocalStorage_Manager.get("dashboard_username");
      var nameInput = document.getElementById("name-input");
      if (nameInput) {
        if (savedName) {
          nameInput.value = savedName;
        }
        // If no saved name, the placeholder "Enter your name" is shown (from HTML)

        // Wire Enter key on the name input (Req 1.8)
        nameInput.addEventListener("keydown", function (e) {
          if (e.key === "Enter") {
            self._setName(nameInput.value);
          }
        });
      }

      // Wire confirm button (Req 1.8)
      var confirmBtn = document.getElementById("name-confirm-btn");
      if (confirmBtn) {
        confirmBtn.addEventListener("click", function () {
          var input = document.getElementById("name-input");
          if (input) {
            self._setName(input.value);
          }
        });
      }

      // Perform initial render
      this._tick();

      // Start 1-second interval (Req 1.2)
      this._intervalId = setInterval(function () {
        self._tick();
      }, 1000);
    },

    /** Update time display and greeting; called every 1 second. */
    _tick: function () {
      var now = new Date();

      // Update time display (Req 1.2)
      var timeEl = document.getElementById("time-display");
      if (timeEl) {
        var hh = String(now.getHours()).padStart(2, "0");
        var mm = String(now.getMinutes()).padStart(2, "0");
        var ss = String(now.getSeconds()).padStart(2, "0");
        timeEl.textContent = hh + ":" + mm + ":" + ss;
      }

      // Update date display (Req 1.1)
      var dateEl = document.getElementById("date-display");
      if (dateEl) {
        var dayNames = [
          "Sunday", "Monday", "Tuesday", "Wednesday",
          "Thursday", "Friday", "Saturday"
        ];
        var monthNames = [
          "January", "February", "March", "April", "May", "June",
          "July", "August", "September", "October", "November", "December"
        ];
        var dayName = dayNames[now.getDay()];
        var monthName = monthNames[now.getMonth()];
        var dayNum = now.getDate();
        var year = now.getFullYear();
        dateEl.textContent = dayName + ", " + monthName + " " + dayNum + ", " + year;
      }

      // Update greeting (Req 1.3–1.7)
      var greetingEl = document.getElementById("greeting-text");
      if (greetingEl) {
        var greeting = this._getGreeting(now.getHours());
        var savedName = LocalStorage_Manager.get("dashboard_username");
        greetingEl.textContent = savedName
          ? greeting + ", " + savedName + "!"
          : greeting + "!";
      }
    },

    /**
     * Pure function — no side effects.
     * @param {number} hour  0–23
     * @returns {string}  "Good Morning" | "Good Afternoon" | "Good Evening" | "Good Night"
     */
    _getGreeting: function (hour) {
      if (hour >= 5 && hour <= 11) {
        return "Good Morning";
      } else if (hour >= 12 && hour <= 17) {
        return "Good Afternoon";
      } else if (hour >= 18 && hour <= 21) {
        return "Good Evening";
      } else {
        // 22–23 and 0–4 (Req 1.6)
        return "Good Night";
      }
    },

    /**
     * Validate, persist, and display the user's name.
     * @param {string} name
     */
    _setName: function (name) {
      var trimmed = name.trim();

      // Reject empty / whitespace-only (Req 1.12)
      if (trimmed.length === 0) {
        return;
      }

      // Enforce 50-char max (Req 1.8); input maxlength is already set in HTML
      if (trimmed.length > 50) {
        trimmed = trimmed.slice(0, 50);
      }

      // Persist (Req 1.9)
      LocalStorage_Manager.set("dashboard_username", trimmed);

      // Update the input field to show the trimmed value
      var nameInput = document.getElementById("name-input");
      if (nameInput) {
        nameInput.value = trimmed;
      }

      // Immediately refresh greeting with new name
      this._tick();
    },
  };

  /* ----------------------------------------------------------
     Focus_Timer
     25-minute Pomodoro countdown with start / stop / reset.
  ---------------------------------------------------------- */
  var Focus_Timer = {
    INITIAL_SECONDS: 1500, // 25 * 60
    _remainingSeconds: 1500,
    _intervalId: null,
    _isRunning: false,

    /** Render 25:00, wire Start / Stop / Reset controls. */
    init: function () {
      var self = this;

      // Initialize the display to 25:00 (Req 2.1)
      var displayEl = document.getElementById("timer-display");
      if (displayEl) {
        displayEl.textContent = this._formatTime(this._remainingSeconds);
      }

      // Wire Start button (Req 2.2)
      var startBtn = document.getElementById("timer-start-btn");
      if (startBtn) {
        startBtn.addEventListener("click", function () {
          self.start();
        });
      }

      // Wire Stop button (Req 2.4)
      var stopBtn = document.getElementById("timer-stop-btn");
      if (stopBtn) {
        stopBtn.addEventListener("click", function () {
          self.stop();
        });
      }

      // Wire Reset button (Req 2.5)
      var resetBtn = document.getElementById("timer-reset-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          self.reset();
        });
      }

      // Set initial control state (Start enabled, Stop disabled)
      this._updateControls();
    },

    /** Begin setInterval at 1000 ms; disable Start, enable Stop. */
    start: function () {
      // Prevent duplicate timers if already running (Req 2.9)
      if (this._isRunning) {
        return;
      }

      this._isRunning = true;
      this._updateControls();

      var self = this;
      this._intervalId = setInterval(function () {
        self._tick();
      }, 1000);
    },

    /** Call clearInterval; enable Start, disable Stop. */
    stop: function () {
      clearInterval(this._intervalId);
      this._intervalId = null;
      this._isRunning = false;
      this._updateControls();
    },

    /** Stop countdown, reset remaining seconds to 1500, update display. */
    reset: function () {
      // Stop any active countdown (Req 2.5)
      clearInterval(this._intervalId);
      this._intervalId = null;
      this._isRunning = false;

      // Reset remaining seconds to initial value
      this._remainingSeconds = this.INITIAL_SECONDS;

      // Update the display to 25:00
      var displayEl = document.getElementById("timer-display");
      if (displayEl) {
        displayEl.textContent = this._formatTime(this._remainingSeconds);
      }

      // Re-enable Start, disable Stop (Req 2.10)
      this._updateControls();
    },

    /** Decrement _remainingSeconds; update display; handle 00:00. */
    _tick: function () {
      // Decrement remaining seconds (Req 2.3)
      this._remainingSeconds -= 1;

      // Update the display
      var displayEl = document.getElementById("timer-display");
      if (displayEl) {
        displayEl.textContent = this._formatTime(this._remainingSeconds);
      }

      // Check if countdown has reached 00:00 (Req 2.6, 2.7, 2.8)
      if (this._remainingSeconds <= 0) {
        this._remainingSeconds = 0;
        this.stop(); // Stop the timer first (Req 2.6, 2.8)
        this._showCompletionNotification(); // Notify after stop (Req 2.7)
      }
    },

    /**
     * Pure function — no side effects.
     * @param {number} totalSeconds  0–1500
     * @returns {string}  "MM:SS" zero-padded
     */
    _formatTime: function (totalSeconds) {
      var minutes = Math.floor(totalSeconds / 60);
      var seconds = totalSeconds % 60;
      return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
    },

    /** Enable/disable Start and Stop buttons to reflect timer state. */
    _updateControls: function () {
      var startBtn = document.getElementById("timer-start-btn");
      var stopBtn = document.getElementById("timer-stop-btn");

      if (startBtn) {
        // Start is disabled while running (Req 2.9); enabled when paused/reset (Req 2.10)
        startBtn.disabled = this._isRunning;
      }

      if (stopBtn) {
        // Stop is disabled when paused/reset (Req 2.10); enabled while running (Req 2.2)
        stopBtn.disabled = !this._isRunning;
      }
    },

    /** Wrapped in try/catch so timer stop is unaffected by failure. */
    _showCompletionNotification: function () {
      try {
        // Show a visible on-screen notification (Req 2.7)
        // Using a simple alert as the most universally supported approach
        // Wrapped in try/catch so any failure here does not affect the stopped timer state (Req 2.8)
        var notification = document.createElement("div");
        notification.id = "timer-notification";
        notification.setAttribute("role", "alert");
        notification.setAttribute("aria-live", "assertive");
        notification.style.cssText = [
          "position:fixed",
          "top:1rem",
          "right:1rem",
          "z-index:9999",
          "padding:1rem 1.5rem",
          "background-color:var(--color-success)",
          "color:#ffffff",
          "font-weight:700",
          "font-size:1rem",
          "border-radius:var(--radius-md)",
          "box-shadow:var(--shadow-md)",
          "max-width:320px",
        ].join(";");
        notification.textContent = "🍅 Focus session complete! Great work!";

        document.body.appendChild(notification);

        // Auto-remove the notification after 5 seconds
        setTimeout(function () {
          if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
          }
        }, 5000);
      } catch (e) {
        // Notification failure must not affect timer state (Req 2.8)
        // Silently swallow the error
      }
    },
  };

  /* ----------------------------------------------------------
     Task_Manager
     Full-featured CRUD to-do list with sorting.
  ---------------------------------------------------------- */
  var Task_Manager = {
    _tasks: [],
    _currentSort: "pending",

    /** Restore tasks from storage, render list, wire UI events. */
    init: function () {
      // Restore tasks from storage (Req 3.14)
      var raw = LocalStorage_Manager.get("dashboard_tasks");
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          this._tasks = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          // JSON.parse failure: start with empty list, show warning (Req 3.15)
          this._tasks = [];
          var taskList = document.getElementById("task-list");
          if (taskList) {
            var warnEl = document.createElement("li");
            warnEl.className = "task-empty-state";
            warnEl.style.color = "var(--color-danger)";
            warnEl.textContent = "⚠️ Saved tasks could not be loaded (data corrupted).";
            taskList.appendChild(warnEl);
          }
        }
      } else {
        this._tasks = [];
      }

      // Wire add-task form (Req 3.1)
      var self = this;
      var taskInput = document.getElementById("task-input");
      var taskAddBtn = document.getElementById("task-add-btn");

      if (taskAddBtn && taskInput) {
        taskAddBtn.addEventListener("click", function () {
          var result = self.addTask(taskInput.value);
          if (result.ok) {
            taskInput.value = "";
            // Hide any previous error
            var errEl = document.getElementById("task-input-error");
            if (errEl) {
              errEl.hidden = true;
              errEl.textContent = "";
            }
          } else {
            var errEl2 = document.getElementById("task-input-error");
            if (errEl2) {
              errEl2.textContent = result.error;
              errEl2.hidden = false;
            }
          }
        });

        // Also submit on Enter key in the input
        taskInput.addEventListener("keydown", function (e) {
          if (e.key === "Enter") {
            taskAddBtn.click();
          }
        });

        // Clear error when user starts typing
        taskInput.addEventListener("input", function () {
          var errEl = document.getElementById("task-input-error");
          if (errEl && !errEl.hidden) {
            errEl.hidden = true;
            errEl.textContent = "";
          }
        });
      }

      // Wire sort control (Req 3.11)
      var sortSelect = document.getElementById("task-sort");
      if (sortSelect) {
        // Set the select to match current sort
        sortSelect.value = this._currentSort;
        sortSelect.addEventListener("change", function () {
          self.setSort(sortSelect.value);
        });
      }

      this._render();
    },

    /**
     * Validate and add a new task.
     * @param {string} title
     * @returns {{ ok: boolean, error: string|null }}
     */
    addTask: function (title) {
      // Trim and validate (Req 3.2, 3.3)
      var trimmed = (typeof title === "string") ? title.trim() : "";

      if (trimmed.length === 0) {
        return { ok: false, error: "Task title must not be empty." };
      }

      if (trimmed.length > 500) {
        trimmed = trimmed.slice(0, 500);
      }

      // Generate unique ID (Req 3.2)
      var id;
      try {
        id = (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
          ? crypto.randomUUID()
          : Date.now().toString();
      } catch (e) {
        id = Date.now().toString();
      }

      var task = {
        id: id,
        title: trimmed,
        completed: false,
        createdAt: Date.now(),
      };

      this._tasks.push(task);
      this._persist();
      this._render();

      return { ok: true, error: null };
    },

    /**
     * Flip completed status on the matching task.
     * @param {string} id
     */
    toggleTask: function (id) {
      for (var i = 0; i < this._tasks.length; i++) {
        if (this._tasks[i].id === id) {
          this._tasks[i].completed = !this._tasks[i].completed;
          break;
        }
      }
      this._persist();
      this._render();
    },

    /**
     * Enter inline editing state for a task.
     * Replaces the title span with an input + save/discard controls.
     * @param {string} id
     */
    beginEdit: function (id) {
      // Find the rendered list item for this task
      var taskList = document.getElementById("task-list");
      if (!taskList) return;

      var item = taskList.querySelector('[data-task-id="' + id + '"]');
      if (!item) return;

      // Find the task object
      var task = null;
      for (var i = 0; i < this._tasks.length; i++) {
        if (this._tasks[i].id === id) {
          task = this._tasks[i];
          break;
        }
      }
      if (!task) return;

      // Mark item as editing
      item.classList.add("task-item--editing");

      // Replace title span with an input
      var titleEl = item.querySelector(".task-item__title");
      if (titleEl) {
        titleEl.style.display = "none";
      }

      // Replace controls with edit controls
      var controlsEl = item.querySelector(".task-item__controls");
      if (controlsEl) {
        controlsEl.style.display = "none";
      }

      // Create edit container
      var editContainer = document.createElement("div");
      editContainer.className = "task-item__edit-container";
      editContainer.style.cssText = "display:flex;flex:1;gap:var(--space-xs);align-items:center;";

      var editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "input task-item__edit-input";
      editInput.value = task.title;
      editInput.maxLength = 500;
      editInput.setAttribute("aria-label", "Edit task title");
      editInput.style.cssText = "flex:1;font-size:0.95rem;padding:var(--space-xs) var(--space-sm);";

      var editError = document.createElement("span");
      editError.className = "task-item__edit-error inline-error";
      editError.setAttribute("role", "alert");
      editError.style.display = "none";

      var saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn btn--primary";
      saveBtn.textContent = "Save";
      saveBtn.setAttribute("aria-label", "Save task edit");
      saveBtn.style.fontSize = "0.8rem";
      saveBtn.style.padding = "var(--space-xs) var(--space-sm)";

      var discardBtn = document.createElement("button");
      discardBtn.type = "button";
      discardBtn.className = "btn btn--secondary";
      discardBtn.textContent = "Cancel";
      discardBtn.setAttribute("aria-label", "Discard task edit");
      discardBtn.style.fontSize = "0.8rem";
      discardBtn.style.padding = "var(--space-xs) var(--space-sm)";

      var self = this;
      saveBtn.addEventListener("click", function () {
        var result = self.saveEdit(id, editInput.value);
        if (!result.ok) {
          editError.textContent = result.error;
          editError.style.display = "inline";
        }
      });

      discardBtn.addEventListener("click", function () {
        self.discardEdit(id);
      });

      // Save on Enter, discard on Escape
      editInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          saveBtn.click();
        } else if (e.key === "Escape") {
          discardBtn.click();
        }
      });

      editContainer.appendChild(editInput);
      editContainer.appendChild(editError);
      editContainer.appendChild(saveBtn);
      editContainer.appendChild(discardBtn);

      item.appendChild(editContainer);

      // Focus the input
      editInput.focus();
      editInput.select();
    },

    /**
     * Validate and persist edited title.
     * @param {string} id
     * @param {string} newTitle
     * @returns {{ ok: boolean, error: string|null }}
     */
    saveEdit: function (id, newTitle) {
      var trimmed = (typeof newTitle === "string") ? newTitle.trim() : "";

      if (trimmed.length === 0) {
        return { ok: false, error: "Task title must not be empty." };
      }

      if (trimmed.length > 500) {
        trimmed = trimmed.slice(0, 500);
      }

      // Update the task in _tasks
      for (var i = 0; i < this._tasks.length; i++) {
        if (this._tasks[i].id === id) {
          this._tasks[i].title = trimmed;
          break;
        }
      }

      this._persist();
      this._render();

      return { ok: true, error: null };
    },

    /**
     * Exit editing state without saving.
     * @param {string} id
     */
    discardEdit: function (id) {
      // Simply re-render, which will discard any unsaved DOM changes
      this._render();
    },

    /**
     * Remove task with matching id.
     * @param {string} id
     */
    deleteTask: function (id) {
      this._tasks = this._tasks.filter(function (t) {
        return t.id !== id;
      });
      this._persist();
      this._render();
    },

    /**
     * Update sort option and re-render.
     * @param {string} option  "az" | "za" | "completed" | "pending"
     */
    setSort: function (option) {
      this._currentSort = option;
      this._render();
    },

    /**
     * Pure function — returns sorted copy, does not mutate _tasks.
     * @returns {Array}
     */
    _getSortedTasks: function () {
      // Shallow copy to avoid mutating the original array (Req 3.12)
      var copy = this._tasks.slice();

      var sort = this._currentSort;

      copy.sort(function (a, b) {
        if (sort === "az") {
          // A–Z alphabetical, case-insensitive
          return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
        } else if (sort === "za") {
          // Z–A alphabetical, case-insensitive
          return b.title.toLowerCase().localeCompare(a.title.toLowerCase());
        } else if (sort === "completed") {
          // Completed tasks first; stable by insertion order within same status
          if (a.completed === b.completed) return a.createdAt - b.createdAt;
          return a.completed ? -1 : 1;
        } else if (sort === "pending") {
          // Pending tasks first; stable by insertion order within same status
          if (a.completed === b.completed) return a.createdAt - b.createdAt;
          return a.completed ? 1 : -1;
        }
        // Default: insertion order
        return a.createdAt - b.createdAt;
      });

      return copy;
    },

    /** Serialize _tasks to JSON and write to LocalStorage_Manager. */
    _persist: function () {
      try {
        var json = JSON.stringify(this._tasks);
        var result = LocalStorage_Manager.set("dashboard_tasks", json);
        if (!result.ok) {
          console.warn("Task_Manager: failed to persist tasks —", result.error);
        }
      } catch (e) {
        console.warn("Task_Manager: failed to serialize tasks —", e.message);
      }
    },

    /** Re-render the task list DOM from current state. */
    _render: function () {
      var taskList = document.getElementById("task-list");
      if (!taskList) return;

      // Clear the list
      taskList.innerHTML = "";

      var sorted = this._getSortedTasks();

      if (sorted.length === 0) {
        // Show empty-state message (Req 3.4 implies showing the list; handle empty gracefully)
        var emptyEl = document.createElement("li");
        emptyEl.className = "task-empty-state";
        emptyEl.textContent = "No tasks yet. Add one above!";
        taskList.appendChild(emptyEl);
        return;
      }

      for (var i = 0; i < sorted.length; i++) {
        taskList.appendChild(this._renderTask(sorted[i]));
      }
    },

    /**
     * Build and return a task list item element.
     * @param {Object} task  { id, title, completed, createdAt }
     * @returns {HTMLElement}
     */
    _renderTask: function (task) {
      var self = this;
      var li = document.createElement("li");
      li.className = "task-item" + (task.completed ? " task-item--completed" : "");
      li.setAttribute("data-task-id", task.id);

      // ── Toggle checkbox / button ──
      var toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn btn--secondary task-item__toggle";
      toggleBtn.setAttribute("aria-label", task.completed ? "Mark task as pending" : "Mark task as completed");
      toggleBtn.setAttribute("aria-pressed", task.completed ? "true" : "false");
      toggleBtn.style.cssText = "font-size:1rem;padding:var(--space-xs);line-height:1;min-width:2rem;";
      toggleBtn.textContent = task.completed ? "✓" : "○";
      toggleBtn.addEventListener("click", function () {
        self.toggleTask(task.id);
      });

      // ── Title ──
      var titleSpan = document.createElement("span");
      titleSpan.className = "task-item__title";
      titleSpan.textContent = task.title;

      // ── Controls (edit + delete) ──
      var controlsDiv = document.createElement("div");
      controlsDiv.className = "task-item__controls";

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn--secondary";
      editBtn.textContent = "Edit";
      editBtn.setAttribute("aria-label", "Edit task: " + task.title);
      editBtn.style.cssText = "font-size:0.8rem;padding:var(--space-xs) var(--space-sm);";
      editBtn.addEventListener("click", function () {
        self.beginEdit(task.id);
      });

      var deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn--danger";
      deleteBtn.textContent = "Delete";
      deleteBtn.setAttribute("aria-label", "Delete task: " + task.title);
      deleteBtn.style.cssText = "font-size:0.8rem;padding:var(--space-xs) var(--space-sm);";
      deleteBtn.addEventListener("click", function () {
        self.deleteTask(task.id);
      });

      controlsDiv.appendChild(editBtn);
      controlsDiv.appendChild(deleteBtn);

      li.appendChild(toggleBtn);
      li.appendChild(titleSpan);
      li.appendChild(controlsDiv);

      return li;
    },
  };

  // Expose Task_Manager for test hooks (required by task spec)
  window.__Task_Manager = Task_Manager;

  /* ----------------------------------------------------------
     Quick_Links_Manager
     Save and open user-defined URLs.
  ---------------------------------------------------------- */
  var Quick_Links_Manager = {
    MAX_LINKS: 20,
    _links: [],

    /** Restore links from storage, render list, wire UI events. */
    init: function () {
      // Restore links from storage (Req 4.10)
      var raw = LocalStorage_Manager.get("dashboard_links");
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          this._links = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
          this._links = [];
        }
      } else {
        this._links = [];
      }

      // Wire add-link form
      var self = this;
      var labelInput = document.getElementById("link-label-input");
      var urlInput = document.getElementById("link-url-input");
      var addBtn = document.getElementById("link-add-btn");

      if (addBtn && labelInput && urlInput) {
        addBtn.addEventListener("click", function () {
          var result = self.addLink(labelInput.value, urlInput.value);
          if (result.ok) {
            labelInput.value = "";
            urlInput.value = "";
            // Hide any previous error
            var errEl = document.getElementById("link-input-error");
            if (errEl) {
              errEl.hidden = true;
              errEl.textContent = "";
            }
          }
          // Errors are shown inside addLink via _showError; no extra action needed here
        });

        // Clear error when user starts typing in either field
        labelInput.addEventListener("input", function () {
          var errEl = document.getElementById("link-input-error");
          if (errEl && !errEl.hidden) {
            errEl.hidden = true;
            errEl.textContent = "";
          }
        });
        urlInput.addEventListener("input", function () {
          var errEl = document.getElementById("link-input-error");
          if (errEl && !errEl.hidden) {
            errEl.hidden = true;
            errEl.textContent = "";
          }
        });
      }

      this._render();
    },

    /**
     * Validate and add a new quick link.
     * @param {string} label
     * @param {string} url
     * @returns {{ ok: boolean, error: string|null }}
     */
    addLink: function (label, url) {
      // Trim label; reject empty/whitespace-only (Req 4.3)
      var trimmedLabel = (typeof label === "string") ? label.trim() : "";
      if (trimmedLabel.length === 0) {
        var emptyLabelErr = "Label is required.";
        this._showError(emptyLabelErr);
        return { ok: false, error: emptyLabelErr };
      }

      // Enforce 100-char label max (Req 4.1)
      if (trimmedLabel.length > 100) {
        var labelTooLongErr = "Label must be 100 characters or fewer.";
        this._showError(labelTooLongErr);
        return { ok: false, error: labelTooLongErr };
      }

      // Trim URL; validate via _validateUrl (Req 4.2, 4.4)
      var trimmedUrl = (typeof url === "string") ? url.trim() : "";
      if (!this._validateUrl(trimmedUrl)) {
        var invalidUrlErr = "URL must start with http:// or https://.";
        this._showError(invalidUrlErr);
        return { ok: false, error: invalidUrlErr };
      }

      // Enforce 2048-char URL max (Req 4.1)
      if (trimmedUrl.length > 2048) {
        var urlTooLongErr = "URL must be 2048 characters or fewer.";
        this._showError(urlTooLongErr);
        return { ok: false, error: urlTooLongErr };
      }

      // Enforce MAX_LINKS cap (Req 4.11)
      if (this._links.length >= this.MAX_LINKS) {
        var maxErr = "Maximum of " + this.MAX_LINKS + " links reached.";
        this._showError(maxErr);
        return { ok: false, error: maxErr };
      }

      // Generate unique id (Req 4.2)
      var id;
      try {
        id = (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
          ? crypto.randomUUID()
          : Date.now().toString();
      } catch (e) {
        id = Date.now().toString();
      }

      var link = { id: id, label: trimmedLabel, url: trimmedUrl };

      // Push to _links and attempt to persist (Req 4.9)
      this._links.push(link);
      var persistResult = this._persist();
      if (persistResult && persistResult.ok === false) {
        // Rollback: remove the link just added
        this._links.pop();
        var persistErr = "Could not save link: " + (persistResult.error || "storage error");
        this._showError(persistErr);
        return { ok: false, error: persistErr };
      }

      this._render();
      return { ok: true, error: null };
    },

    /**
     * Remove link with matching id; rollback on storage failure.
     * @param {string} id
     */
    deleteLink: function (id) {
      // Find the original index so we can rollback if needed (Req 4.9)
      var originalIndex = -1;
      var removedLink = null;
      for (var i = 0; i < this._links.length; i++) {
        if (this._links[i].id === id) {
          originalIndex = i;
          removedLink = this._links[i];
          break;
        }
      }

      if (originalIndex === -1) {
        // Nothing to remove
        return;
      }

      // Filter out the target link (Req 4.8)
      this._links = this._links.filter(function (l) { return l.id !== id; });

      // Attempt to persist (Req 4.9)
      var persistResult = this._persist();
      if (persistResult && persistResult.ok === false) {
        // Rollback: re-insert at original index
        this._links.splice(originalIndex, 0, removedLink);
        this._showError("Could not delete link: " + (persistResult.error || "storage error"));
        this._render();
        return;
      }

      this._render();
    },

    /**
     * Pure function — no side effects.
     * @param {string} url
     * @returns {boolean}  true if url starts with "http://" or "https://"
     */
    _validateUrl: function (url) {
      if (typeof url !== "string") return false;
      return url.indexOf("http://") === 0 || url.indexOf("https://") === 0;
    },

    /**
     * Serialize _links to JSON and write to LocalStorage_Manager.
     * @returns {{ ok: boolean, error: string|null }}
     */
    _persist: function () {
      try {
        var json = JSON.stringify(this._links);
        return LocalStorage_Manager.set("dashboard_links", json);
      } catch (e) {
        return { ok: false, error: e.message || "Serialization failed" };
      }
    },

    /** Re-render the links list DOM from current state. */
    _render: function () {
      var linksList = document.getElementById("links-list");
      if (!linksList) return;

      // Clear the list
      linksList.innerHTML = "";

      if (this._links.length === 0) {
        // Show empty-state message (Req 4.6)
        var emptyEl = document.createElement("li");
        emptyEl.className = "links-empty-state";
        emptyEl.textContent = "No links saved yet.";
        linksList.appendChild(emptyEl);
        return;
      }

      for (var i = 0; i < this._links.length; i++) {
        linksList.appendChild(this._renderLink(this._links[i]));
      }
    },

    /**
     * Build and return a link list item element.
     * @param {Object} link  { id, label, url }
     * @returns {HTMLElement}
     */
    _renderLink: function (link) {
      var self = this;
      var li = document.createElement("li");
      li.className = "link-item";
      li.setAttribute("data-link-id", link.id);

      // Anchor tag (Req 4.5, 4.7)
      var anchor = document.createElement("a");
      anchor.href = link.url;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.className = "link-item__anchor";
      anchor.textContent = link.label;

      // Delete button (Req 4.8)
      var deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn--danger";
      deleteBtn.textContent = "Delete";
      deleteBtn.setAttribute("aria-label", "Delete link: " + link.label);
      deleteBtn.style.cssText = "font-size:0.8rem;padding:var(--space-xs) var(--space-sm);";
      deleteBtn.addEventListener("click", function () {
        self.deleteLink(link.id);
      });

      li.appendChild(anchor);
      li.appendChild(deleteBtn);

      return li;
    },

    /**
     * Show an inline error in the add-link form area.
     * @param {string} message
     */
    _showError: function (message) {
      var errEl = document.getElementById("link-input-error");
      if (errEl) {
        errEl.textContent = message;
        errEl.hidden = false;
      }
    },
  };

  // Expose Quick_Links_Manager for test hooks
  window.__Quick_Links_Manager = Quick_Links_Manager;

  // ── Test hook — only active in Node/Jest environment ──
  // Allows property-based tests to import pure functions directly.
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      Greeting_Panel: Greeting_Panel,
      Focus_Timer: Focus_Timer,
      Task_Manager: Task_Manager,
      Quick_Links_Manager: Quick_Links_Manager,
      Theme_Controller: Theme_Controller,
      LocalStorage_Manager: LocalStorage_Manager,
    };
  }

  /* ----------------------------------------------------------
     BOOT — DOMContentLoaded
     Initialize modules in the required order:
       1. LocalStorage_Manager
       2. Theme_Controller
       3. Greeting_Panel
       4. Focus_Timer
       5. Task_Manager
       6. Quick_Links_Manager
  ---------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    LocalStorage_Manager.init();
    Theme_Controller.init();
    Greeting_Panel.init();
    Focus_Timer.init();
    Task_Manager.init();
    Quick_Links_Manager.init();
  });

}());
