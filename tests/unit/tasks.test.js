/**
 * tasks.test.js
 * Property-based tests for Task_Manager.
 *
 * Properties tested:
 *   7  — Valid task addition creates correct Task (completed=false, unique id)
 *   8  — Empty/whitespace task titles are rejected
 *   9  — Task completion toggle is an involution
 *   10 — Task deletion removes exactly the target task
 *   11 — Sort is non-destructive (does not mutate _tasks)
 *
 * Validates: Requirements 3.2, 3.3, 3.5, 3.10, 3.12
 */

"use strict";

const fc = require("fast-check");
const { Task_Manager, LocalStorage_Manager } = require("../../js/app.js");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Reset Task_Manager to a clean state before each test. */
function resetTaskManager() {
  Task_Manager._tasks = [];
  Task_Manager._currentSort = "pending";
  // Prevent _render() from failing in Node (no DOM)
  Task_Manager._render = function () {};
  Task_Manager._persist = function () {};
}

// ---------------------------------------------------------------------------
// Property 7: Valid task addition creates a correct Task
// Validates: Requirements 3.2
// ---------------------------------------------------------------------------

describe("Property 7 — addTask creates a correct Task", () => {
  /**
   * **Validates: Requirements 3.2**
   * For any non-empty string title (≤500 chars), addTask adds exactly one
   * new Task with title === input, completed === false, and a non-empty id.
   */
  beforeEach(resetTaskManager);

  test("adds exactly one task with correct shape", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 500 }).filter((s) => s.trim().length > 0),
        (title) => {
          resetTaskManager();
          const before = Task_Manager._tasks.length;
          const result = Task_Manager.addTask(title);

          expect(result.ok).toBe(true);
          expect(Task_Manager._tasks.length).toBe(before + 1);

          const added = Task_Manager._tasks[Task_Manager._tasks.length - 1];
          expect(added.title).toBe(title.trim());
          expect(added.completed).toBe(false);
          expect(typeof added.id).toBe("string");
          expect(added.id.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 200 }
    );
  });

  test("each added task has a unique id", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.string({ minLength: 1, maxLength: 100 }).filter((s) => s.trim().length > 0),
          { minLength: 2, maxLength: 10 }
        ),
        (titles) => {
          resetTaskManager();
          titles.forEach((t) => Task_Manager.addTask(t));
          const ids = Task_Manager._tasks.map((t) => t.id);
          const uniqueIds = new Set(ids);
          expect(uniqueIds.size).toBe(ids.length);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 8: Empty/whitespace task titles are rejected
// Validates: Requirements 3.3
// ---------------------------------------------------------------------------

describe("Property 8 — empty/whitespace titles are rejected", () => {
  /**
   * **Validates: Requirements 3.3**
   * For any empty string or all-whitespace string, addTask returns
   * { ok: false } and _tasks.length is unchanged.
   */
  beforeEach(resetTaskManager);

  test("empty string is rejected", () => {
    const before = Task_Manager._tasks.length;
    const result = Task_Manager.addTask("");
    expect(result.ok).toBe(false);
    expect(Task_Manager._tasks.length).toBe(before);
  });

  test("whitespace-only titles are rejected", () => {
    fc.assert(
      fc.property(
        fc.stringOf(fc.constantFrom(" ", "\t", "\n"), { minLength: 1, maxLength: 20 }),
        (ws) => {
          resetTaskManager();
          const before = Task_Manager._tasks.length;
          const result = Task_Manager.addTask(ws);
          expect(result.ok).toBe(false);
          expect(Task_Manager._tasks.length).toBe(before);
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 9: Task completion toggle is an involution
// Validates: Requirements 3.5
// ---------------------------------------------------------------------------

describe("Property 9 — toggleTask is an involution", () => {
  /**
   * **Validates: Requirements 3.5**
   * toggleTask(id) flips completed. Calling it twice restores the original state.
   */
  beforeEach(resetTaskManager);

  test("single toggle flips completed", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
        fc.boolean(),
        (title, initialCompleted) => {
          resetTaskManager();
          Task_Manager.addTask(title);
          const task = Task_Manager._tasks[0];
          // Set to desired initial state
          task.completed = initialCompleted;

          Task_Manager.toggleTask(task.id);
          expect(Task_Manager._tasks[0].completed).toBe(!initialCompleted);
        }
      ),
      { numRuns: 200 }
    );
  });

  test("double toggle restores original completed state", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
        fc.boolean(),
        (title, initialCompleted) => {
          resetTaskManager();
          Task_Manager.addTask(title);
          const task = Task_Manager._tasks[0];
          task.completed = initialCompleted;

          Task_Manager.toggleTask(task.id);
          Task_Manager.toggleTask(task.id);
          expect(Task_Manager._tasks[0].completed).toBe(initialCompleted);
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 10: Task deletion removes exactly the target task
// Validates: Requirements 3.10
// ---------------------------------------------------------------------------

describe("Property 10 — deleteTask removes exactly the target", () => {
  /**
   * **Validates: Requirements 3.10**
   * deleteTask(id) removes only the task with that id; all others remain.
   */
  beforeEach(resetTaskManager);

  test("deleted task is no longer in _tasks", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
          { minLength: 1, maxLength: 10 }
        ),
        fc.nat(),
        (titles, indexSeed) => {
          resetTaskManager();
          titles.forEach((t) => Task_Manager.addTask(t));
          const tasks = Task_Manager._tasks.slice();
          const idx = indexSeed % tasks.length;
          const target = tasks[idx];

          Task_Manager.deleteTask(target.id);
          const remaining = Task_Manager._tasks;

          expect(remaining.find((t) => t.id === target.id)).toBeUndefined();
        }
      ),
      { numRuns: 200 }
    );
  });

  test("other tasks remain unchanged after deletion", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
          { minLength: 2, maxLength: 10 }
        ),
        fc.nat(),
        (titles, indexSeed) => {
          resetTaskManager();
          titles.forEach((t) => Task_Manager.addTask(t));
          const snapshot = Task_Manager._tasks.map((t) => ({ ...t }));
          const idx = indexSeed % snapshot.length;
          const target = snapshot[idx];

          Task_Manager.deleteTask(target.id);
          const remaining = Task_Manager._tasks;

          // Every task that wasn't the target must still be present and unchanged
          const others = snapshot.filter((t) => t.id !== target.id);
          expect(remaining.length).toBe(others.length);
          others.forEach((orig) => {
            const found = remaining.find((t) => t.id === orig.id);
            expect(found).toBeDefined();
            expect(found.title).toBe(orig.title);
            expect(found.completed).toBe(orig.completed);
          });
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 11: Sort is non-destructive
// Validates: Requirements 3.12
// ---------------------------------------------------------------------------

describe("Property 11 — _getSortedTasks is non-destructive", () => {
  /**
   * **Validates: Requirements 3.12**
   * _getSortedTasks returns a sorted copy and does not mutate _tasks.
   */
  beforeEach(resetTaskManager);

  const SORT_OPTIONS = ["az", "za", "completed", "pending"];

  test("original _tasks is not mutated after calling _getSortedTasks", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
          { minLength: 1, maxLength: 10 }
        ),
        fc.constantFrom(...SORT_OPTIONS),
        (titles, sortOpt) => {
          resetTaskManager();
          titles.forEach((t) => Task_Manager.addTask(t));

          const originalOrder = Task_Manager._tasks.map((t) => t.id);
          Task_Manager._currentSort = sortOpt;
          const sorted = Task_Manager._getSortedTasks();
          const afterOrder = Task_Manager._tasks.map((t) => t.id);

          // _tasks must not be mutated
          expect(afterOrder).toEqual(originalOrder);
          // Sorted result contains same elements
          expect(sorted.length).toBe(Task_Manager._tasks.length);
          const sortedIds = sorted.map((t) => t.id).sort();
          const taskIds   = Task_Manager._tasks.map((t) => t.id).sort();
          expect(sortedIds).toEqual(taskIds);
        }
      ),
      { numRuns: 200 }
    );
  });

  test("returned array is a different reference from _tasks", () => {
    resetTaskManager();
    Task_Manager.addTask("Test task");
    const sorted = Task_Manager._getSortedTasks();
    expect(sorted).not.toBe(Task_Manager._tasks);
  });
});
