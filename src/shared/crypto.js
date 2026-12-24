/* global globalThis */

const ZEROFANITY_KEY_PARTS = ["bm9mYW5pdHktYmxhY2ts", "aXN0LXYxLWVtZXJhbGQh", "ISE="];

async function zerofanityImportKey() {
  const raw = ZEROFANITY_KEY_PARTS.join("");
  const keyBytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["decrypt"]);
}

async function zerofanityDecryptBlacklist(payload) {
  const key = await zerofanityImportKey();
  const iv = Uint8Array.from(atob(payload.iv), (c) => c.charCodeAt(0));
  const ciphertext = Uint8Array.from(atob(payload.ciphertext), (c) => c.charCodeAt(0));
  const plainBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  const text = new TextDecoder().decode(plainBuffer);
  return JSON.parse(text);
}

if (typeof globalThis !== "undefined") {
  globalThis.zerofanityImportKey = zerofanityImportKey;
  globalThis.zerofanityDecryptBlacklist = zerofanityDecryptBlacklist;
}