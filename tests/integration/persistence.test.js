/**
 * persistence.test.js
 * Integration property-based tests for storage round-trips.
 *
 * Properties tested:
 *   12 — Task list storage round-trip
 *   17 — Link list storage round-trip
 *
 * Validates: Requirements 3.13, 3.14, 4.9, 4.10
 */

"use strict";

const fc = require("fast-check");
const {
  Task_Manager,
  Quick_Links_Manager,
  LocalStorage_Manager,
} = require("../../js/app.js");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resetTaskManager() {
  Task_Manager._tasks = [];
  Task_Manager._currentSort = "pending";
  Task_Manager._render = function () {};
  Task_Manager._persist = function () {
    try {
      var json = JSON.stringify(Task_Manager._tasks);
      return LocalStorage_Manager.set("dashboard_tasks", json);
    } catch (e) {
      return { ok: false, error: e.message };
    }
  };
}

function resetLinksManager() {
  Quick_Links_Manager._links = [];
  Quick_Links_Manager._render = function () {};
  Quick_Links_Manager._showError = function () {};
}

// ---------------------------------------------------------------------------
// Property 12: Task list storage round-trip
// Validates: Requirements 3.13, 3.14
// ---------------------------------------------------------------------------

describe("Property 12 — task list storage round-trip", () => {
  /**
   * **Validates: Requirements 3.13, 3.14**
   * After any mutation to Task_Manager, the JSON at dashboard_tasks
   * deserializes to an array equal to _tasks.
   */
  beforeEach(() => {
    LocalStorage_Manager.isAvailable = false;
    LocalStorage_Manager._store = {};
    resetTaskManager();
  });

  test("after addTask the stored JSON matches _tasks", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.string({ minLength: 1, maxLength: 100 }).filter((s) => s.trim().length > 0),
          { minLength: 1, maxLength: 10 }
        ),
        (titles) => {
          LocalStorage_Manager._store = {};
          resetTaskManager();
          titles.forEach((t) => Task_Manager.addTask(t));

          const raw = LocalStorage_Manager.get("dashboard_tasks");
          expect(raw).not.toBeNull();
          const parsed = JSON.parse(raw);
          expect(parsed.length).toBe(Task_Manager._tasks.length);
          parsed.forEach((storedTask, i) => {
            expect(storedTask.id).toBe(Task_Manager._tasks[i].id);
            expect(storedTask.title).toBe(Task_Manager._tasks[i].title);
            expect(storedTask.completed).toBe(Task_Manager._tasks[i].completed);
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  test("restoring from stored JSON reproduces _tasks", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.string({ minLength: 1, maxLength: 100 }).filter((s) => s.trim().length > 0),
          { minLength: 1, maxLength: 5 }
        ),
        (titles) => {
          LocalStorage_Manager._store = {};
          resetTaskManager();

          // Add tasks and persist them
          titles.forEach((t) => Task_Manager.addTask(t));
          const snapshot = Task_Manager._tasks.map((t) => ({ ...t }));

          // Now simulate a fresh init from storage
          const raw = LocalStorage_Manager.get("dashboard_tasks");
          resetTaskManager();
          if (raw) {
            const parsed = JSON.parse(raw);
            Task_Manager._tasks = Array.isArray(parsed) ? parsed : [];
          }

          expect(Task_Manager._tasks.length).toBe(snapshot.length);
          snapshot.forEach((orig, i) => {
            expect(Task_Manager._tasks[i].id).toBe(orig.id);
            expect(Task_Manager._tasks[i].title).toBe(orig.title);
            expect(Task_Manager._tasks[i].completed).toBe(orig.completed);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 17: Link list storage round-trip
// Validates: Requirements 4.9, 4.10
// ---------------------------------------------------------------------------

describe("Property 17 — link list storage round-trip", () => {
  /**
   * **Validates: Requirements 4.9, 4.10**
   * After any mutation to Quick_Links_Manager, the JSON at dashboard_links
   * deserializes to an array equal to _links.
   */
  beforeEach(() => {
    LocalStorage_Manager.isAvailable = false;
    LocalStorage_Manager._store = {};
    resetLinksManager();
  });

  test("after addLink the stored JSON matches _links", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            label: fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
            url: fc.oneof(
              fc.constant("https://example.com"),
              fc.constant("http://test.org"),
              fc.string({ minLength: 8, maxLength: 50 })
                .map((s) => "https://" + s.replace(/[^a-zA-Z0-9./-]/g, "x")),
            ),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        (entries) => {
          LocalStorage_Manager._store = {};
          resetLinksManager();

          entries.forEach(({ label, url }) => Quick_Links_Manager.addLink(label, url));

          const raw = LocalStorage_Manager.get("dashboard_links");
          expect(raw).not.toBeNull();
          const parsed = JSON.parse(raw);
          expect(parsed.length).toBe(Quick_Links_Manager._links.length);
          parsed.forEach((storedLink, i) => {
            expect(storedLink.id).toBe(Quick_Links_Manager._links[i].id);
            expect(storedLink.label).toBe(Quick_Links_Manager._links[i].label);
            expect(storedLink.url).toBe(Quick_Links_Manager._links[i].url);
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  test("restoring from stored JSON reproduces _links", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            label: fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
            url: fc.oneof(
              fc.constant("https://example.com"),
              fc.constant("http://test.org"),
            ),
          }),
          { minLength: 1, maxLength: 5 }
        ),
        (entries) => {
          LocalStorage_Manager._store = {};
          resetLinksManager();

          entries.forEach(({ label, url }) => Quick_Links_Manager.addLink(label, url));
          const snapshot = Quick_Links_Manager._links.map((l) => ({ ...l }));

          // Simulate fresh init from storage
          const raw = LocalStorage_Manager.get("dashboard_links");
          resetLinksManager();
          if (raw) {
            const parsed = JSON.parse(raw);
            Quick_Links_Manager._links = Array.isArray(parsed) ? parsed : [];
          }

          expect(Quick_Links_Manager._links.length).toBe(snapshot.length);
          snapshot.forEach((orig, i) => {
            expect(Quick_Links_Manager._links[i].id).toBe(orig.id);
            expect(Quick_Links_Manager._links[i].label).toBe(orig.label);
            expect(Quick_Links_Manager._links[i].url).toBe(orig.url);
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});
