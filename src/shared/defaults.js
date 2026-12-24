/* global globalThis */
const ZEROFANITY_DEFAULTS = {
  enabled: true,
  theme: "system",
  filterMode: "remove",
  multiwordFilter: false,
  disabledSites: [],
  categories: {
    mild: true,
    moderate: true,
    severe: true,
  },
};

if (typeof globalThis !== "undefined") {
  globalThis.ZEROFANITY_DEFAULTS = ZEROFANITY_DEFAULTS;
}