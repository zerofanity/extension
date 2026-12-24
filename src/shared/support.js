const ZEROFANITY_SUPPORT = {
  intro: "ZerøFanity is fueled by supporters, your donations keep the project going!",
  links: [
    {
      id: "patreon",
      label: "Patreon",
      hint: "Monthly support",
      url: "https://example.com/zerofanity/patreon",
    },
    {
      id: "buymeacoffee",
      label: "Buy Me a Coffee",
      hint: "One-time tip",
      url: "https://example.com/zerofanity/buymeacoffee",
    },
    {
      id: "kofi",
      label: "Ko-fi",
      hint: "One-time tip",
      url: "https://example.com/zerofanity/kofi",
    },
    {
      id: "github",
      label: "GitHub Sponsors",
      hint: "Recurring support",
      url: "https://example.com/zerofanity/github-sponsors",
    },
  ],
  website: {
    label: "zerofanity.github.io",
    url: "https://zerofanity.github.io/",
  },
};

if (typeof globalThis !== "undefined") {
  globalThis.ZEROFANITY_SUPPORT = ZEROFANITY_SUPPORT;
}