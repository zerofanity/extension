# ZerøFanity site

Static marketing site for [ZerøFanity](https://github.com/zerofanity/extension).

## Publish to Cursor Origin

Create the repository (once), then push this folder:

```bash
origin repo create nathantendo/zerofanity.github.io --visibility private
origin repo clone nathantendo/zerofanity.github.io
cd zerofanity.github.io
rsync -a --delete /path/to/extension/site-export/ .
git add -A
git commit -m "Update site"
git push -u origin main
```

Clone URL: `https://origin.cursor.com/nathantendo/zerofanity.github.io.git`

## Rebuild from the extension repo

```bash
node scripts/export-origin-site.mjs
```
