# Field Inspector: handover guide

This guide is for anyone who needs to maintain or change Field Inspector: the owner, a hired web developer, or an AI coding tool (GitHub Copilot, Cursor, ChatGPT, Claude and so on). It contains no passwords, keys or private settings. Those live only in the owner's Google, Firebase and GitHub accounts and inside the app on each device.

---

## Part 1: In plain language (for the owner)

**The app does not depend on any AI service.** It runs from Firebase Hosting (Google) and keeps its data on each phone/PC and in the company Google Drive. If the AI tool you use for changes is unavailable, the app keeps working on every device. Only new changes pause.

**Where things are**

| What | Where |
|---|---|
| Live app | https://fieldinspector-daa5b.web.app |
| Test version (red TEST bar, its own fake data) | https://fieldinspector-daa5b.web.app/beta/ |
| All the app's code | this GitHub repository (`fallensword820/field-inspector`) |
| Your data (jobs, clients, inspections, photos, templates) | each device, plus the hidden app folder in the company Google Drive |
| Report PDFs (if turned on) | a normal folder in the company Google Drive |

**Day-to-day changes need no programming.** Templates, comments, report layout, prices, services, inspectors, automations and PINs are all changed inside the app (Templates, and More, which groups settings into Business, Company and people, Booking and prices, Reports and templates, Google and automations, This device, Data and safety, with a "Find a setting" search).

**If an update breaks something: roll it back yourself (no code)**

1. Open this repository on github.com and sign in.
2. Click **Actions**, then **Roll back live app** in the left list.
3. Click **Run workflow**. Leave the box empty to go back one version, or type a version number (for example `1.458`; the version shows at the top right of the app). Click the green **Run workflow** button.
4. Wait about 2 minutes for a green check. On each device, open the app and tap **Update now** (or close and reopen it).

Rolling back only changes the live app. Your data and the test version are not touched.

**Your options for getting changes made**

- **An AI coding tool** that can work on a GitHub repository. Point it at this file first ("Read HANDOVER.md, then …").
- **A freelance web developer** (Upwork, Fiverr, a local developer). Ask for someone who knows plain HTML/JavaScript, IndexedDB, Google Drive API and GitHub Actions. No special server, database or framework knowledge is needed.
- Either way, give them the rules below.

**The rules every helper must follow**

1. Every change goes to the **test version first** (`/beta/`). You try it on your phone and PC.
2. **Nothing goes live until you say "go live".**
3. Never connect the test version to the company Google account (it would mix fake data into real data).
4. Never put passwords, keys or PINs in the code. The repository is public.
5. Never link a payment system to the app (payments stay separate).

**Accounts you must keep access to** (write down where the passwords are kept, not the passwords themselves)

- GitHub account that owns this repository.
- Company Google account: owns the Drive data, the Firebase project `fieldinspector-daa5b`, the Google Cloud project "Field Inspector" (Google sign-in), and the Apps Scripts (email signing, website requests, automations).

---

## Part 2: For developers

### What it is

A single-page, offline-first Progressive Web App. Plain HTML/CSS/JavaScript, split by area into files in `src/app/` that the build glues back into one page; no framework, no bundler, no `package.json`. Node.js (22+) is only used for the build scripts and tests. Target browsers: Chrome on Android, Chrome/Edge on Windows (phone, Surface tablet, desktop).

### Repository layout

| Path | What it is |
|---|---|
| `src/app/` | **The whole app** (~9,200 lines: markup, CSS, JS), split by area into numbered files. Edit these. The build glues them together in file-name order (`appsrc.mjs`) into one page, exactly as before. |
| `appsrc.mjs` | `readApp()`: joins the files in `src/app/`. Used by both builds, `mock.mjs` and the tests. |
| `src/signing.gs`, `src/requests.gs`, `src/automations.gs`, `src/stay.gs` | Google Apps Script sources (email signing, website request form, automations, "Stay signed in to Google" token helper that holds the refresh token and Client secret). Embedded into the app at build time; the user copies them from the app into script.google.com. Placeholders `__SECRET__` / `__KEY__` are filled in by the app on the device, never in the repo. |
| `src/book.html` | Online booking page (built to `docs/book/`). |
| `src/sign.html` | Page clients open from the agreement email (built to `docs/sign/`). |
| `src/beta-seed.js` | Fake demo data, injected only into the test build. |
| `src/refs/` | Built-in reference files copied into the app. |
| `build.mjs` | Builds the **live** app into `docs/` (index.html, service worker, manifest, vendor files). |
| `build-beta.mjs` | Builds the **test** app into `docs/beta/` (own IndexedDB name, own localStorage prefix `fib_`, own cache, red banner, demo data). |
| `docs/` | Built output that is served. **Never edit by hand**; rebuild. `docs/beta/` is the test version. |
| `vendor/` | Third-party libraries, committed (docx.js for Word reports, pdf.js, tesseract OCR for the data-plate reader). |
| `tests/smoke.mjs` | Playwright smoke tests against `docs/beta/` at phone and PC sizes. |
| `scripts/firebase-deploy.mjs` | Uploads `docs/` to Firebase Hosting through its REST API. |
| `.github/workflows/` | `firebase-hosting.yml` (deploy), `tests.yml` (checks), `rollback.yml` (roll back). |
| `mock.mjs`, `mock/` | Builds a seeded local copy for screenshots. |
| `README.md`, `RELEASING.md`, `TODO.md` | Feature notes, release notes, parked ideas. Parts of README predate the move to Firebase and Google sync; this guide wins where they differ. |

### Finding your way in `src/app/`

The parts are pieces of **one** page, not standalone files: the main script opens at the end of `00-page.html`, and one wrapper `(()=>{ 'use strict'; ... })()` starts in `01-helpers.js` and closes in `14-boot.js`. Everything shares one scope, so a function in one file can be used from any other. Don't run `node --check` on a single part; build and run the tests instead.

