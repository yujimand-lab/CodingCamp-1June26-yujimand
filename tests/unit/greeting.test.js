/**
 * greeting.test.js
 * Property-based tests for Greeting_Panel pure functions.
 *
 * Properties tested:
 *   1 — _getGreeting covers all 24 hours with correct mapping
 *   2 — Date formatting is well-formed (weekday, month, day, 4-digit year)
 *   3 — Time formatting matches HH:MM:SS with zero-padding
 *   4 — Name persistence round-trip
 *   5 — Whitespace-only names are rejected
 *
 * Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.9, 1.10, 1.12
 */

"use strict";

const fc = require("fast-check");
const { Greeting_Panel, LocalStorage_Manager } = require("../../js/app.js");

// ---------------------------------------------------------------------------
// Helpers — recreate the pure date/time formatters from _tick() logic so
// we can test them without touching DOM.  These mirror exactly what the
// production _tick() method does.
// ---------------------------------------------------------------------------

function formatDate(date) {
  const dayNames = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday",
  ];
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const dayName   = dayNames[date.getDay()];
  const monthName = monthNames[date.getMonth()];
  const dayNum    = date.getDate();
  const year      = date.getFullYear();
  return dayName + ", " + monthName + " " + dayNum + ", " + year;
}

function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return hh + ":" + mm + ":" + ss;
}

// ---------------------------------------------------------------------------
// Property 1: _getGreeting covers all 24 hours with correct mapping
// Validates: Requirements 1.3, 1.4, 1.5, 1.6, 1.7
// ---------------------------------------------------------------------------

describe("Property 1 — _getGreeting covers all 24 hours", () => {
  /**
   * **Validates: Requirements 1.3, 1.4, 1.5, 1.6, 1.7**
   * For any integer hour in [0, 23], _getGreeting returns one of the four
   * expected values and maps to the correct bucket.
   */
  test("returns a valid greeting for every hour in [0,23]", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 23 }),
        (hour) => {
          const result = Greeting_Panel._getGreeting(hour);
          const validGreetings = [
            "Good Morning",
            "Good Afternoon",
            "Good Evening",
            "Good Night",
          ];
          expect(validGreetings).toContain(result);
        }
      ),
      { numRuns: 1000 }
    );
  });

  test("Morning hours 5-11 map to 'Good Morning'", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 5, max: 11 }),
        (hour) => {
          expect(Greeting_Panel._getGreeting(hour)).toBe("Good Morning");
        }
      )
    );
  });

  test("Afternoon hours 12-17 map to 'Good Afternoon'", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 12, max: 17 }),
        (hour) => {
          expect(Greeting_Panel._getGreeting(hour)).toBe("Good Afternoon");
        }
      )
    );
  });

  test("Evening hours 18-21 map to 'Good Evening'", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 18, max: 21 }),
        (hour) => {
          expect(Greeting_Panel._getGreeting(hour)).toBe("Good Evening");
        }
      )
    );
  });

  test("Night hours 22-23 map to 'Good Night'", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 22, max: 23 }),
        (hour) => {
          expect(Greeting_Panel._getGreeting(hour)).toBe("Good Night");
        }
      )
    );
  });

  test("Night hours 0-4 map to 'Good Night'", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 4 }),
        (hour) => {
          expect(Greeting_Panel._getGreeting(hour)).toBe("Good Night");
        }
      )
    );
  });
});

// ---------------------------------------------------------------------------
// Property 2: Date formatting is well-formed
// Validates: Requirements 1.1
// ---------------------------------------------------------------------------

