# Field Inspector

Offline home inspection app (installable web app) for an Android phone and a Windows PC.

- Live app: https://fallensword820.github.io/field-inspector/
- `src/app.html` is the whole app. Edit it, then run `node build.mjs` to rebuild `docs/` (what GitHub Pages serves).
- Inspections, photos and templates are stored only on each device (IndexedDB). Nothing is uploaded.
- Move inspections between devices with "Save file for PC" / "Open a file".
- `vendor/docx.js` is the [docx](https://github.com/dolanmiu/docx) library v9.5.1 (MIT) used for the Word report.

## Office: scheduling, clients and agents

- **Schedule** (home screen): month and week calendar, color-coded by inspector. Book jobs with services, a travel fee by distance, payment status and receipts.
- **Clients & agents**: saved automatically from bookings. Search, call, text and email, and see each one's job history.
- **Office settings** (More): inspectors and colors, services and prices, travel-fee distances, office address, Google Maps key.
- Sign in with the **company** Google account on every device. Clients, agents, jobs and office settings sync through that account's hidden Drive app folder (`o/...` files). Each inspector gets a Google Calendar in their color. Moves and deletes made in Google Calendar come back to the app.
- One-time Google Cloud setup, in the same project as the Drive backup: enable the **Google Calendar API** and the **Routes API**. Add the Calendar scope to the consent screen. Create an **API key** restricted to the app's web address and to the Routes API, and paste it in Office settings.
