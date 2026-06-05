/**
 * timer.test.js
 * Property-based tests for Focus_Timer pure functions.
 *
 * Properties tested:
 *   6 — _formatTime(s) for s in [0, 1500] produces correct MM:SS
 *
 * Validates: Requirements 2.2, 2.3, 2.6
 */

"use strict";

const fc = require("fast-check");
const { Focus_Timer } = require("../../js/app.js");

// ---------------------------------------------------------------------------
// Property 6: Timer format produces correct MM:SS
// Validates: Requirements 2.2, 2.3, 2.6
// ---------------------------------------------------------------------------

describe("Property 6 — _formatTime produces correct MM:SS for s in [0, 1500]", () => {
  /**
   * **Validates: Requirements 2.2, 2.3, 2.6**
   * For any integer s in [0, 1500], _formatTime(s) returns "MM:SS"
   * where the numeric values correctly represent total minutes and
   * remaining seconds, with zero-padding.
   */
  test("output matches /^\\d{2}:\\d{2}$/ format", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1500 }),
        (s) => {
          const result = Focus_Timer._formatTime(s);
          expect(result).toMatch(/^\d{2}:\d{2}$/);
        }
      ),
      { numRuns: 1000 }
    );
  });

  test("minutes and seconds decode back to input value", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1500 }),
        (s) => {
          const result = Focus_Timer._formatTime(s);
          const parts = result.split(":");
          const minutes = parseInt(parts[0], 10);
          const seconds = parseInt(parts[1], 10);
          expect(minutes * 60 + seconds).toBe(s);
        }
      ),
      { numRuns: 1000 }
    );
  });

  test("seconds component is always in [0, 59]", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1500 }),
        (s) => {
          const result = Focus_Timer._formatTime(s);
          const sec = parseInt(result.split(":")[1], 10);
          expect(sec).toBeGreaterThanOrEqual(0);
          expect(sec).toBeLessThanOrEqual(59);
        }
      ),
      { numRuns: 1000 }
    );
  });

  // Specific spot-checks
  test("_formatTime(0) === '00:00'", () => {
    expect(Focus_Timer._formatTime(0)).toBe("00:00");
  });

  test("_formatTime(1500) === '25:00'", () => {
    expect(Focus_Timer._formatTime(1500)).toBe("25:00");
  });

  test("_formatTime(90) === '01:30'", () => {
    expect(Focus_Timer._formatTime(90)).toBe("01:30");
  });

  test("_formatTime(61) === '01:01'", () => {
    expect(Focus_Timer._formatTime(61)).toBe("01:01");
  });
});
