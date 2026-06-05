/**
 * Jest global setup — runs before each test file.
 * Provides browser globals that app.js expects but jsdom may not fully supply.
 */

// Ensure crypto.randomUUID is available (jsdom may not provide it)
if (typeof globalThis.crypto === "undefined" || typeof globalThis.crypto.randomUUID !== "function") {
  const { webcrypto } = require("crypto");
  globalThis.crypto = webcrypto;
}

// Ensure document.documentElement.dataset exists (jsdom normally provides it)
// No extra work required for jsdom — just a safety guard.
