<h1 align="center">
  <br>
  <a href="https://github.com/zerofanity/extension"><img src="assets/icon-app-light.svg" alt="ZerøFanity" width="128"></a>
  <br>
  <b>ZerøFanity</b>
  <br>
</h1>

<h4 align="center">
  <b>ZerøFanity</b> is an free and open-source profanity filter for Firefox and Chromium based browsers.
</h4>

<p align="center">
  <a href="https://addons.mozilla.org/"><img src="https://img.shields.io/badge/Firefox_Add--ons-Coming%20soon-FF7139?style=for-the-badge&logo=firefox&logoColor=white" alt="Firefox Add-ons"></a>
  &nbsp;
  <a href="https://github.com/zerofanity/extension/releases"><img src="https://img.shields.io/badge/Chromium-.zip%20on%20Releases-555?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Chromium ZIP"></a>
</p>

## Download

### Firefox

**Recommended:** install from **[Firefox Add-ons](https://addons.mozilla.org/)**

**Or** download `zerofanity-*-firefox.signed.xpi` from [GitHub Releases](https://github.com/zerofanity/extension/releases) (Mozilla-signed; works on release Firefox). Unsigned `zerofanity-*-firefox.xpi` is also attached for debugging and temporary loads.

### Chromium

Download `zerofanity-*-chromium.zip` from the  [GitHub Releases](https://github.com/zerofanity/extension/releases) for **Chrome, Brave, Opera, Edge**, and other Chromium browsers.

Chrome Web Store builds are not published yet, but are planned for the future.

## Features

- Filters page text in real time (dynamic DOM included)
- Encrypted built-in word list — mild / moderate / severe toggles
- **Remove** or **bleep** matched words; optional combined-word matching
- Per-site on/off, hostname blocklist, light/dark/system theme
- All processing stays in the browser

## Building

```bash
npm install
npm run build
```

## Releases

Pushing a tag `v{version}` that matches `version` in `src/manifest.json` runs [`.github/workflows/release.yml`](.github/workflows/release.yml). CI builds Chromium and Firefox packages, signs the Firefox add-on with Mozilla AMO using repository secrets, and publishes a GitHub Release.

Configure these **Actions secrets** (Settings → Secrets and variables → Actions):

| Secret | Value |
|--------|--------|
| `AMO_JWT_ISSUER` | AMO API JWT **issuer** ([developer hub](https://addons.mozilla.org/developers/) → Tools → API credentials) |
| `AMO_JWT_SECRET` | Matching JWT **secret** |

Signing uses AMO’s **unlisted** channel (self-hosted update-style distribution on GitHub, not the public AMO listing). The add-on id in `src/manifest.json` must match the credentials’ add-on on AMO (`zerofanity@zerofanity.github.io`).

## License

MIT — see [LICENSE](LICENSE). Third-party notices (including the Apache 2.0–licensed Google Material help icon) are in [NOTICE](NOTICE).