const ZEROFANITY_ABOUT = {
  tagline: "Profanity Blocker/Filter",
  intro:
    "ZerøFanity (ZøF) is a simple, lightweight, free and open-source profanity blocker that removes swear words, slurs, and other offensive terms from text on websites, keeping your browsing experience as clean as possible.",
  website: {
    label: "Website",
    url: "https://zerofanity.github.io/",
  },
  github: {
    label: "GitHub",
    url: "https://github.com/zerofanity/extension",
  },
  help: {
    label: "Help",
    url: "https://github.com/zerofanity/extension/blob/master/docs/USERMANUAL.md",
  },
  support: {
    label: "Donate",
  },
};

if (typeof globalThis !== "undefined") {
  globalThis.ZEROFANITY_ABOUT = ZEROFANITY_ABOUT;
}