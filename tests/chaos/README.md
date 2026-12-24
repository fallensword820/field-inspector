# Bug check with big and weird fake data

Simulated phone, tablet, second inspector's phone and office PC on the **test version**, with a fake Google Drive. Never touches the live app or real Google.

```
node build-beta.mjs
node tests/chaos/sweep.mjs     [phone,tablet,pc]                  # every screen, section, report and weird record
node tests/chaos/monkey.mjs    phone,tablet,pc [minutes] [seed]   # random taps, double taps and odd typing (same seed = same taps)
node tests/chaos/devices.mjs   [rounds] [seed]                    # 4 devices: clashing edits, no signal, wrong clocks, closed mid-sync
node tests/chaos/oddities.mjs                                     # two windows, closing while typing, double taps on Save and Delete
```

Run one at a time (they share port 8790). About 1, 7, 10 and 1 minutes.

**The fake data** is made by `simGen()` (2 years: 2,550 jobs, about 1,780 clients, 2,345 inspections and 140,700 photos on the PC) and `simWeird()` (odd names, empty records, huge prices, leap day, 24 visits in one day, deleted people, missing photos) in `src/beta-seed.js`. The same data loads in the test version with More > Load big fake data, and all ids start with `sim-`.
It is made once per simulated device and kept in `FI_CHAOS_DIR` (default `<temp>/fi-chaos`); each test works on a copy. Delete that folder after changing the generator.

Known harmless finding in monkey.mjs: a `serviceWorker` message in the agreement preview, caused by the test browser. Monkey steps call `click()` directly, so a control hidden behind a box can be reached; check a finding by hand before fixing it.