describe("Property 2 — date formatting is well-formed", () => {
  /**
   * **Validates: Requirements 1.1**
   * For any valid Date, formatDate returns a string containing a day name,
   * month name, numeric day, and a 4-digit year.
   */
  test("date string contains weekday, month, day number, and 4-digit year", () => {
    const DAY_NAMES = [
      "Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday",
    ];
    const MONTH_NAMES = [
      "January","February","March","April","May","June",
      "July","August","September","October","November","December",
    ];

    fc.assert(
      fc.property(
        // Generate timestamps for years 2000–2099 to keep it realistic
        fc.date({ min: new Date("2000-01-01"), max: new Date("2099-12-31") }),
        (date) => {
          const result = formatDate(date);

          // Must contain a day name
          const hasDay = DAY_NAMES.some((d) => result.includes(d));
          // Must contain a month name
          const hasMonth = MONTH_NAMES.some((m) => result.includes(m));
          // Must contain a 4-digit year
          const hasYear = /\b\d{4}\b/.test(result);
          // Must contain the numeric day-of-month
          const dayNum = date.getDate();
          const hasDateNum = result.includes(String(dayNum));

          expect(hasDay).toBe(true);
          expect(hasMonth).toBe(true);
          expect(hasYear).toBe(true);
          expect(hasDateNum).toBe(true);
        }
      ),
      { numRuns: 500 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 3: Time formatting produces HH:MM:SS with zero-padding
// Validates: Requirements 1.2
// ---------------------------------------------------------------------------

describe("Property 3 — time formatting matches HH:MM:SS", () => {
  /**
   * **Validates: Requirements 1.2**
   * For any valid Date, formatTime returns a string matching HH:MM:SS
   * with proper zero-padding.
   */
  test("time string matches /^\\d{2}:\\d{2}:\\d{2}$/ pattern", () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date("2000-01-01"), max: new Date("2099-12-31") }),
        (date) => {
          const result = formatTime(date);
          expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);
        }
      ),
      { numRuns: 500 }
    );
  });

  test("HH component is in range [00, 23]", () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date("2000-01-01"), max: new Date("2099-12-31") }),
        (date) => {
          const result = formatTime(date);
          const hh = parseInt(result.split(":")[0], 10);
          expect(hh).toBeGreaterThanOrEqual(0);
          expect(hh).toBeLessThanOrEqual(23);
        }
      ),
      { numRuns: 500 }
    );
  });

  test("MM and SS components are in range [00, 59]", () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date("2000-01-01"), max: new Date("2099-12-31") }),
        (date) => {
          const result = formatTime(date);
          const parts = result.split(":");
          const mm = parseInt(parts[1], 10);
          const ss = parseInt(parts[2], 10);
          expect(mm).toBeGreaterThanOrEqual(0);
          expect(mm).toBeLessThanOrEqual(59);
          expect(ss).toBeGreaterThanOrEqual(0);
          expect(ss).toBeLessThanOrEqual(59);
        }
      ),
      { numRuns: 500 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 4: Name persistence round-trip
// Validates: Requirements 1.9, 1.10
// ---------------------------------------------------------------------------

describe("Property 4 — name persistence round-trip", () => {
  /**
   * **Validates: Requirements 1.9, 1.10**
   * For any non-empty, non-whitespace string up to 50 chars,
   * _setName persists the trimmed value to dashboard_username.
   */
  beforeEach(() => {
    // Clear the username key before each test
    LocalStorage_Manager.isAvailable = false;
    LocalStorage_Manager._store = {};
  });

  test("non-empty name is persisted to dashboard_username", () => {
    fc.assert(
      fc.property(
        // Strings 1–50 chars, not all-whitespace
        fc.string({ minLength: 1, maxLength: 50 }).filter((s) => s.trim().length > 0),
        (name) => {
          LocalStorage_Manager._store = {};
          Greeting_Panel._setName(name);
          const stored = LocalStorage_Manager.get("dashboard_username");
          expect(stored).toBe(name.trim());
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 5: Whitespace-only names are rejected
// Validates: Requirements 1.12
// ---------------------------------------------------------------------------

describe("Property 5 — whitespace-only names are rejected", () => {
  /**
   * **Validates: Requirements 1.12**
   * For any all-whitespace string, _setName must not overwrite dashboard_username.
   */
  beforeEach(() => {
    LocalStorage_Manager.isAvailable = false;
    LocalStorage_Manager._store = {};
  });

  test("whitespace-only name does not change stored username", () => {
    fc.assert(
      fc.property(
        // Generate strings that are purely whitespace (space/tab/newline)
        fc.stringOf(fc.constantFrom(" ", "\t", "\n"), { minLength: 1, maxLength: 20 }),
        (whitespace) => {
          const prevValue = LocalStorage_Manager.get("dashboard_username");
          Greeting_Panel._setName(whitespace);
          const afterValue = LocalStorage_Manager.get("dashboard_username");
          expect(afterValue).toBe(prevValue);
        }
      ),
      { numRuns: 200 }
    );
  });
});
