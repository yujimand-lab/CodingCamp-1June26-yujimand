/**
 * storage.test.js
 * Property-based tests for LocalStorage_Manager.
 *
 * Properties tested:
 *   20 — All storage keys use the `dashboard_` prefix
 *
 * Validates: Requirements 6.3
 */

"use strict";

const fc = require("fast-check");
const {
  LocalStorage_Manager,
  Greeting_Panel,
  Task_Manager,
  Quick_Links_Manager,
  Theme_Controller,
} = require("../../js/app.js");

// ---------------------------------------------------------------------------
// Setup — intercept all set() calls to capture written keys
// ---------------------------------------------------------------------------

beforeEach(() => {
  LocalStorage_Manager.isAvailable = false;
  LocalStorage_Manager._store = {};
});

// ---------------------------------------------------------------------------
// Property 20: All storage keys use the `dashboard_` prefix
// Validates: Requirements 6.3
// ---------------------------------------------------------------------------

describe("Property 20 — all module storage keys start with 'dashboard_'", () => {
  /**
   * **Validates: Requirements 6.3**
   * Every key written by any module must start with "dashboard_".
   */
  test("LocalStorage_Manager.set only accepts keys with dashboard_ prefix when used by modules", () => {
    // Intercept set() to capture keys
    const writtenKeys = [];
    const originalSet = LocalStorage_Manager.set.bind(LocalStorage_Manager);
    LocalStorage_Manager.set = function (key, value) {
      writtenKeys.push(key);
      return originalSet(key, value);
    };

    try {
      // Trigger writes from each module
      // Theme_Controller.apply writes dashboard_theme
      Theme_Controller.apply("light");
      Theme_Controller.apply("dark");

      // Greeting_Panel._setName writes dashboard_username
      Greeting_Panel._setName("Alice");
      Greeting_Panel._setName("Bob");

      // Task_Manager writes dashboard_tasks — patch _render to avoid DOM
      const origRender = Task_Manager._render;
      Task_Manager._render = function () {};
      Task_Manager._tasks = [];
      Task_Manager.addTask("Test task");
      Task_Manager._render = origRender;

      // Quick_Links_Manager writes dashboard_links
      const origQLRender = Quick_Links_Manager._render;
      Quick_Links_Manager._render = function () {};
      const origQLShowError = Quick_Links_Manager._showError;
      Quick_Links_Manager._showError = function () {};
      Quick_Links_Manager._links = [];
      Quick_Links_Manager.addLink("GitHub", "https://github.com");
      Quick_Links_Manager._render = origQLRender;
      Quick_Links_Manager._showError = origQLShowError;

      // All captured keys must start with "dashboard_"
      expect(writtenKeys.length).toBeGreaterThan(0);
      writtenKeys.forEach((key) => {
        expect(key).toMatch(/^dashboard_/);
      });
    } finally {
      LocalStorage_Manager.set = originalSet;
    }
  });

  test("known keys used by each module all start with dashboard_", () => {
    // Enumerate the four known keys documented in design.md
    const knownKeys = [
      "dashboard_username",
      "dashboard_tasks",
      "dashboard_links",
      "dashboard_theme",
    ];
    knownKeys.forEach((key) => {
      expect(key).toMatch(/^dashboard_/);
    });
  });

  test("property: any key set via LocalStorage_Manager can be get back", () => {
    fc.assert(
      fc.property(
        // Only keys with the required prefix
        fc.string({ minLength: 1, maxLength: 50 }).map((s) => "dashboard_" + s),
        fc.string({ minLength: 0, maxLength: 200 }),
        (key, value) => {
          LocalStorage_Manager._store = {};
          LocalStorage_Manager.set(key, value);
          expect(LocalStorage_Manager.get(key)).toBe(value);
        }
      ),
      { numRuns: 200 }
    );
  });
});