| File | What's in it |
|---|---|
| `00-page.html` | Page title, all CSS, the `#app` element, opening `<script>` |
| `01-helpers.js` | Colors/theme, display size, comment labels, small helpers (`esc`, `uid`, `today`) |
| `01b-double-tap.js` | × buttons that need a double tap (`X2`, `data-x2`). A quick second tap that would land on something else, or on a delete button, is ignored (`TAP2`; off in automated tests) |
| `01c-press-color.js` | Buttons change color the moment they are touched (`PRESS`, class `.pressed`) |
| `02-built-in-templates.js` | Standard, septic, WDI and pre-drywall templates; template item helpers |
| `03-storage-and-sync.js` | IndexedDB (`DB`), data safety, Google Drive sync (`merge3`), device space, Client ID (`GCID_DEFAULT`) |
| `03c-thumbnails.js` | Small copies of photos for the photo grids (`THUMB`, `thumbURL`) |
| `03b-two-windows.js` | The app open in two windows on one device: they tell each other what they save (`WIN`) |
| `04-inspection-screens.js` | Photos, app state (`S`), calendar swipes, unsaved-changes guard, Home, New, Inspection and Section screens |
| `04b-side-by-side.js` | Drag bar between side-by-side panels (`SPLITS`) |
| `04c-comment-box.js` | Height of the comment list boxes: steady while scrolling, drag bar, Bigger / Normal size (`CBOX`) |
| `04d-pinch-size.js` | Pinch the screen to change the size of text and buttons (`PINCH`) |
| `04e-undo-steps.js` | Undo and redo buttons in the inspection and Proofread & edit (`HIST`) and in Edit template (`THIST`) |
| `04g-undo-everywhere.js` | Undo and redo on every other screen: open bookings, quotes, contacts, report design and the new-inspection form (`DHIST`), saved changes (`LHIST`), and which steps the buttons use (`UR`) |
| `04h-item-name-size.js` | Item names on the inspection screen as big as their bar allows without making it taller (`NAMEFIT`) |
| `04n-add-photos.js` | Adding photos from the gallery or camera, one by one, shrunk in background workers (`ADDP`, `phTile`) |
| `04f-keep-place.js` | Reopens the inspection where it was after a restart (`PLACE`), keeps camera photos until Done (`SHOTS`) and a half-typed comment (`DRAFT`), Back closes an open box |
| `04i-city-state-zip.js` | City, state and ZIP boxes and the city buttons on bookings, quotes and the inspection (`CSZ`). The record still keeps one text in `city` ("Columbus, IN 47201"), so nothing else had to change: read parts with `CSZ.parse`, never add separate state or ZIP fields. Indiana (`HOME_ST`) is filled in when no state was given. The city buttons are the quick options `FOPTS.city` (synced). Test: `tests/city-boxes.mjs` |
| `04j-zip-list.js` | Indiana ZIP codes by post office city (`ZIPLIST`), without PO box ZIPs. Made by `scripts/make-zip-list.cjs`, never edited by hand. Data from GeoNames (CC BY 4.0, keep the credit line) and the US Census |
| `04k-choice-size.js` | Size of the choice buttons in an item's rows (`CHZ`), in More > This device > Size of text and buttons. Per device (localStorage `fi_chipsz`), 125% unless changed. Test: `node tests/choice-size.mjs` |
| `04k-zip-buttons.js` | ZIP buttons under the ZIP box for the city typed or picked (`ZIPB`), offline. They stay in the ZIP column, city buttons under City and State only (Jacob). A city with more than 12 (Indianapolis) shows "Show all" and narrows as digits are typed. Test: `tests/zip-buttons.mjs` |
| `04l-address-suggest.js` | Addresses suggested while typing on bookings, quotes and the inspection (`AD`): Google Places API (New) with the Maps key, needs signal. States shown are `OFF.addrSt` (Indiana unless changed), off with `OFF.addrOff`; card in More > Booking and prices. `AD.CAP` lookups per device per month keep it in Google's free amount. Keep the words "Google Maps" in the list (Google's rules). Test: `tests/address-suggest.mjs` (Google's answers are simulated) |
| `04m-first-last-name.js` | First and last name boxes for clients and agents (`FLN`) on bookings, quotes, client cards, the inspection, the paste box and in-person signing. The record still keeps one text (`name`, `info.client`), so read parts with `FLN.people`, never add separate name fields. Companies go in the Last name box whole. A last name the split would guess wrong ("Garcia Lopez") is kept in `OFF.lnames` (synced). The name on an extra invoice (bill to) is one box. `src/sign.html`, `src/signing.gs` and the website form have their own two boxes and send one whole name. Test: `tests/first-last-name.mjs` |
| `05-report-design-and-template-editor.js` | Report design, overview page, templates list, Edit template, company info cards (`vRepSet`), sync checks |
| `05b-line-align.js` | Left / center / right buttons for the overview page's lines and title (`LAL`) |
| `05c-home-more-rainbow.js` | Rainbow colors on Home and in More / the settings pages (`HRB`) |
| `05d-row-comment-search.js` | Search box on top of a row's comments in Edit template (`TCQ`) |
| `05e-repeated-comments.js` | "Find repeated comments" in Edit template (`DUPC`) |
| `05f-template-report-settings.js` | Report settings inside each template (`TRS`): Summary start choices and overviews for inspection types; labels are in `01` (`labelsOf`, `lblOwn`) |
| `05g-general-comments-minimize.js` | Minimize the "General comments" bar in Edit template (`TCGEN`) |
| `05h-locked-template.js` | Locked master in Edit template (`TLOCK`): Lock/Unlock save and count as saved, and everything that would change the template is off while it is locked. A new view-only button in the editor goes in `TLOCK.OK` |
| `04p-markup-options.js` | Photo mark-up colors and thickness (`MKOPT`; owner, 2027-01-02). The color buttons are their own palette, `PAL.mark` (wheel, RGB, Edit colors, Reset; synced). Each mark keeps its own color and width, so changes never touch marks already made. The last color and thickness are remembered per device (`fi_mkcol`, `fi_mkwide`). `openMarkup` and `drawMark` are in `11`. Test: `tests/markup-options.mjs` |
| `04q-next-warning.js` | Next on an unfinished section (`NXW`; owner, 2027-01-02): the first tap stays and says what is missing, the second goes on. Done on the last section does the same; Prev, Sections and the side list never ask. Unfinished = `secTodo`, the same as yellow in the section list. Once per visit to a section. Test: `tests/next-warning.mjs` |
| `04r-search-to-top.js` | On touch, tapping a comment search (report editor and Edit template) moves it right under the header, and its list fits above the on-screen keyboard (`SUP`; Jacob 2027-01-02). `.sup` adds scroll room under the page until it can go without a jump. Test: `tests/search-to-top.mjs` (the keyboard is simulated) |
| `04r-report-check.js` | "Is anything missing?" (`RCHK`; owner, 2027-01-02): asked before Proofread & edit, Word and PDF. Missing: a box lists it by section, a tap on a line opens that item (`goItem`), "anyway" goes on. Nothing missing: says so and goes on by itself. Same rules as `secStats`; a cover photo counts only when the template prints one. Test: `tests/report-check.mjs` |
| `04s-camera-roll.js` | Photos taken in the app also go to the camera roll (`ROLL`; owner, 2027-01-02). See "Photos in the camera roll". Test: `tests/camera-roll.mjs` |
| `04t-photo-order.js` | Order of the photos (`PORD`; owner, 2027-01-02): each photo in a grid shows its number, a tap on it opens the photos small, a tap on a place moves it there. Header photos have no number and are passed over, also by Move earlier / later in Proofread & edit. The numbers are CSS counters (`.ord`). The report prints photos in list order, items' photos before Section photos. `merge3` keeps a new order made on one device when the other only added photos. Test: `tests/photo-order.mjs` |
| `05k-rgb-color.js` | RGB button on every row of color buttons (`PRGB`; owner, 2027-01-01): three boxes, 0 to 255, that start with the color in use. The color is used and saved by `palUse` (`05`), the same as one from the color wheel. A new color row made with `palRow` gets it by itself. Test: `tests/rgb-color.mjs` |
| `03f-packed-files.js` | Inspections packed small for Google Drive (`PACK`) |
| `06-more-office-roles-google.js` | More (`MG` groups), office data and prices, roles and PINs, force log out (`FLOG`), Google sign-in, office sync, Start fresh, Calendar, Maps |
| `06c-forgot-pin.js` | Forgot PIN? (`PRST`): the company Google account sets a new login PIN for an owner or manager, or a new delete PIN. On the PIN screen it first fetches the newest office settings, because the app does not sync there. Not connected to an account: the account must hold this company's office file. A device last used by anyone else only gets the newest PINs. The PIN list after a reset: `VAULT.lost` (another owner or manager opens Show PINs once). Resets are noted in `OFF.pinResets`. The test version pretends the Google step (`src/beta-seed.js`). Test: `tests/forgot-pin.mjs` |
| `07-schedule-jobs-invoices.js` | Schedule, job screen, clients/agents, office settings, invoices and receipts, move up/down |
| `07b-booking-day.js` | The calendar beside an open booking on big screens, 1 day or 3 days (`ds3`, per device; 3 days keeps its own panel width, `.bookw.d3` in `SPLITS`), and dragging the yellow block (there and in the Schedule's pick mode) |
| `07c-still-needed.js` | The "Still needed" list on bookings and in the Schedule's lists, and the utilities question on the Access card |
| `07d-sync-reminder.js` | Night-before reminder when a tablet hasn't synced and there are inspections the next day (`SREM`) |
| `07e-offline-setup.js` | "Get this device ready for no signal" reminder with Done, per device (`OFFR`) |
| `07f-check-updates.js` | "Check for updates" button beside the version and in More > This device (`UPD`); when a new version is ready, "Update now" shows in the top bar of every screen (short "Update" on phones, not on the signing screen). The service worker code at the end of `build.mjs` / `build-beta.mjs` triggers it and only draws its own floating box if the app script failed to start |
| `07g-access-buttons.js` | The Access and Utilities buttons on a booking and editing them (`AB`): `OFF.accBtns`, `OFF.utBtns`, removed ones stay with `off:1` so older bookings keep their name; a utilities button's `how` ('on'/'off') is copied to the job. Test: `tests/access-buttons.mjs` |
| `07g-contact-sort.js` | Clients & agents by last name (`NSORT`): works out the last name from the whole name |
| `07h-access-moved.js` | Access is confirmed for one day and time (`j.access.on`). When a booking moves, `accMoved` makes `accOK` false until it is confirmed again; nothing is stored for the "moved" state, so every way of moving is covered and moving back or Undo restores it. Saving a moved booking asks (`accAsk`); "Not confirmed yet" is `access.later`. Set access only through `accConfirm`. Test: `tests/access-moved.mjs` |
| `07i-update-booking.js` | Address, city, client name, phone or email changed on the inspection's Property & client page: after leaving it, asks once whether to update the booking (Google Calendar, radon pickup), the client's card and the booking's other reports (`BKUP`). A new client name can be a fixed typo (renames the saved client) or another person (the old card stays). An emptied field, and the travel fee, are never changed on the booking. Test: `tests/update-booking.mjs` |
| `07j-water-sewer-loan.js` | On a booking: water (public or private well) and sewer (public or septic) under Utilities, how they are buying (`j.loan`), and the questions that follow (`WSL`): VA without a termite inspection asks about a WDI, VA/USDA/FHA with a private well asks about well water testing. Yes adds the service, No is kept in `j.askNo`. Its settings page is More > Loan and utilities (`WSL.setHTML`): each question on or off (`OFF.asks`), the buttons (lists in `AB`, `OFF.loanBtns`/`waterBtns`/`sewerBtns`/`utBtns`), what each loan type asks (`wdi`, `free`, `well`) and which service Yes adds (`OFF.askSvc`). Tests: `tests/water-sewer-loan.mjs`, `tests/loan-settings.mjs` |
| `07k-paste-zillow.js` | Look up on Zillow and Paste from Zillow on bookings and quotes (`ZP`): year built and square feet picked out of text the user copied, on the device. The app never reads Zillow itself. On a computer Zillow opens in its own window beside the app. On Android the link goes through `src/zillow.html`, which moves on without a tap so the browser keeps it instead of the Zillow app (copying is blocked there). Test: `tests/paste-zillow.mjs` |
| `06d-feature-switches.js` | More > Features on or off (`FEAT`): one On/Off switch per extra feature, `OFF.feat {key:false}`; missing = on, except the ones in `FEAT.OPT`. Off hides a feature and keeps its data. A new feature needs a line in `FEAT.DEF`, its card key in `MG` and `FEAT.on('key')` where it draws |
| `06f-old-prices.js` | Home-age add-on on old jobs (`OLDP`). It was counted to today's year, so an old price could go up on January 1. `OFF.ageBy==='insp'` counts to the inspection's year; it is only set when someone opens the list of jobs whose price changes and taps "Fix these prices". Always pass the job to `ageAt`/`ageFee`. Test: `tests/old-prices.mjs` |
| `07l-needs-attention.js` | "Needs attention" at the top of Home (`ATTN`): one line per kind, worked out from the records, nothing stored. `OFF.attn {off,days,fold}` |
| `07m-contact-follow-up.js` | Call-back date, dated notes and agents gone quiet (`CTF`; on the contact: `callOn`, `callWhy`, `hist`, `quietOff`), and the client card's balance, quotes and emails |
| `07n-lead-source.js` | How they found you (`LSRC`): `src` on jobs and quotes = a button id of list `src` in `AB` (07g) |
| `07o-on-my-way.js` | "On my way" text (`OMW`): opens the phone's text app, the app sends nothing and keeps no record |
| `07p-license-reminders.js` | Licenses and insurance that run out (`LICR`, `OFF.lic`, `OFF.licDays`) |
| `07q-online-booking.js` | Online booking (`WEB`), see below |
| `07r-inspection-on-calendar.js` | An inspection started without a booking makes one (`CALI`), or joins the one already there that day. Job id `job-i-<inspection id>`. `j.walk` = nobody has saved the booking by hand yet: until then it follows the inspection's address, client, day and start time (through `BKUP`), and is voided when the inspection is deleted. Emails stay off for it (`noAuto`). "Not on the calendar" on the inspection screen adds older ones. Test: `tests/inspection-on-calendar.mjs` |
| `08d-statement-match.js` | Match my bank statement (`BM`, feature switch `bmatch`, off until turned on), screens `bmatch` and `stmt` opened from Bookkeeping. Accounts and statements are records in the `bank` store (synced one by one like jobs; never put them in `OFF`, which the newest save replaces whole). Every line of a file is kept with its answer: `ans.ref` = records it stands for, or `ans.why` = a reason. Nothing about a match being right is stored: `BM.state` works it out each time. A match never adds income; the only record it can make is a fee expense, when the user picks that. An opening balance is never worked out backwards from the closing one. Tests: `tests/statement-match.mjs`, `tests/statement-sync.mjs` |
| `08e-month-lock.js` | Lock a month (`LK`, feature switch `mlock`, off until turned on), screen `mlock` opened from Bookkeeping. Each lock and each change that waits is its own record in `bank`; a lock works whatever the switch says. `LK.cut(store, record, month)` is everything in a record that counts in that month: **when a record gets a new field that changes money, add it there and raise `LK.V`**. `DB.put`, `DB.del` and `delO` ask it before every save: a person gets a message, a save the app does by itself (`bg`, or the 5th argument `hold`) and a change from another device keep everything but the money parts, and the change waits for an owner or manager. In sync the `bank` store always goes first, then the locks check what came in (`LK.pull`, `sweep`, `keep`, `revive`). Several saves that belong together ask `LK.may` first, so none is half done. In a locked month travel, age and size fees stay as they were (`LK.px`). Tests: `tests/month-lock.mjs`, `tests/month-lock-sync.mjs` |
| `08f-balance-sheet.js` | Balance sheet (`BS`, feature switch `bsheet`, off until turned on, needs `bmatch` and the S corp form), screens `bsheet`, `bsopen`, `bsrec`. New kinds in the `bank` store: `open` (opening balances), `loan`, `ev` (money records). **The tax report never reads them**: loan interest and the cash part of equipment are normal expenses. Bank and card balances come from statements only; equity = opening + book profit + owner money in - distributions, **never the other side minus something**. Every reason the sides can differ is a cause with its amount (`calc`), and the causes add up to the difference; `gap` (book to tax profit) must stay 0. A new kind of money needs: its effect in `calc`, its cash in `cash`, its tax step in `books`, its place in `LK.cut`. Checked against Form 1120-S and its instructions for tax year 2026 (irs.gov, instructions still a draft on 2027-01-01). Tests (hand sums in the comments): `tests/balance-sheet.mjs`, `tests/balance-sheet-sync.mjs` |
| `08c-goals.js` | Yearly goal and last year at the top of Analytics (`GOAL`, `OFF.goals`). Uses `incomeRows` and `schedC`, so it always equals "Income (paid)" |
| `08g-already-added.js` | "Looks already added" in the expense box (`XDUP`): a new expense with the same amount within 3 days (10 at the same store) as one already there. "Same one" moves the new photo onto the existing record and adds nothing; the import's own check is `stGuess`. Test: `tests/already-added.mjs` |
| `08h-refund-release.js` | The refund box, refunds above what was paid, and a signed release before a refund (`RLS`, `j.rels`) |
| `11g-receipt-reader.js` | Store, date and total from a receipt photo (`RCPR`, `receiptParse`) with the data plate reader, on the device. Fills only empty boxes; an unclear total stays blank. Test for all of these: `tests/extra-features.mjs` |
| `11h-copy-row.js` | "Copy row to…" on a row in Edit template (`RCP`): a separate copy of the row (new ids, no `rk`/`sc`/hidden letter) in other items, or in a new item of a section. In an item shared with other sections the copy is marked `own`, so sharing does not send it on. Test: `tests/copy-row.mjs` |
| `08-bookkeeping.js` | Analytics, expenses, tax report, bookkeeping, W-2, statement import |
| `09-quotes-contacts-office-taps.js` | Quotes, contact import, saving jobs, and the office tap handler (`case '...'`) |
| `10-apps-script-features.js` | Email signing, website requests, automations |
| `10b-signature-proof.js` | What is saved as proof with a signed agreement (`SIGP`), its card on the signed agreement, and the "Proof of signing" settings |
| `11-comment-tools-camera-proofread.js` | Comment library tools, find, copy sections, cable hand-off, data plate reader (its button sits at the top of the item, right under the name; drawn in `vSection`, `04`), camera, Proofread & edit, photo markup |
| `11d-item-rows.js` | ⋮ on each row of an item in an inspection: duplicate, rename or delete that row, in this inspection only. `it.xrows` = deleted row ids, so combining two devices' copies (`merge3`) doesn't bring a row back; `row.of` = the template row a duplicate came from. Test: `tests/item-rows.mjs` |
| `11e-comment-not-needed.js` | X left of each Comments button: that row's comments are not needed on this inspection (`it.cna` = row ids). The button fades but works; the X takes a double tap (`data-x2say`), on and off; picking a comment takes the X off. No ?, counts as done (`isDone`, `itMiss`), never prints. Ask `naOn(it,row)`, not `it.cna`. "Start comments faded" on a row in Edit template (`row.sna`, first row `it.msna`, comments under no row `it.csna`) fades it without a tap: worked out live in `naAuto`, off while a picked option has its own comments, `it.cnb` = rows brought back by hand. Count items with `itDone`, not `isDone`. Tests: `tests/comment-na.mjs`, `tests/start-faded.mjs` |
| `04u-field-not-needed.js` | X on each Property & client setting (`INFX`; owner, 2027-01-02): a double tap leaves it out of this inspection's report (`insp.infoOff`), what was filled in is kept. `prnInsp` blanks it for the report. Empty settings that are not X'd are listed by `RCHK` and counted on the inspection screen. Test: `tests/field-not-needed.mjs` |
| `04v-template-fields.js` | Property & client settings per template (`TFL`; owner, 2027-01-02): order, start X'd, delete, add his own, in a card in Edit template (`t.flds`). Anything that lists these settings must use `TFL.list(insp)` or `info._f`, not `FIELDS`. Test: `tests/template-fields.mjs` |
| `11f-left-out-items.js` | x on an item's bar in an inspection (double tap): the item fades to one line and is left out of the report, nothing is deleted (`it.off`, key removed when it comes back). Report code and anything that counts items must go through `prnInsp` / `prnSec` or skip `it.off`. Test: `tests/left-out-items.mjs` |
| `11i-item-from-section.js` | "+ Add an item from another section" at the bottom of an open section and in its ⋮ menu (`IFS`): items of the template's other sections, fresh, in this inspection only. `it.from` = the template section it came from: anything that looks up or saves to the template's copy of an item must use `srcSec(it)` / `tplItem`, not `baseName(secOfItem(it))`. Test: `tests/item-from-section.mjs` |
| `11j-start-faded.js` | "Start this item faded" (`item.soff`, behind + Setting) and "Start row faded" (`row.sro`, first row `item.msro`, on every row, also without choices) in Edit template. An item gets `off:1` once, in `newSection`, so started inspections never lose an item. A row is worked out live by `roOn(it,row)`: no ?, no ★ default, until something in it is picked or its X is double tapped. Every place of a shared item or row has its own setting: `FADE.places` lists them, sharing (11b) never sends these keys on. Test: `tests/rows-start-faded.mjs` |
| `11c-plate-words.js` | Data plate words in template comments (`{serial}`, `{model}`, `{brand}`, `{size}`, `{type}`, `{year}`, `{made}`, `{age}`): filled by the data plate reader, or asked for when tapped. A picked comment with `{year}`, `{made}` or `{age}` replaces the reader's age button. Tests: `tests/plate-words.mjs`, `tests/plate-age.mjs`. Year from the serial number: `PLATE_CODES` / `plateDecode` in file 11; `plateKindOf` tells water heater, heating or cooling from the item or section name and only picks between a brand's own codes. A date printed on the plate (`platePrinted`) or picked by hand always wins over the serial; an unsure serial (`unsure:true`) fills in nothing and offers its dates as buttons. "Add the photo to this item" starts unticked every time (owner, 2027-01-02). Test: `tests/plate-year.mjs` |
| `11k-and-default.js` | "And" button on a picked ★ default (`ANDD`, owner 2027-01-02). Adding another comment removes the row's default (`dropAuto`) unless And is on (`p.and`): then it stays, in its place. Off at first, per inspection. A default ticked by hand already stays and shows as on. The owner turned down a mark on the other comments. Test: `tests/and-default.mjs` |
| `12-reports-and-forms.js` | Word report, backup files v2, PDF report, extra documents, NPMA-33, pre-inspection agreement |
| `12b-radon.js` | Radon test screen, radon monitors, Indiana annual report |
| `12c-equipment.js` | Mold equipment (calibration, expiration), supplies left and used per job, take-the-equipment reminder |
| `12f-photo-room.js` | Section photos card: is there room on the section's page, and where photos without room go (`ROOM`) |
| `12h-header-photo-match.js` | Sizes of section header photos: one size in every section (`HPM`) |
| `12i-photos-own-page.js` | "Photos on their own page" button in the Section photos card (`OWNP`) |
| `12d-border-and-photo-pages.js` | Border around the report pages (`PBDR`), photos sized to the page and photo pages (`PHL`) |
| `12e-full-width-header.js` | Full-width text and picture in the report header and footer (`HFW`) |
| `13-backups-setup-main-taps.js` | Backups, setup to-do list, report PDFs in Drive, templates file, the main tap handler (`case '...'`), example report. Test inspection (`openTestInsp`): opens blank like a new inspection, `i.test`, id `tst-`, never saved or synced. Test: `tests/test-inspection.mjs` |
| `13d-view-reports.js` | View reports: copies of every Word and PDF report made on this device, with the PDFs in Google Drive (`RFILES`) |
| `13b-backup-files.js` | What the last backup held (`BKS`: with photos / data only, photos not in Google Drive), "Check a backup file" (`BKCHK`) |
| `13c-backup-password.js` | Optional password on backup files (`BKPW`) |
| `14-boot.js` | Start-up (`PIN_HASH`, first render, timers) |
| `99-end.html` | Closing `</script>` |

To add a new area, make a new file whose number puts it in the right place (for example `08b-payroll.js`). Inside each file, banner comments like `/* ---------- Google Drive sync ---------- */` still mark the sections. List them with:

```
grep -n '/\* ----------' src/app/*
```

Main areas: standard template, Storage (`DB`, IndexedDB stores `templates, inspections, photos, settings, clients, realtors, jobs, quotes, expenses, receipts, bank, bin, thumbs`), Google Drive sync (`merge3` three-way merge), Views (render functions `v…`), Office (schedule, clients, Calendar, Maps), Roles and PIN login, Bookkeeping, Quotes, Email signing, Website requests, Automations, Word report, PDF report, Backups, Boot (bottom of file). App state lives in `S`; screens are drawn by `render()`; clicks are handled by delegated `data-…` attributes.

### Settings screen (More)

More lists 10 groups (`MG` in `src/app/06-more-office-roles-google.js`, shown in that order); each group opens its own page (`vMgrp`), or shows beside the list on wide screens. The cards are cut from `menuRaw()`, `vOffSet(true)` and `vRepSet(true)` at `<!--§key-->` markers. To add a setting: write its card in one of those with a marker, and add `'m.key'` / `'o.key'` / `'r.key'` to a group's `x` list. "Find a setting" searches every card's text automatically. Screens that jump to a card use `data-a="o-offset" data-st="<card id>"`; `MGID` maps the card id to its group. A group with `tabs` (Equipment: Radon, Mold) shows one tab's cards at a time (`S.eqTab`). Every card folds to its heading (`06e-minimize-settings.js`, `MGF`; also on the Agreements page), remembered per device (`mgmin`). For that a new card must start with a `<b>` heading, or a `.row` that starts with one. `stJump` opens a minimized card for that visit. Test: `node tests/minimize-settings.mjs`.

**Agreements** (More > Reports, Templates, & Agreements > Agreements, `vAgrSet` in `src/app/12-reports-and-forms.js`): the standard one is `REP.agreement` (name `REP.agName`), extra ones are `REP.agreements [{id,name,text,svcs}]`. Each service can have several: `agIdsForSvc` returns every extra agreement listing the service in `svcs`, plus the standard one when no extra does or the service is in `REP.agStd`. A job gets the agreements of all its services and the client signs them as one document (`agText`). Test: `tests/agreements.mjs`. "Preview what the client sees" (`vAgPrev` in `src/app/10-apps-script-features.js`) runs the real email, signing page and PDF code (`src/signing.gs`, `src/sign.html`) in a sandboxed frame with nothing sent; test: `tests/agreement-preview.mjs`.

### Branches and release flow

- `staging`: where all work happens (edit `src/`).
- `main`: what is served. GitHub Pages serves `docs/` from `main`, and every push to `main` that touches `docs/` is copied to Firebase Hosting automatically.

**Ship to the test version**

1. On `staging` (or a branch from it): first `git fetch --unshallow origin` if the clone is shallow, and `git merge origin/main` (see pitfalls).
2. Edit the files in `src/app/`. Run `node build-beta.mjs` then `node tests/smoke.mjs`.
3. Commit and push `staging` (this runs the test workflow).
4. Copy **only** `docs/beta/` onto `main`: copy the built folder to a temp folder, check out `main`, replace `docs/beta/` with it, commit, push. Firebase deploy runs by itself.
5. Show the owner (phone and PC screenshots) and wait.

**Go live (only after the owner says "go live")**

1. Merge `staging` into `main`.
2. Run `node build.mjs` on `main` (rebuilds `docs/`, leaves `docs/beta/` alone). Commit and push. Firebase deploy runs by itself.
3. Devices get the new version the next time the app is opened or comes back on screen ("Update now" button).

The version number is `1.` + the commit count of the branch you build on (`git rev-list --count HEAD`). The test build adds " test".

### Deploying (Firebase Hosting)

- Site: `fieldinspector-daa5b` (`https://fieldinspector-daa5b.web.app`). The test version is just the `/beta/` path of the same site.
- `.github/workflows/firebase-hosting.yml` signs in to Google **without any stored key** (Workload Identity Federation: Google trusts only this repository's workflow, as a deploy-only service account), then runs `scripts/firebase-deploy.mjs`.
- The company's Google organization blocks service-account JSON keys, and `firebase-tools` cannot use these keyless credentials, which is why deploy uses the REST API script.
- To redeploy by hand: Actions > Copy app to Firebase > Run workflow.
- GitHub Pages (`fallensword820.github.io/field-inspector/`) still serves the same files, but Google sign-in does not work there; the app shows a button to move to the web.app address.

### Shortcut legend in Edit template

The "? Shortcuts" button in Edit template shows `TPLKEYS` (`05-report-design-and-template-editor.js`): what can be typed in a comment (`{room}`, `[a|b]`, a colon at the end, code numbers), the comment buttons and the PC keys. When you add or change one of those, change `TPLKEYS` too. The "{ } Insert" button beside each comment (`TCINS`, `tcInsGo` in `04-inspection-screens.js`) puts them in by tapping. Test: `node tests/tpl-shortcuts.mjs`.

### Faded part names in Edit template

`ptag('Item')` (`05-report-design-and-template-editor.js`) draws the small faded name inside a box of Edit template: Section, Item, Row, Row options, Comment, Labels. These are the words the owner uses when he asks for a change, so keep them the same everywhere. Screen only, never saved or printed. Test: `node tests/part-names.mjs`.

### Names in comments: {room}, {item}, {row}

`fillRoom(text, section, item, mg)` (`02-built-in-templates.js`) fills in the section's, item's and row's name when a comment is picked; the pick keeps the template's words in `p.src`. Pass the item and the comment's `mg`, or `{item}` / `{row}` stay unfilled. `{row}` is the item's name when the comment is under no named row. Anything that renames a section, item or row in an inspection must go through `reName` (`renameSec`, `rowRename`), so picked comments follow. Two items of the same section (Front Porch, Back Porch) can be linked with the Share button (`11b-shared-comments.js`): they share rows and comments but each keeps its own name. Test: `node tests/item-names.mjs`.

### Drag bar between side-by-side panels

`04b-side-by-side.js` puts a bar between the two panels of the open section, Edit template, More, Report design and Receipt design. `SPLITS` lists those boxes with the narrowest width of each side; `render()` calls `SPLIT.add()`. A double tap goes back to the normal width; on the screens in `SHUT` (the open section) it minimizes the section list instead, and another one brings it back (`fi_split_sec_shut`). Each screen's width is kept per device (localStorage `fi_split_…`, percent). A new side-by-side screen needs a line in `SPLITS` and a column rule with `var(--sbw)` in `00-page.html`. Test: `node tests/side-by-side.mjs`.

`04d-pinch-size.js` lets two fingers step through the sizes in More > This device > Size of text and buttons (`UIZ`). On or off per device (localStorage `fi_pinchsize`, on unless `0`). While it is on, `html.pinchsz` stops the browser's own pinch zoom, except where something in `PINCH.look` is showing (photos, markup, report pages). Add new picture or report screens to that list. Test: `node tests/pinch-size.mjs`.

### Keeping the place in an inspection

A swipe down no longer refreshes the page (`overscroll-behavior-y:none` in `00-page.html`). After any other restart `PLACE` opens the inspection again at the same section and item if it was on screen in the last 4 hours (localStorage `fi_place`, per device and per person); leaving the inspection clears it. Steps in the browser's history are marked with the page that made them (`HSTEP`, `hMine` in `04-inspection-screens.js`): after Android brings the app back, older steps can belong to the page from before, and going back to one reloads the app into the same section over and over (owner, 2027-01-02). Never call `history.pushState` without `HSTEP`. Test: `node tests/reopen-back.mjs`. Photos taken in the app's camera are stored as they are taken (settings `_shot-<id>`, local only) and put on the item at the next start if Done was never tapped. Test: `node tests/keep-place.mjs`.

### "This is me" on every device

`WHOME` in `06b-this-is-me.js`: while people are listed but this device is nobody (`mePerson()` is empty), a screen covers the app and asks who uses it. When anyone has a PIN it is the PIN screen (`pinForm`), and the person's own PIN sets "This is me" (`pinLoginAs`). It is checked after each `render()` and when office settings arrive from Google. A new device without a list of people yet is not blocked. It waits while a box, the camera or the agreement is open, and while names are typed in More. An overlay with `data-lock` cannot be closed with Esc or Back. On the test version: More > Try the new device screen. In tests set `fib_myinsp`, or the screen covers the app. Test: `node tests/this-is-me.mjs`.

### Comment list boxes

The box around an item's comment list scrolls inside itself. Its height uses `--svh` (steady), not `--vh` (follows the browser's address bar, so the box changed size while the page scrolled). `CBOX` in `04c-comment-box.js` draws the bar under a list that does not fit: drag it or tap Bigger / Normal size. One height for all comment boxes per device (localStorage `fi_cmtbox`). Test: `node tests/comment-box.mjs`.

### Saved houses (areas picked before an inspection starts)

`askSecs` in `11-comment-tools-camera-proofread.js` draws "What does this house have?". `HOUSES` keeps named houses (Ranch, Two-story, Duplex...) on the template, so they sync and copy with it: `t.houses [{id,name,areas,foundation,units}]`, the starred one that new inspections start with is `t.houseDef`. `t.house` is a copy of the starred one: the first version of this feature had a single common house there, and it is still read when `t.houses` is missing. Saving needs the Templates permission. With nothing saved, the last counts used on this device come back (localStorage `fi_secpick:…`). A foundation or a duplex from the booking wins. Area colors come from `edCol` (Section colors). Test: `node tests/common-house.mjs`.

### Work appointments

A drive that is not an inspection (supply store, agent meeting) is a record in the `jobs` store with `kind:'work'`: `what`, `place`, `address`, `rtMiles` (**round trip** miles; a job's `miles` are one way). `isJob()` leaves it out, so it never gets an invoice, agreement or income. `workDialog` in `10-apps-script-features.js` edits it; `expRows` in `08-bookkeeping.js` puts its miles in the mileage log from its day on. Each person has their own mileage log (`mileByPerson`); a job's drive goes to every inspector on it, except anyone marked as riding along (`noDrive`, see `jDrivers`). Work appointments can have several people the same way (`insps`). Repeats are separate records sharing `series`, so each date keeps its own miles. "Paste a text or email" is `workParse` (it reuses the booking reader `PB`). Test: `node tests/work.mjs`.

### Picking a job's time on the Schedule

Not enough time between two visits: `tightGaps` in `06-more-office-roles-google.js` finds them, and the Schedule shows them under the search box for the days on screen (`TIGHT`, `tightBanner` in `07-schedule-jobs-invoices.js`), two at a time. Double bookings (`dayOver`, two visits of one inspector that overlap) come first in red and are never folded away. A dismissed one is kept per device (localStorage `fi_tightx`) by day, times, inspectors and drive time, so any change shows it again. The job screen always shows it. Test: `node tests/tight-warnings.mjs`.

In Month view every row is full: the last row goes on into the next month's first days, and a sixth row is drawn only when the month needs it (`vSched`). Test: `node tests/month-days.mjs`.

Tapping anywhere in a job's Date box (`dateBox`; its calendar button covers the whole box) opens the Schedule in pick mode (`S.calPick`, functions `calPick…` in `07-schedule-jobs-invoices.js`). The open job stays in `S.job`, so unsaved typing is kept, and nothing is saved until its Save button. Test: `node tests/calpick.mjs`. On screens 1000 px and wider the job screen also shows the booking's day on the left (`daySide`, drawn by the same `calGrid` as the Schedule); `jobMove` changes the date and time without redrawing the form. Test: `node tests/booking-day.mjs`.

Miles from the office (box, Get miles button and note) are on the booking screen only while a Google Maps key is saved (`mapsOn()` in `07-schedule-jobs-invoices.js`, Jacob 2026-12-29). Miles already on a job stay on it and still count for the travel fee and mileage log. Quotes still have the box. Test: `node tests/miles-hidden.mjs`.

Travel fee by distance has an On/Off switch on its card in More > Booking and prices (`OFF.travelOff`, Jacob 2026-12-30). It never changes the price of something already booked or quoted: bookings and quotes started while it is off carry `noTravel`, and `setMiles()` marks an older one whose miles first come in while it is off. Set miles on an open booking through `setMiles()`. A fee typed by hand always counts. Off also hides the travel fee box on bookings and quotes, and the quote's miles box when there is no Maps key, unless that one already has a fee (`showTrav()`). Test: `node tests/travel-switch.mjs`. Discounts, Travel fee by hand and Total by hand on bookings and quotes are minimized behind a + (`handFold`, `HANDF`, Jacob 2026-12-30); an amount typed by hand shows on the closed line.

Home age add-on has the same kind of On/Off switch (`OFF.ageOff`, Jacob 2026-12-31): bookings and quotes started while it is off carry `noAge`, anything already booked or quoted keeps its price. Read the fee with `ageAdd(j)` and set the year on an open booking or quote with `setYear()`. Test: `node tests/age-switch.mjs`.

Quote emails (first send, resend and follow-up) go to the client only, never the agent (`qMailURL` in `09-quotes-contacts-office-taps.js`). The agent boxes stay so the agent carries over to the booking. Test: `node tests/quote-email.mjs`.

"Quotes to follow up" on the home screen (`quoteHome` in `09-quotes-contacts-office-taps.js`) minimizes with a tap on its heading; minimized, it shows a red !!! on yellow. Kept per device (localStorage `fi_qduemin`). Test: `node tests/quotes-minimize.mjs`.

"Still needed" on a booking (`NEEDS` in `07c-still-needed.js`): one line per thing that can be missing, with the card and field it opens. To check something new, add a line there. Shown on upcoming bookings only (not holds, cancelled or past). More > Booking and prices picks what is checked (`OFF.need`), and one booking can skip things (`j.needSkip`). Utilities are `j.utils`. Test: `node tests/still-needed.mjs`.

The fee on an unsigned agreement is the client's current invoice total (`agJobFee` in `12-reports-and-forms.js`), for signing in the app and by email. A fee typed on the agreement itself wins (`agreement.feeHand`). A signed agreement keeps its text. Test: `node tests/agreement-price.mjs`.

### Refunds: signed release and refunds above what was paid

A refund entry in `pay.more` keeps `amt` = the part that gives back what was paid (lowers income, with its sales tax) and `extra` = the part above it. `expRows` lists `extra` as an expense (category `refx`, 1120-S line 20 or Schedule C line 27a) on the same day, so income never goes below zero. Use `refAll(x)` for the whole amount given back (receipts, statement match, month lock).

With "They sign a release first", the refund waits in `j.rels` and is not in the books until it is recorded as paid; that entry then carries `rel`. The release is any agreement from More > Agreements (`aid`), which can be switched until it is signed: on the device (view `rel`), by email or with a photo of a paper copy (kept in `receipts`). There is no built-in release wording. Emailed releases send a `title` to `signing.gs`, which needs script version 3; the app refuses to send one with an older copy. Waiting releases are also checked on cancelled bookings. Test: `node tests/refund-release.mjs`.

### Proof of signing

By email (`src/signing.gs`): the agreement's record keeps `log` (sent, opened, code, signed), device, IP address (asked from api.ipify.org by the client's browser when they start to sign; signing goes on without it), time zone and `seal`, the fingerprint. It reaches the app as `j.agreeDoc.proof`. "Opened" is noted only once the page is on a screen, and even then an email scanner could cause it. In person (`SIGP`): the tick, who was there, device, location (`OFF.agLoc`, on unless `false`), kept in `insp.agreement.proof`.

- The fingerprint is a SHA-256 of record ID, name, time, wording and signature. `seal_()` in the script and `SIGP.seal` in the app must stay the same, or every signed agreement shows "does not match". For a new formula, change the `FI1` in it and keep checking old ones the old way.
- `rec_()` in the script writes the record's lines for both the script's PDF and the app's. The record goes on the agreement PDF, never in the inspection report.
- One-time code by email before signing: `OFF.signCode`, off by default, checked by the script (15 minutes, 5 tries, 5 codes an hour).
- `pageHelp_()` in `signing.gs` and `sign.html` must be the same text.
- When `signing.gs` changes, raise its `VERSION` and `SGVER`: the owner has to copy the script again and deploy a new version. The app then says so.

Tests: `node tests/signing-gs.test.cjs` and `node tests/signature-proof.mjs` (runs the real script with a stand-in for Google, `tests/_signing-env.cjs`).

### Online booking

Off until it is turned on in More > Features on or off. Company rule (Jacob 2026-12-30): nothing books by itself. A time goes **on hold**, and the company calls to confirm.

- `src/book.html` is the page (built to `book/`, link `book/#s=<deployment id>`). `src/requests.gs`, the website request script, answers it: `slots` gives open times only, `book` makes a hold on the inspector's Google Calendar and a row in the Requests sheet (`insp`, `dur`, `cal`, `ev`), under a lock, after looking at the calendar again.
- The app sends the rules (`OFF.book`, services, inspectors' calendars) to the script with the key (`WEB.push`, action `cfg`). They carry `OFF._u`, so a device with older settings can't put back older rules.
- `WEB.take` turns a new row into a job with `hold`, `online:1` and the id `job-<request id>`, so two devices make the same job. It takes over the script's calendar event (`j.ev`). Row status: `new`, `held`, then `booked` or `closed`; `closed` makes the script take the event off.
- "Try it" (`WEB.tryIt`) runs the real page and the real script with a stand-in for Google made from the app's schedule. In the test version it leaves a fake hold; in the live app nothing is saved.
- When `requests.gs` changes, raise its `VERSION` and `WREQV`: the owner has to copy the script again and deploy a new version. Version 2 also needs calendar permission (run `allow` once in the editor).
- Tests: `node tests/requests-gs.test.cjs` and `node tests/online-booking.mjs` (stand-in for Google in `tests/_requests-env.cjs`).

### Automations (emails that go out on their own)

`src/automations.gs` runs in the company Google account every 30 minutes; the app only sends it the jobs (`AUTO.pay`) and the settings (`OFF.auto`, defaults and email texts in `AUTO0`, `10-apps-script-features.js`). Ten emails: `confirm`, `contract`, `remind` (with the fee), `agent`, `moved`, `cancel`, `invoice`, `overdue`, `review`, `yearly`. Each is off by default, and practice mode only writes the Sent log. The fee is always the client's invoice total (`billTotal(j,'main')`); agent emails never show prices. `job_()` in the script decides what is due; what was already sent is in the Jobs sheet (columns contract / invoice / review, and `more` for the rest, explained above `note_()`). "Preview the email" runs the script's own `fill_()` and `html_()`. A job's "No automatic emails" is `j.noAuto`. When `automations.gs` changes, raise its `VERSION` and `AUVER`: the owner has to copy the script again and deploy a new version. Tests: `node tests/automations-gs.test.cjs` (stand-in for Google, movable clock) and `node tests/automations.mjs`.

### Google sign-in and data sync (basics)

- Sign-in uses Google Identity Services in the browser (no server). The OAuth **Client ID** is set in `GCID_DEFAULT` in `src/app/03-storage-and-sync.js`. A Client ID is public by design; it only works from the origins allowed in the Google Cloud project "Field Inspector" (currently the web.app address). Moving to a new web address means adding that origin there.
- **Renewing the 1-hour sign-in** (`RENEW` in `06-more-office-roles-google.js`; `TS` in `beta-seed.js` on the test version): Google can only do it by opening its window for a moment, which looks like the screen flashing black. So it never happens while an editor is open (`EDIT_VIEWS`, add new editors there): it waits for the first tap after leaving, or a tap on the sync light. After a failed renewal it waits 30 minutes instead of trying on every tap. "Stay signed in to Google" (`STAY`, `src/stay.gs`) does away with the window. Test: `tests/editor-no-flash.mjs`.
- Scopes: `drive.appdata` (hidden app folder), `drive.file` (report PDFs it creates), `calendar` (one calendar per inspector).
- Every device signs in with the **company** Google account. Data syncs as JSON files in that account's hidden Drive **app data** folder (office data under `o/…`). Each device keeps a full working copy in IndexedDB, so the app works offline and syncs when back online.
- Conflicts: records carry a base version; when two devices change the same inspection, `merge3` merges field by field and flags true conflicts for the user to check.
- A template changed on two devices (`TPM` in `03e-template-merge.js`): the copies are combined with `merge3`; settings `_tb-<id>` holds the copy both devices last agreed on. Comments, always-in-report entries and links are matched by their words, because they have no ids; a comment reworded or moved to another row on one side is recognized first (`TPM.pairs`: shared id, same words, or mostly the same words in the same spot), so it never comes out twice. When both changed the same thing the later save wins and the other whole copy goes to Recently deleted as "(older copy)". A new device's built-in templates give way to Google's. Code that saves `S.tpl` must call `TPM.fresh(S.tpl)` first. Test: `node tests/template-sync.mjs`.
- Inspections go to Google Drive packed (`PACK` in `03f-packed-files.js`: repeated comment lists written once, then gzip; 4.3 MB became 0.2 MB). Files from before are still read. **App versions before this can't read a packed file**: they skip it and never overwrite it. So update every device, and after a roll back to an older version, inspections changed since then don't come down until the app is updated again. `PACK.ON=false` sends plain files again. Templates are always sent plain, because the test version writes them to the same Drive the live app reads. Test: `node tests/stress-fixes.mjs`.
- Templates list: each template says when it was last updated and by whom (`byShort` in `03-storage-and-sync.js`), from the `_by` and `_u` every save writes. A save the app makes on its own (`DB.put(..., false, true)`) keeps the last person and time in `_by.t`, and so does combining two devices' copies. Test: `node tests/template-updated-by.mjs`.
- How often a comment is picked (`uses`) goes through `USES.add` (`03e-template-merge.js`): counted at once in the open inspection, written to the template later and without a new stamp, so picking never sends the template. The counts go along with its next real change. Never raise `uses` in `insp.library`.
- Two inspectors on one inspection (`SHR` in `03d-shared-inspection.js`): everyone picked on the job gets the inspection on their own devices, any open inspection looks for changes every 30 seconds (one person on two devices uses the same tools: the "Switch to my other device" card), and "Send to ..." makes a COMBINE file for a USB-C cable or Quick Share when there is no signal. `insp.cab` and settings `_cx-<id>` hold the starting points for combining files; `_anc` in Google's copy lists the versions it was built on, so an upload that another device overwrote is noticed and combined again (`driveBase`). `Sync.push` also looks at Google's copy again right before sending. Never save a merged inspection without `SHR.combine` / `SHR.joinCab`. Reading and writing back an inspection goes through `INSP1.run` (saves and sync take turns); never call `saveInsp`, `push` or `conflict` inside it. Test: `node tests/shared-inspection.mjs`.
- Office records (jobs, quotes, clients, agents, expenses) changed in two places are combined by `OM` in `03-storage-and-sync.js`: between devices and also when a screen saves an older copy. Always save them with `DB.put` / `putO` and keep the record's `_u`; to put back an old copy on purpose, delete `_u` first. Test: `node tests/combine.mjs`.
- Safeguards: request time limits, a cap on Google requests per hour per device, retry backoff, a sync light in the top bar, an on-device error log (More > Data and safety > Error log).
- Schedule first: every office sync starts with a small step (`OS.quick`): only changed job bundles, `o/deleted.json`, the office settings, then Google Calendar, using the saved Drive list (never a full relist) and up to 3 tries per request. Inspection sync waits for it (`OS.qwait`). If the full sync then fails, `OS.part` makes the light yellow and Schedule says "Weak signal. Schedule synced …". Test: `node tests/weak-signal.mjs`.
- Night-before sync reminder (`SREM` in `07d-sync-reminder.js`, settings in `OFF.srem`): reads the device markers in Drive (`DEV`: `o` = last office sync, `t` = touch Windows PC, `i` = inspector) and shows a banner on the inspector's other devices. It also keeps an alert on the inspector's Google Calendar, placed up to 3 days ahead with a fixed id per inspector and day, and removed by whichever device sees that the tablet has synced. Test: `node tests/sync-reminder.mjs`.
- No-signal setup reminder (`OFFR` in `07e-offline-setup.js`): shown on Schedule and Home on every device until Done is tapped there; the steps stay in More > This device. Kept per device in localStorage (`fi_offdone`, `fi_offinst`, `fi_offok`), never synced.
- Data is tied to the web address. Moving devices to a new address needs a one-time backup-file move (More > backup / restore).
- Apps Script parts (email signing, website requests, automations) are pasted by the owner into script.google.com under the company account; they do not use the Cloud project. Each is off by default and turned on in More > Google and automations.

### Tests

```
node build-beta.mjs
node tests/smoke.mjs
```

Needs Playwright with Chromium (`npm i --no-save playwright && npx playwright install chromium`, or set `NODE_PATH` to a global install). It serves `docs/` locally, opens `/beta/` at phone and PC sizes, walks the main screens, every inspection section, the Word report, backup file, photo stamps, time limits, time zone and error log. `.github/workflows/tests.yml` runs it, `tests/combine.mjs` and `tests/weak-signal.mjs` on every push to `staging` that touches `src/`, `tests/` or `build-beta.mjs`. The other tests are in the same list there, run in five parts at once to stay under 15 minutes.

Money: `node tests/bookkeeping.mjs` enters made-up books for 2024 and 2025 and checks payments, refunds, voids, sales tax, mileage, the tax report, the year-end package, W-2 paydays and statement import against answers worked out by hand (written in the test). A total that is wrong but waits for the owner's decision is a `known(...)` line: it prints a warning and does not fail the run, and fails once the app is right, so it gets changed to `eq(...)`. Run it after any change to `08-bookkeeping.js` or the invoice functions.

Money rules in `08-bookkeeping.js` (Jacob 2027-01-01): `payEvents(j)` is the one list of a job's payments and refunds, with the sales tax in each; the tax report, the year-end package and the Bookkeeping page all use it, so never add payments up another way. It also returns payments on voided separate invoices (`j.voidBills`, `vb` on the event): money that came in stays in income until a refund is recorded. Sales tax is never income. On an S corp an expense someone paid personally counts on the day it was paid back (`expDays`; `occ` on the row = the day it was bought, `date` = the day it counts), but a contractor's 1099 goes by the day they were paid.

Bug check with big fake data on several simulated devices: `tests/chaos/` (see its README). Not part of the automatic checks; run it after bigger changes.

Change stamps (`_u`) never go by the device's clock alone: `DB.nextU` stamps a change later than the copy it replaces, `DB.delU` a delete at least as late as the record, and `driveIdx` asks Drive for changes since Google's own time (`st.m`). Keep it that way: with a plain `Date.now()`, a device with a slow clock loses edits.

On the inspection screen each row of an item (two or more rows) sits in its own frame (`.rwon` in `00-page.html`, Jacob 2027-01-02). With Row colors on, the colored box takes its place. A black line (`::before`) sits in the gap between rows either way. Test: `node tests/row-frames.mjs`.

Black lines part the Property & client fields, also on New inspection (`.infol` in `00-page.html`, Jacob 2027-01-02). Where two fields sit side by side, a line also runs down the middle. White in dark colors. Test: `node tests/field-lines.mjs`.

Picked comments on the inspection screen are numbered within their own row, "1 of 2", "2 of 2" (`pkParts`, Jacob 2027-01-02). Bullets under a lead-in are 1.1, 1.2 and are not counted in the "of". With picked comments set to the bottom of the item they count as one list. Test: `node tests/picked-place.mjs`.

A row's Comments button shows the bubble, the row name and the ✓ count of picked comments, not the word "comments" or the total (Jacob 2026-12-28); a button with no row name says "Comments". Test: `node tests/item-rows.mjs`.

The inspection screen has one comment search per Comments button and none for the whole section (Jacob had it removed 2026-12-27). Every comment search uses `hasWords` (`01-helpers.js`): a comment matches when all typed words are in it, in any order. Use it for new searches too. The search inside a Comments button (`cmtSearch` in `04c-comment-box.js`) always covers every type, tapped or not: while something is typed the "Show the other ... choices" button is hidden, matches stay under their type's heading and headings without a match are hidden. In a row's search, matching comments of the item that sit under no row (the "Other" button) are listed last under "General". Test: `node tests/comment-search.mjs`.

In Edit template each "Comments for <row>" list (and the comments under no row) has its own search (`05d-row-comment-search.js`, `TCQ`), from 4 comments up. It only hides boxes; the template is never touched. `TCQ.q` keeps the typed words per list so `tiPatch` and `render` put the search back. Code that adds or jumps to a comment must call `TCQ.clear` or `TCQ.show`, or the comment may be hidden. Test: `node tests/row-comment-search.mjs`. The "General comments" list folds (`05g`, `TCGEN`, a `details.tcgen`): his last tap is remembered on the device for every item (`gcmin`); code that adds a comment there does `OPEN.add(TCGEN.det(it))`, and `TCQ.show` opens it for a jump. Test: `node tests/general-minimize.mjs`. The settings Jacob rarely changes ("In the report editor" of a section; how an item starts, material types, Optional and Data plate reader of an item) sit behind a "+ Setting" button (`tset`, a `details.tset`), closed when a template is opened. Put a new rarely used section or item setting in there. Test: `node tests/tpl-setting.mjs`. Gray text beside buttons (`.row > .muted.grow`) keeps at least 170px and a whole sentence (add `wtxt`) 340px, so on a phone the buttons move below it instead of squeezing it to one word per line. Test: `node tests/squeezed-text.mjs`.

Undo and redo: `HIST` in `04e-undo-steps.js`. Every save of the open inspection (`saveInsp`) calls `HIST.note()`, which keeps only the pieces that changed (one item, one section's settings, one property field) as a step. New inspection features are covered by themselves when they change `S.insp` and call `saveInsp`; a new top-level field must be added to `HIST.TOP`. A changed photo file is kept with `HIST.photo`. Steps are in memory only, 60 per inspection. Test: `node tests/undo-steps.mjs`.

Edit template has its own steps (`THIST`, same file). It compares the open template (`S.tpl`) shortly after every tap or typing pause, so new editor features need no undo code. Not covered: the Report design screen. Test: `node tests/undo-template.mjs`.

Every other screen (`04g-undo-everywhere.js`): `DB.put`, `DB.del` and `localSet` themselves note what a tap changed (`LHIST`), so new features need no undo code. Anything the app saves **on its own** (calendar sync, a signature arriving) must pass `bg=true` as the 4th argument of `DB.put` or the 3rd of `putO`, and `true` as the 3rd of `localSet`, or it becomes an undo step. Parts that must never be put back (signatures, sent emails, invoice numbers, PINs, calendar ids) are listed in `LHIST.SKIP` and `LHIST.DROP`. New app settings kept on the device go in `LHIST.PREF`. Steps are in memory only, 40 of them, and end when the app closes or another person uses the device. Test: `node tests/undo-everywhere.mjs`.

Full-width section header photo: template section fields `hpW` (which spot prints: `hpL`, `hphoto` or `hpR`; unset = left, center, right), `hpH` (height in inches, unset = whole photo) and `hpY` (`top` / `bottom` = part kept when trimmed, unset = middle). `wideOf` / `wideHPHTML` in `05-report-design-and-template-editor.js` draw it for the screen and PDF, `fitWide` in `12-reports-and-forms.js` for Word. Test: `node tests/header-wide.mjs`.

Full-width header and footer parts (per template, Report design & layout; `12e-full-width-header.js`): `design.hf.head` / `design.hf.foot` take `w` (text), `wa` (alignment), `ws` (size in points), `wp` (picture, photo id `ref-hf-...`) and `wh` (picture height in inches), beside the `l` / `c` / `r` spots. `HFW.make` measures them once per report (`D._hw`); the page margins grow by `xt` / `xb` when needed, and photo pages shrink by the same amount. The PDF uses the page's corner margin boxes stretched over the whole width. Test: `tests/header-footer-wide.mjs`.

Property information page (per template, Report design & layout > Pages in this report): `design.propAt` = `own` (its own page, slot `prop` in the report order), `ov` (on the overview page) or `off`. Unset = `propAtOf` picks: `own` when the overview has opening text, `ov` for short overviews (septic, WDI) and re-inspections, `off` where the table was off before. `propGroups` lists the rows. With `own`, the final walk-through note prints under the property information so the overview fits on one page. `onePage` (`12-reports-and-forms.js`) keeps each of the two pages on one page: it measures them and makes the letters smaller, down to 80%, when the wording is longer or the device has no Calibri (phones); Word is measured apart, with Calibri's widths. Test: `node tests/property-page.mjs`.

Home and More rainbow (`05c-home-more-rainbow.js`, `HRB`): one switch per device, `rbh`, under Section colors in More > This device, **on** unless turned off (the item, row and comment rainbows start off). `colorCards` calls `HRB.look()` after every draw; it adds classes and `--cc`, and the CSS is gated by `data-rbh` on `<html>`. Never colored: `.jobli` rows (their color is the inspector's calendar color), `.banner` boxes, cards with their own border color, and the Schedule. A new settings page needs its view name in `HRB.views`. Test: `node tests/home-rainbow.mjs`.

Report settings per template (owner, 2026-12-31: "Each template is independent"; this reverses the one shared label list of 2026-12-17). Comment labels = `t.lbls`, which labels start checked in the Summary = `t.sumLbl`, overviews for inspection types = `t.ovTypes`, overview text = `t.overview`. A template without its own uses `REP.labels` / `sumLbl` / `ovTypes` / `intro`, the shared settings from before, which no screen changes any more: keep them, and never write to them. Always read through `labelsOf(t)`, `TRS.sum(t)`, `TRS.types(t)`, and write through `lblOwn(t)` / `TRS.own(t)`. Never read `t.labels`, an out-of-date list still in old templates. Summary helpers (`sumOn`, `sumPicked`, `inSum`) need `D` from `designOf`, or they fall back to the old shared choices. Test: `node tests/template-report-settings.mjs`.

Always-in-report comments and photos above or below the comments: chosen in each section only (`sec.refsPos`, owner 2026-12-31; the template-wide choice in Report design is gone). `design.refsPos` is only read, for sections of older templates never set by hand (`refsPosOf`), so they keep printing where they did; Reset to default keeps it. Test: `tests/refs-position.mjs`.

Left, center or right on the overview page (`05b-line-align.js`, `LAL`): each line's side is `al` ('c'/'r') on its first styled run, so it lives in `introR` / `walkthroughR` / `capR`. The title has `design.ovTitleAl` (template) and `titleAl` (inspection type, unset = the template's). The starting text and the inspection types keep plain text plus styled lines (`REP.introR`, `ovTypes[].introR`); `LAL.rich` drops styled lines that no longer match the plain text. The buttons show on the boxes listed in `LAL.has`. Test: `node tests/line-align.mjs`.

"Comment beside the heading" (`design.runin`): `besideHead` (`05-report-design-and-template-editor.js`) decides what sits on the heading line, for both the screen/PDF and Word: the picked types (Concrete), then the first comment. Rows without a comment of their own follow each other there; after the first comment everything prints under. A picked option and what follows it are joined by a dash (`optDash`, `02-built-in-templates.js`: "Concrete - Showing wear"), also in rows under the heading and in table sections; an option with nothing after it gets no dash. Table sections and re-inspections are not affected. Test: `node tests/beside-heading.mjs`.

"+ Setting" in Edit template (`tset`, `05`): the settings the owner rarely changes, one closed box per section and per item. The item's button sits on the Share line at the top of the opened item (`tiSetBar`; owner, 2027-01-02) and its settings open right under that line. A locked master has no Share line, so there the box keeps its own button. Test: `node tests/tpl-setting.mjs`.

Short rows side by side (`05i-rows-side-by-side.js`, `SBS`): per template section (`section.sbs`, Edit template > + Setting; unset = 1 row per line, `1` = up to 2, `3` = up to 3; read through `D.sbs` by `SBS.on`, which returns the most rows on a line, 0 = off). Named rows of one item that follow each other share a printed line when they fit whole, starting at halves or thirds of the line so they match up; a line with no room for three takes two, and a row with more comments or bullets under it stays alone. `SBS.plan` decides once with Calibri's widths on every device, for the screen, PDF and Word (tab stops); a narrow screen just wraps the last rows under the first. Test: `node tests/rows-side-by-side.mjs`.

Row spacing (per template, Report design & layout): `design.spI` = between items, `design.spR` = between the rows inside an item; `S` / `M` / `L`, unset = `M`. The sizes are in `SPI` / `SPR` (`05-report-design-and-template-editor.js`). The screen, the PDF and Proofread & edit get them as CSS variables on the report's outer box (`spCSS`); Word multiplies its own spacing (`IG`, `RG`, `spacer` in `12-reports-and-forms.js`). Test: `node tests/row-spacing.mjs`.

Text size of each part (`05j-text-sizes.js`, `TSZ`; owner, 2027-01-01; sizes are typed, in half points, `TSZ.num`; a label's Aa button no longer has a size, 2027-01-02: an old `lbl.sz` stays and still prints while the label is on Auto): Report design & layout > Text size. `design.tsz` = points for `sec`, `item`, `row` (the row's name), `opt` (what is picked in the row), `cmt` (also extra notes), `ref` (always-in-report comments) and `l:<label key>`; a part that isn't there follows the overall `design.text`. A label's size beats the comment size. A Small / Large on one comment or one section's heading multiplies the points; the template-wide Aa size and the points replace each other, the last one picked wins (`tszDrop`). One line or a few words of an always-in-report comment: `pt` on the styled run in `capR`, set with Size in its box. The same card has the Aa Style (font, color, highlight, bold, underline) of section, item and row headings: `design.secHead` / `itemHead` / `rowHead`, and of what is picked in a row: `optHead`; per section `hs` / `ihs` / `rhs` / `ohs`. Row names print through `TSZ.row` / `TSZ.rowW`, picked values through `TSZ.opt` / `TSZ.optW`. Comments get their look from their label. Screen and PDF use the CSS variable `--u` (one report point, from `spCSS`) so sizes never multiply; use `TSZ.css` / `TSZ.w` (Word) for anything new that should follow. Test: `tests/text-sizes.mjs`.

Header spot photos: `headPids` decides what prints in each spot and `hpLeft` lists this inspection's own photos whose spot is taken (full-width header, or a template picture); those print with the section photos. Sections laid out as a table print the header photos too. Test: `node tests/header-photo-kept.mjs`.

Report design & layout, Cover page: the shared company logo's picture, Change and Remove sit in the Company logo part's own row (`logoBtns` in `vDesign`), beside its position, size and space for that template. They stay when the part is unticked, because invoices use the logo too. Test: `node tests/logo-row.mjs`.

Section header photos are one size in every section (`HPM`, `12h-header-photo-match.js`; owner 2027-01-01). Each template picture fits the same box, a third of the page wide and `design.hpIn` tall, also when the spots beside it are empty, so a logo alone is as big as one with photos beside it. Left and right share one height, never taller than the logo; photos of this inspection get that height too (0.75" at least). Without a template picture it is `design.hpIn`, or 1.75" when unset. `size` gives the sizes to the PDF, Proofread & edit, Word and the preview in Report design. Only this inspection's photos are ever trimmed (sides), never template pictures. Full-width header photos are separate (`wideHPHTML`). Test: `node tests/header-photo-match.mjs`.

Header spots while inspecting (`secPhCard`): the template's header pictures are not shown there, only printed. Open spots are small buttons (+ Left / + Center / + Right), a photo added straight to a spot shows small with ×, and with nothing open or added the row is gone. Leaving the template pictures out of one report (`s.hpOff`) is in the section's ⋮ menu. Test: `node tests/header-spots-small.mjs`.

The Section photos card starts open in every section. A card the inspector minimizes stays minimized on that device (`SPM`, localStorage `spmin`, one entry per inspection and section). Test: `node tests/section-photos-open.mjs`.

Line at the top of each item (per template, Report design & layout; `ITL` in `05l-item-line.js`): `design.itW` (points, `'0'` = none, the default) and `design.itC` (hex). On screen and in the PDF it is the `.itl` class with `--il` from `spCSS`; in Word a one-point-high paragraph of its own. It replaces the gray lines under items and headings. Test: `node tests/item-line.mjs`.

Page border and photo packs (per template, Report design & layout; `12d-border-and-photo-pages.js`): `design.bdW` (points, `'0'` = none, unset = 1) and `design.bdC` (hex, unset = blue). The PDF uses a real `@page` border (prints without "Background graphics"); header and footer boxes are moved inside it with margins, and the text area keeps its size. Photo packs (`design.phPage`, on by default): `phSec` = photos per row on the section's own page (`PHL.SEC`; the old values a1 and g4 still work), `phTrim` = trim photos to fill their box. Every photo prints in a 4:3 box of one size (`PHL.BOX`, `inRows`), upright or wide, whole in the middle unless trimmed, so the number that fits never depends on the shapes (Jacob 2026-12-29). A template section can have its own pack, `section.phUse` (Edit template, "Section photos in the report"; read through `D._sph` by `PHL.use`, so it also works in inspections already started): `'2'` = at most 2 photos under the text, the rest on the next page; `'6'` = all photos on the next page (`.phnew`), or under the end of the section when its text already runs on to that page; unset = fill the page. Test: `node tests/photo-boxes.mjs`. The section's own page is filled with photos first; only the ones without room go on photo pages, always up to 6 per page (`PHL.PER`, `PHL.pages`; Jacob 2026-12-28, the old `design.phPack` and `section.phPack` are ignored). Photos beside the comments (`design.beside`) still keep 2 and move the rest (`PHL.split`). Every box is 2.4, 2.2 or 2 inches high (`PHL.HTS`), on the section's page and on photo pages, also the last 1 or 2 (Jacob 2026-12-28). `pdfHTML` tries the photos that stay with the text on a hidden page at 2.4, 2.2 and 2 inches high (`PHL.fit`, `PHL.HTS`) and keeps as many photos as possible, then the biggest height that keeps that many, as long as it adds no page and doesn't leave the photos alone at the top of a page (checked with 20, 10 and 0 px to spare, `PHL.SLACK`, because small measuring differences add up over several pages); photos that don't fit at 2 inches move to a photo page. A photo page is a block that is kept whole (`.phpage`, in Word `photoRows(..., true)` with keep-with-next), without a title and without a fixed page break: when the end of the section runs on to a new page, the photos print right under it (Jacob 2026-12-28). In sections that run together, up to 3 photos without any room run on to the next page at 2 inches instead. `proofLayout` and `PHL.fit` both measure in real size: undo the app's text size (`uiZoom`), or Proofread & edit breaks pages too early. Tests: `node tests/photo-together.mjs`, `node tests/photo-fill.mjs`. The Section photos card shows the result (`ROOM` in `12f-photo-room.js`, measured with `pdfHTML(insp,{only:sectionId})`, about a second after a change) and says where photos without room go. Header photos are not counted. Test: `node tests/photo-room.mjs`. Header photos keep the header height. Word reuses the sizes and moves (`fit.map`, `fit.moved`). Sizes picked by hand (`insp.phsz`) win. Test: `node tests/photo-pages.mjs`.

Photos on their own page (owner, 2027-01-02; `OWNP`, `12i-photos-own-page.js`): a button in the Section photos card sets `section.phOwn` in that inspection. All photos of the section that are not in a header spot, photos on items included, go on a photo page with a fixed page break (`PHL.split`, `.phnew`), and the next section starts a new page (`OWNP.np`, use it instead of `secNP` wherever page breaks between sections are decided). It wins over the packs of the template and also works with photos beside the comments and the simple grid. Test: `node tests/photos-own-page.mjs`.

Default comments: the ★ beside each comment on the inspection screen (`starDef` in `11-comment-tools-camera-proofread.js`) sets one default per option, in the inspection and its template, with Undo. Turning an option off removes its own default, also when it was ticked by hand (`optSync`); edited words stay. Test: `node tests/option-defaults.mjs`.

Section photos count: photos in the Section photos card and in this inspection's header spots clear the "No photos" tag, the "No photo" tag on items and the photo line in the check before a report (`secOwnPh`, `lacksPhoto` in `04-inspection-screens.js`). The 6/7 count is about items with something filled in, not photos; `leftTxt` names the last one or two left. Test: `node tests/section-photos.mjs`.
The section list flags a section with no photos from this inspection as yellow with "No photos", even when every item is done (`PHN`, `secStats().noph`). Template pictures never count. Turn it off per section in Edit template (`sections[].phOff`), or for one inspection in the Section photos card. The check before a report names those sections.
An item that still shows a yellow ? (type, row, comments, or location where the template shows it) is not done either: `itMiss` in `04-inspection-screens.js` must follow the same rules as the `qMark` calls. `tests/still-question.mjs` checks that they agree on every built-in template.
Optional items and rows (`item.opt`, `item.mopt`, `row.opt`, `item.copt`, read from the template by `optRow`/`optAll`) never show a ? and optional items are left out of the 6/7 count. Set in Edit template (`optHTML`).

App colors (More > This device) default to Outdoor (`uiMode` in `01-helpers.js`). The setting is per device and is stored only when someone taps a choice, so a device with a stored choice, Auto included, keeps it. Test: `node tests/colors.mjs`.

For screenshots: `node mock.mjs` then serve `mock/out`, or serve `docs/` and open `/beta/` (it has demo data). Built-in templates are simpler than the owner's real ones, which live only on his devices; the test version has a "Copy templates from live app" button for that.

### Backups with photos and data-only backups

`BKS` in `13b-backup-files.js` keeps the two apart (localStorage `fi_lastbk_full`, `fi_lastbk_data`; `fi_lastbackup` is the newest of any kind). Whatever saves a backup calls `BKS.mark(true|false)`. When the newest one was data only, the home reminder and the Backups card say photos were not included and how many photos Google Drive doesn't have yet (from the photo stamps, `PHM`). While some are missing there, the reminder also comes when nothing else changed. Test: `node tests/backup-kinds.mjs`.

**Check a backup file** (More > Data and safety > Backups): `BKCHK.read` goes through a file line by line and never writes anything. Unlike `phFromFile` (restore) it does not stop at the first problem, so it can say how much of a cut-off file is left. If the backup format changes, change both. Test: `node tests/backup-check.mjs`.

**Password on backup files** (optional, per device): `BKPW` in `13c-backup-password.js`. Anything that saves a backup file passes it through `BKPW.wrap`; anything that opens one calls `BKPW.open` first, which returns the same file, an unlocked file-like object, or null when the person cancelled. Format: line 1 is JSON (`format: field-inspector/backup-locked`, `salt`, `iter`, `size`, `bytes`, `chk`), then the normal backup file in AES-256-GCM pieces of `size` bytes (+16 each). Key: PBKDF2-SHA-256 of the password (NFKC). Nonce: 12 bytes, the piece number in the last 4. Additional data: the header JSON without `chk`. A lost password can't be recovered. The automatic PC folder and Google Drive backups are not locked. Test: `node tests/backup-password.mjs`.

### Photo thumbnails

Photo grids use `thumbURL(id)` (`03c-thumbnails.js`): a JPEG of 300 px on the short side, kept in the `thumbs` store on this device only (never synced, never in backup files). Use `photoURL(id)` for anything that prints, is marked up or shows large. A thumbnail carries its photo's stamp; `PHM.put` / `PHM.del` remove it in the same step that changes or deletes the photo, so write photos only through `DB.put` / `DB.del`. Missing ones are made one at a time in quiet moments (`THUMB.fill`, 12 seconds after start; skipped above 90% storage), and until then the grid shows the full photo. Test: `node tests/thumbnails.mjs`.

**Adding photos** (Jacob 2026-12-28): `ADDP.add(target, files)` in `04n-add-photos.js` (target = item id or `sp-<section id>`). A box for every photo shows at once (`ADDP.wait`, also drawn by `secPhCard` and the item cards), two workers shrink the photos and make the thumbnail in the same pass, and each photo is stored with its thumbnail (`THUMB.ready`) and attached right away, in the picked order. The target is looked up again for every photo, because sync or the user may have opened another copy: never keep an item object across an `await` here. Only the new tiles and the counts around them are redrawn; anything new on the section screen that depends on photos must be added to `ADDP.paint` (the test compares it with a full redraw). Without workers it falls back to `shrinkImage`. In the camera a shot counts from the tap and Done waits for the last pictures. Test: `node tests/add-photos.mjs`.

**Marked-up photos** (Jacob 2026-12-27): the photo's stamp (`PHM.rec`) carries `k: 1` when it has markup; `THUMB.marked(id)` reads it. Photo grids then add the class `mkd` (whole photo instead of a square cut-out) and `penTag(true)` (green "✓ Mark up"). The thumbnail is drawn from the original photo with thicker marks (`drawMark`); reports keep the normal lines. `THUMB.oldMarks` does photos marked up before this, once per device. Test: `node tests/markup-mark.mjs`.

Photo grid buttons (`.ph` in `00-page.html`): 44 px high, under the photo, so nothing covers it: the open header spots as TL / TC / TR (`hpBtns`), then Mark up (`penTag`) and Move. Only the × (38 px, double tap) and the photo's number (38 px, `PORD`) are on the photo. Two photos in a row on a phone, whatever the text size. Test: `node tests/header-buttons.mjs`.

### Photos in the camera roll

`ROLL` in `04s-camera-roll.js`, card in More > This device (`m.roll`), per device (`fi_roll`: `dir`, `dl`, `off`, empty = not asked yet). Only photos **taken** in the app are copied: the in-app camera (the whole camera picture, not the smaller report size, with the date put inside) and inputs with `capture` (the phone camera's original file). Gallery picks are not, and the data plate button is not, because the app can't tell there whether the photo was just taken.

- The folder (DCIM/Camera on Android, Pictures > Camera Roll on Windows) is picked once with `showDirectoryPicker`; its handle is settings `_rolldir`. Chrome on Android (checked in its source 2027-01-02) keeps the folder but has no lasting permission, so after the app restarts the first Camera tap asks again. Only a tap may ask.
- Every photo is first stored as settings `_roll-<time>-<id>` and deleted once written, so a refused permission or a closed app loses nothing. Home shows an Allow banner while photos wait.
- Downloads mode is the fallback for browsers that can't write to a folder. Android does not let any web app pick the Downloads folder itself.
- Tests use a folder inside the browser; the real Android folder screen and the phone's Gallery can only be checked on a phone.

### WDI form as PDF, and View reports

"Save as PDF" on the NPMA-33 screen: `NP.fill` puts the answers in the inspector's own Word form, and `DXP.make` (`12g-npma-pdf.js`) lays that Word file out and writes the PDF itself, so it works with no signal and no print screen. It is not a general Word converter: it handles what this form uses (tables, tabs, check boxes, ink signature, pictures, page numbers) and only Arial / Helvetica. When long answers would push page 1 over, only the typed answers get smaller (down to 76%). To try a real form in the test: `FORM=<file.docx> SHOTS=<folder> node tests/view-reports.mjs`; the form itself never goes in the repository.

View reports (`13d-view-reports.js`, screen `reports`): `RFILES.keep` stores a copy of each report file in settings `_rf-<inspection id>-<key>`, on that device only (not synced, not in backup files), one per kind; files added by hand (`own`) are never replaced. New report files should call it before `saveBlob`. The main PDF report comes from the print screen, which gives the app no file, so the app asks for the saved PDF afterwards. With "Keep final report PDFs in Google Drive" on, the WDI PDF is uploaded by itself. Copies of big Word reports are dropped when the inspection is removed from the device to save space, or when the device is over 85% full. Test: `node tests/view-reports.mjs`.

### Keeping screens fast

Owner's request (2026-12-26). Test: `node tests/speed.mjs` (same content and totals as before; it does not measure time).

- **Opening the app** (owner, 2027-01-02: 2.5 s of white screen when reopening): `00-page.html` holds a small opening screen (`.opening`, colors from `fi_barc`) that paints before the big script is read; the first `render()` replaces it. Start-up in `14-boot.js` reads only what the first screen needs: never all inspections, photos, Recently deleted or settings records (restore points and sync copies in settings are many MB each). Records with missing parts are filled in when they are read (`mendInsp`, `mendTpl` in `03`), not by a check at every start. Work that can wait goes after the first `render()`. Test: `node tests/open-speed.mjs`.
- **Lists: `DB.view(store)`** (`03-storage-and-sync.js`) is a kept, shared, read-only copy of a whole store, dropped whenever a transaction writes to that store. Use it in code that only draws. **Never change a record that came from it**; use `DB.get` or `DB.all` when you are going to edit and save. It is not used while the app is open in two windows. `DB.pre(prefix)` reads only the settings whose id starts with `prefix`; `IH.all()` has the short row of every inspection, so don't read all inspections to draw a screen.
- **Settings (More):** `menuRaw(want)` builds only the cards of the open group. A new card must be wrapped in `W('key')?...:''`, or it is built for every group.
- **Edit template:** opening one draws the first sections in full and the rest as bars; `TLITE` (`05-...js`) fills those in a moment later. A tap outside the top bar fills in everything first, so taps always find the full page. Every later `render()` draws in full.
- **Bookkeeping:** `BILLM.during(f)` remembers each bill's total while a screen is drawn, only for records from `DB.view`.
- **Clients and agents:** lists people from the last 30 days: added since then, or with a job dated or booked since then (upcoming jobs count), or a quote started or sent since then. Search looks through everyone; "Show all" lists everyone (200 at most, then search).
  Sorting: clients by last name (default) or first name, kept per device in localStorage `fi_clisort`; agents also have Last name and First name beside Most jobs, This year and Recent. The name is kept as one text; `NSORT.last` handles couples, "Smith, John", Jr., Van/De names and companies (by first word). Test: `node tests/contact-sort.mjs`.

- **One item in an open section:** after a tap that changes one item (`cmt`, `rate`, `mat`, `msel`, `pkdel`) use `itRedraw(it)`, then `saveInsp()`. It draws only that item's card. `SAVED` (`04-inspection-screens.js`) remembers what was last stored, so a save doesn't read the whole inspection back.
- **Template copies:** an inspection's `library` is stored once per version as settings `_lib-<fingerprint>` (`LIB`). Every change to `insp.library` makes a new copy (2 MB with a big template), so don't write to it without need. `LIB.sweep` removes copies nothing uses, at most once a week or when 10 new ones are there. Anything new that stores inspections must be added to `sweep`, or its copy is deleted.
- **Long comment lists in Edit template:** `.tcbox` has `content-visibility:auto`, so boxes off the screen are not laid out. Measuring one (scrollHeight, innerText) only works when it is in view.

### Repeated comments

Owner's request (2026-12-30): see repeated comments himself and clean them up. Edit template > "Find repeated comments" (`DUPC` in `05e-repeated-comments.js`) lists the same words in the same row, almost the same words (90%, differences marked), and the same words in other rows of the item, with every copy in full. Linked sections are listed once. Nothing is removed on its own; "Keep one" keeps the ★ default first, then a lead-in, a labeled one, the most used. Each delete is an undo step, and nothing is stored before Save template. Test: `node tests/repeated-comments.mjs`.

### Every reset asks "Are you sure?"

Owner's rule (2026-12-27): any button that puts something back to its default, standard or original version asks first, old and new. Start its code with `if(!(await askReset('what goes back','what stays, or when it is saved')))break;` (`askReset` is in `04-inspection-screens.js`; Cancel has the focus, so Enter alone never resets). The test fails if a click action with "reset" in its name does not ask. Not included: the × that drops a heading style (double tap), a double tap on the drag bar, and one-field links such as "Use calculated". Test: `node tests/reset-confirm.mjs`.

Receipt design (`vRcptSet` in `07-schedule-jobs-invoices.js`): `REP.rcpt` is shared, `REP.rcptBy[inspector id]` holds only what differs for that inspector; `rcOf(job)` gives the design of the job's first inspector and `rcLic(job)` every license. Always change it through `rcPut`. Colors are the `rc` list of the shared palette (`PAL`, `palRow`). Styles per part: `c…` color, `f_c…` font, `b_c…` bold, read by `rcS` (screen/PDF) and `rcR` (Word). Typed boxes keep plain text plus styled words (`payTo` and `payToR`, edited with `rteHTML('rc:payTo')`, printed by `rcRich`). Test: `node tests/receipt-design.mjs`.

### Fonts

Owner's request (2027-01-01): more fonts in every text editor. One list for every picker: `FNT` in `04o-fonts.js` (the text boxes with a toolbar, the style box for headings, comments and labels, and the receipt). Standard fonts come from the device; on phones Android shows a similar one. The 19 added ones are files in `vendor/fonts` (regular and bold, latin letters, licenses in LICENSES.txt), kept in their own offline cache. `FNT.need(text)` loads the ones a report names before it is measured or printed. `FNT.word(doc)` puts the used ones inside a Word file; call it on every `Document` before `Packer.toBlob`. Comments carry `font` (`sty`, `defSty`, `effStyle`), the template's plain comments `design.cmtFont`. New font: add both files and a line in `FNT.OWN`; if a file changes, raise the number in `fonts-fi-1` and `fonts-fib-1`. Pick fonts without a Reserved Font Name in the license, since the files are cut down. Test: `node tests/fonts.mjs`.

### × buttons need a double tap

Owner's rule (2026-12-26): every × that removes something needs a double tap, old and new. Put `data-x2="this photo"` on the button (the words finish "Tap the × again to remove ..."); `X2` in `01b-double-tap.js` does the rest. The first tap turns the × red for 3 seconds and stops there, the second reaches the button's normal code, so leave out the "are you sure?" box where Undo is offered (items, sections, everything in Edit template that is not shared). The box stays after the double tap where nothing can bring it back (void an invoice, delete for good, remove a person, report PDF, library group) or there is a choice to make (shared comments, rows and items; a row that has comments). In Edit template the double tap is enough for everything else, comments and labels included (owner, 2026-12-31; replaces his 2026-12-18 "always ask"). The delete PIN is separate and unchanged. The test fails if a × delete button without `data-x2` is added. Test: `node tests/x-double-tap.mjs`.

### Rolling back

`.github/workflows/rollback.yml` (Actions > Roll back live app) finds the previous live version on `main` by reading the version inside `docs/index.html` of earlier commits, restores that `docs/` (keeping the current `docs/beta/`), commits, pushes and deploys to Firebase itself (pushes made by the workflow's own token do not trigger the deploy workflow). Data is never touched. After a rollback, fix the problem on `staging`, then release again.

### Where key settings live

| Setting | Where |
|---|---|
| Google sign-in Client ID | `GCID_DEFAULT` in `src/app/03-storage-and-sync.js` + allowed origins in the Google Cloud project "Field Inspector" |
| Firebase site name | `scripts/firebase-deploy.mjs` (`FIREBASE_SITE`, default `fieldinspector-daa5b`) |
| Deploy identity | `.github/workflows/firebase-hosting.yml` and `rollback.yml` (keyless; no secrets in the repo) |
| Inspectors, roles, PINs, services, prices, travel fees, office address, time zone, Google Maps key, automations, Apps Script URLs | Inside the app: More (Company and people, Booking and prices, Google and automations). Stored per company in the Drive app folder, never in the repo. |
| Report design and templates | Inside the app (Templates), synced through Drive |
| Test vs live separation | `build-beta.mjs` (database `field-inspector-beta`, localStorage prefix `fib_`, cache prefix `fib-`). The build stops if any part of `src/app/` opens another database. Test: `tests/beta-separate.mjs` |

### Known pitfalls

- **Shallow clone = wrong version number.** Run `git fetch --unshallow origin` before building.
- **`staging` can have fewer commits than `main`,** so a test build shows a lower version than live. Merge `origin/main` into `staging` before `node build-beta.mjs`.
- **Tests that open a screen too early:** the app picks its first screen at the very end of starting (`PLACE.on` turns true). A test that opens a screen before that is moved to the Schedule now and then. `ready()` in `tests/_app.mjs` waits for it; use that helper in new tests.
- **Moving `docs/beta/` to `main`:** don't `git stash` / `pop` across branches (conflict markers get committed). Copy the folder through a temp directory, and `grep -r '<<<<<<<' docs` before pushing.
- **After pushing to `main`, go back to `staging` and merge `origin/staging`** before editing `src/` again, or you'll start from a stale copy.
- **"The new feature isn't there"** is usually an old cached copy. Ask for the version number at the top right; tapping Update now or reopening the app fixes it.
- **Never hand-edit `docs/`**; it is overwritten on every build.
- **The test version must not sign in with the company Google account.** Use a separate test Google account.
- **Google refuses `github.io` as a sign-in origin.** Use the web.app address.
- **The app has a PIN screen.** Automated tests get past it by setting the unlock value in localStorage before load (see `tests/smoke.mjs`).
- **Name clash:** `GUARD` is the unsaved-changes guard; the sync request cap is `SGUARD`.

### Ground rules for changes

- Keep it plain: no framework, no packages, no build step beyond the two scripts gluing `src/app/` together, so anyone can maintain it.
- `src/app.html` no longer exists. The builds stop with a message if it comes back (for example from an old branch); move such a change into the matching file in `src/app/`.
- Must keep working offline; queue anything that needs the internet.
- Touch targets at least 44 px; test at phone width (≈412 px) and PC width (≥1280 px).
- Escape all user text in HTML (`esc()`).
- Never commit secrets, real client data or PINs. The repository is public.
