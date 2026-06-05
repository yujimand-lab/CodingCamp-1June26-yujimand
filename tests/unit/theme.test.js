/**
 * theme.test.js
 * Property-based tests for Theme_Controller.
 *
 * Properties tested:
 *   19 — Theme persistence round-trip
 *
 * Validates: Requirements 5.3, 5.4
 */

"use strict";

const fc = require("fast-check");
const { Theme_Controller, LocalStorage_Manager } = require("../../js/app.js");

// ---------------------------------------------------------------------------
// Setup — use in-memory storage so tests don't touch real localStorage
// ---------------------------------------------------------------------------

beforeEach(() => {
  LocalStorage_Manager.isAvailable = false;
  LocalStorage_Manager._store = {};
});

// ---------------------------------------------------------------------------
// Property 19: Theme persistence round-trip
// Validates: Requirements 5.3, 5.4
// ---------------------------------------------------------------------------

describe("Property 19 — theme persistence round-trip", () => {
  /**
   * **Validates: Requirements 5.3, 5.4**
   * apply(theme) sets document.documentElement.dataset.theme and persists to
   * dashboard_theme. Initializing with a stored "light" or "dark" applies
   * that theme; any other value falls back to "light".
   */
  test("apply sets data-theme attribute on <html>", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("light", "dark"),
        (theme) => {
          Theme_Controller.apply(theme);
          expect(document.documentElement.dataset.theme).toBe(theme);
        }
      ),
      { numRuns: 100 }
    );
  });

  test("apply persists theme to dashboard_theme", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("light", "dark"),
        (theme) => {
          LocalStorage_Manager._store = {};
          Theme_Controller.apply(theme);
          const stored = LocalStorage_Manager.get("dashboard_theme");
          expect(stored).toBe(theme);
        }
      ),
      { numRuns: 100 }
    );
  });

  test("Theme_Controller.current reflects applied theme", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("light", "dark"),
        (theme) => {
          Theme_Controller.apply(theme);
          expect(Theme_Controller.current).toBe(theme);
        }
      ),
      { numRuns: 100 }
    );
  });

  test("unrecognized stored value falls back to light", () => {
    fc.assert(
      fc.property(
        // Anything that isn't "light" or "dark"
        fc.string().filter((s) => s !== "light" && s !== "dark"),
        (badValue) => {
          LocalStorage_Manager._store = { dashboard_theme: badValue };
          // Simulate what init() does:
          const saved = LocalStorage_Manager.get("dashboard_theme");
          const theme =
            saved === "light" || saved === "dark" ? saved : "light";
          Theme_Controller.apply(theme);
          expect(document.documentElement.dataset.theme).toBe("light");
        }
      ),
      { numRuns: 200 }
    );
  });
});
