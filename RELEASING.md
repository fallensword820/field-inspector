# Releasing Field Inspector

Jacob's rule (2026-12-04): nothing goes to the live app without his approval.

- Work happens on the `staging` branch (edit the files in `src/app/` there).
- Test version: `node build-beta.mjs` builds `docs/beta/`. Only that folder is copied to `main` and pushed. It is served at
  https://fallensword820.github.io/field-inspector/beta/ with its own database, settings and offline cache, and a red TEST banner.
- Live release (only after Jacob approves): merge `staging` into `main`, run `node build.mjs` (rebuilds `docs/`), push.
