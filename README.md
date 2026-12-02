# Field Inspector

Offline home inspection app (installable web app) for an Android phone and a Windows PC.

- Live app: https://fallensword820.github.io/field-inspector/
- `src/app.html` is the whole app. Edit it, then run `node build.mjs` to rebuild `docs/` (what GitHub Pages serves).
- Inspections, photos and templates are stored only on each device (IndexedDB). Nothing is uploaded.
- Move inspections between devices with "Save file for PC" / "Open a file".
- `vendor/docx.js` is the [docx](https://github.com/dolanmiu/docx) library v9.5.1 (MIT) used for the Word report.
