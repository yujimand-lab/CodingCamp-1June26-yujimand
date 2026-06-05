/**
 * links.test.js
 * Integration property-based tests for Quick_Links_Manager.
 *
 * Properties tested:
 *   13 — URL validation accepts only http/https
 *   14 — Valid link addition adds the link
 *   15 — Empty/whitespace labels reject link addition
 *   16 — Link deletion removes exactly the target link
 *   18 — Maximum link count enforced (max 20)
 *
 * Validates: Requirements 4.2, 4.3, 4.4, 4.8, 4.11
 */

"use strict";

const fc = require("fast-check");
const { Quick_Links_Manager, LocalStorage_Manager } = require("../../js/app.js");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resetLinksManager() {
  Quick_Links_Manager._links = [];
  Quick_Links_Manager._render = function () {};
  Quick_Links_Manager._showError = function () {};
}

// ---------------------------------------------------------------------------
// Property 13: URL validation accepts only http/https
// Validates: Requirements 4.2, 4.4
// ---------------------------------------------------------------------------

describe("Property 13 — _validateUrl accepts only http/https", () => {
  /**
   * **Validates: Requirements 4.2, 4.4**
   * _validateUrl returns true iff url starts with "http://" or "https://".
   */
  test("http:// URLs are accepted", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 100 }),
        (suffix) => {
          const url = "http://" + suffix;
          expect(Quick_Links_Manager._validateUrl(url)).toBe(true);
        }
      ),
      { numRuns: 200 }
    );
  });

  test("https:// URLs are accepted", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 100 }),
        (suffix) => {
          const url = "https://" + suffix;
          expect(Quick_Links_Manager._validateUrl(url)).toBe(true);
        }
      ),
      { numRuns: 200 }
    );
  });

  test("non http/https strings are rejected", () => {
    fc.assert(
      fc.property(
        // Strings that do NOT start with http:// or https://
        fc.string({ minLength: 0, maxLength: 100 }).filter(
          (s) => !s.startsWith("http://") && !s.startsWith("https://")
        ),
        (url) => {
          expect(Quick_Links_Manager._validateUrl(url)).toBe(false);
        }
      ),
      { numRuns: 500 }
    );
  });

  test("ftp://, mailto:, bare domains are rejected", () => {
    const badUrls = [
      "ftp://example.com",
      "mailto:user@example.com",
      "example.com",
      "//example.com",
      "",
      "  https://spaced.com",
    ];
    badUrls.forEach((url) => {
      expect(Quick_Links_Manager._validateUrl(url)).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// Property 14: Valid link addition adds the link
// Validates: Requirements 4.2
// ---------------------------------------------------------------------------

describe("Property 14 — valid addLink adds exactly one link", () => {
  /**
   * **Validates: Requirements 4.2**
   * Non-empty label + valid url → one new QuickLink with correct fields.
   */
  beforeEach(() => {
    LocalStorage_Manager.isAvailable = false;
    LocalStorage_Manager._store = {};
    resetLinksManager();
  });

  test("addLink on valid inputs returns ok and increments _links", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 100 }).filter((s) => s.trim().length > 0),
        fc.oneof(
          fc.string({ minLength: 0, maxLength: 100 }).map((s) => "https://" + s),
          fc.string({ minLength: 0, maxLength: 100 }).map((s) => "http://" + s),
        ),
        (label, url) => {
          resetLinksManager();
          LocalStorage_Manager._store = {};
          const before = Quick_Links_Manager._links.length;
          const result = Quick_Links_Manager.addLink(label, url);

          expect(result.ok).toBe(true);
          expect(Quick_Links_Manager._links.length).toBe(before + 1);

          const added = Quick_Links_Manager._links[Quick_Links_Manager._links.length - 1];
          expect(added.label).toBe(label.trim());
          expect(added.url).toBe(url.trim());
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 15: Empty/whitespace labels reject link addition
// Validates: Requirements 4.3
// ---------------------------------------------------------------------------

describe("Property 15 — empty/whitespace labels are rejected", () => {
  /**
   * **Validates: Requirements 4.3**
   * addLink with empty or all-whitespace label returns { ok: false }
   * and leaves _links unchanged.
   */
  beforeEach(() => {
    LocalStorage_Manager.isAvailable = false;
    LocalStorage_Manager._store = {};
    resetLinksManager();
  });

  test("empty label is rejected", () => {
    const before = Quick_Links_Manager._links.length;
    const result = Quick_Links_Manager.addLink("", "https://example.com");
    expect(result.ok).toBe(false);
    expect(Quick_Links_Manager._links.length).toBe(before);
  });

  test("whitespace-only labels are rejected", () => {
    fc.assert(
      fc.property(
        fc.stringOf(fc.constantFrom(" ", "\t", "\n"), { minLength: 1, maxLength: 20 }),
        (ws) => {
          resetLinksManager();
          const before = Quick_Links_Manager._links.length;
          const result = Quick_Links_Manager.addLink(ws, "https://example.com");
          expect(result.ok).toBe(false);
          expect(Quick_Links_Manager._links.length).toBe(before);
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 16: Link deletion removes exactly the target link
// Validates: Requirements 4.8
// ---------------------------------------------------------------------------

describe("Property 16 — deleteLink removes exactly the target", () => {
  /**
   * **Validates: Requirements 4.8**
   * deleteLink(id) removes only the link with that id; all others remain.
   */
  beforeEach(() => {
    LocalStorage_Manager.isAvailable = false;
    LocalStorage_Manager._store = {};
    resetLinksManager();
  });

  test("deleted link is no longer in _links", () => {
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
          { minLength: 1, maxLength: 10 }
        ),
        fc.nat(),
        (entries, indexSeed) => {
          resetLinksManager();
          LocalStorage_Manager._store = {};
          entries.forEach(({ label, url }) => Quick_Links_Manager.addLink(label, url));

          const links = Quick_Links_Manager._links.slice();
          const idx = indexSeed % links.length;
          const target = links[idx];

          Quick_Links_Manager.deleteLink(target.id);
          const remaining = Quick_Links_Manager._links;

          expect(remaining.find((l) => l.id === target.id)).toBeUndefined();
        }
      ),
      { numRuns: 200 }
    );
  });

  test("other links remain unchanged after deletion", () => {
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
          { minLength: 2, maxLength: 10 }
        ),
        fc.nat(),
        (entries, indexSeed) => {
          resetLinksManager();
          LocalStorage_Manager._store = {};
          entries.forEach(({ label, url }) => Quick_Links_Manager.addLink(label, url));

          const snapshot = Quick_Links_Manager._links.map((l) => ({ ...l }));
          const idx = indexSeed % snapshot.length;
          const target = snapshot[idx];

          Quick_Links_Manager.deleteLink(target.id);
          const remaining = Quick_Links_Manager._links;

          const others = snapshot.filter((l) => l.id !== target.id);
          expect(remaining.length).toBe(others.length);
          others.forEach((orig) => {
            const found = remaining.find((l) => l.id === orig.id);
            expect(found).toBeDefined();
            expect(found.label).toBe(orig.label);
            expect(found.url).toBe(orig.url);
          });
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 18: Maximum link count enforced (max 20)
// Validates: Requirements 4.11
// ---------------------------------------------------------------------------

describe("Property 18 — maximum link count of 20 is enforced", () => {
  /**
   * **Validates: Requirements 4.11**
   * When _links.length === 20, any addLink call returns { ok: false }
   * and _links stays at 20.
   */
  beforeEach(() => {
    LocalStorage_Manager.isAvailable = false;
    LocalStorage_Manager._store = {};
    resetLinksManager();
  });

  test("_links never exceeds 20 regardless of how many adds are attempted", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 21, max: 30 }),
        (count) => {
          resetLinksManager();
          LocalStorage_Manager._store = {};

          for (let i = 0; i < count; i++) {
            Quick_Links_Manager.addLink("Link " + i, "https://example.com/" + i);
          }

          expect(Quick_Links_Manager._links.length).toBeLessThanOrEqual(20);
        }
      ),
      { numRuns: 50 }
    );
  });

  test("add to a full list (20 links) returns { ok: false }", () => {
    // Fill to exactly 20
    resetLinksManager();
    LocalStorage_Manager._store = {};
    for (let i = 0; i < 20; i++) {
      Quick_Links_Manager.addLink("Link " + i, "https://example.com/" + i);
    }
    expect(Quick_Links_Manager._links.length).toBe(20);

    const result = Quick_Links_Manager.addLink("One more", "https://example.com/extra");
    expect(result.ok).toBe(false);
    expect(Quick_Links_Manager._links.length).toBe(20);
  });
});
