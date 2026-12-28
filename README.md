# Field Inspector

Offline home inspection app (installable web app) for an Android phone and a Windows PC.

- **Maintaining or changing the app? Start with [HANDOVER.md](HANDOVER.md).**
- Live app: https://fieldinspector-daa5b.web.app (test version at /beta/)
- `src/app/` is the whole app, split by area (see HANDOVER.md for which file holds what). Edit those files, then run `node build-beta.mjs` (test version) or, after approval, `node build.mjs` (live). The build glues the parts back into one page.
- Inspections, photos and templates are stored only on each device (IndexedDB). Nothing is uploaded.
- Move inspections between devices with "Save file for PC" / "Open a file".
- `vendor/docx.js` is the [docx](https://github.com/dolanmiu/docx) library v9.5.1 (MIT) used for the Word report.

## Office: scheduling, clients and agents

- **Schedule** (home screen): month and week calendar, color-coded by inspector. Book jobs with services, a travel fee by distance, payment status and receipts.
- **Clients & agents**: saved automatically from bookings. Search, call, text and email, and see each one's job history.
- **Office settings** (More): inspectors and colors, services and prices, travel-fee distances, office address, Google Maps key.
- Sign in with the **company** Google account on every device. Clients, agents, jobs and office settings sync through that account's hidden Drive app folder (`o/...` files). Each inspector gets a Google Calendar in their color. Moves and deletes made in Google Calendar come back to the app.
- One-time Google Cloud setup, in the same project as the Drive backup: enable the **Google Calendar API** and the **Routes API**. Add the Calendar scope to the consent screen. Create an **API key** restricted to the app's web address and to the Routes API and Places API (New, for address suggestions; enable it too), and paste it in Office settings.

## Inspection sync and email signing

- **Inspection sync**: with the company Google account connected (Office settings), inspections, photos, templates and report settings sync between every device that is signed in. It can be turned off per device in Office settings.
- **Email signing**: `src/signing.gs` is a small Google Apps Script web app that runs in the company account. The app copies it with a private key filled in (Office settings → Email signing → Copy setup script). Clients get a "Review and sign" email from the company Gmail and sign on their phone. Both the client and the company get a signed copy by email, and the job and inspection show the agreement as signed. `node build.mjs` embeds the script in the app.

## How sync stays safe

- An inspection is only saved when something in it changed, so opening one on another device never makes that copy "newer".
- Each record remembers the version it last sent or received (`_base`). Each device also keeps a copy of every inspection as it was at its last sync (`settings/_ib-<id>`).
- If two devices both change the same inspection before syncing, the two are **merged piece by piece** against that copy (`merge3` in `src/app/03-storage-and-sync.js`). Ratings, notes and comments on different items, photos, rooms and property fields from both sides are all kept. Deletes made on one side are applied, unless the other side changed that piece. If both sides changed the very same value, the later save wins, and the spot is listed in `mergeFlags`. The inspection screen links to each one, and the item shows a "Check" note with an OK button.
- If no merge copy exists yet (inspections from before this feature), the other device's version is kept as a separate copy ("Other device's version"), so the user can pick one.
- Each device is locked to the company Google account. The first sign-in asks "is this the company account?", and any other account is turned away after that.
- The Google sign-in is renewed on the next tap when it has under 10 minutes left.
- The home screen shows how many changes are waiting to send.
- **Space on this device** (More): inspections that are fully sent to Google can be removed from a device, either by hand or automatically after 30, 60, 90 or 180 days. They download again when tapped under "In Google Drive only".
- Drive is listed in full once every 6 hours. Otherwise only files changed in the last few minutes are listed.
