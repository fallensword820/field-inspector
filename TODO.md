# Maybe / to-do list

Ideas for Field Inspector that are not built yet. Nothing here is promised; pick from it when you want more.

## Needs a small online service (so it works when your phone is off)
These also need accounts set up at your desk (for example a texting service, and Square or Stripe for payments).

- [ ] **More for online booking** (the page itself is built, see Done): the full price with the age, size and travel fees, and signing the agreement on the page.
- [ ] **Automatic emails and texts.**
  - A confirmation when the job is booked.
  - A reminder the day before.
  - A note to the buyer's agent.
  - An access request to the listing agent.
  - A thank-you and Google review request after the report.
- [ ] **Online payment.** A "Pay now" link (Square or Stripe) in the confirmation email. The job is marked paid by itself.
- [ ] **Client and agent page.** One link where they see the job details, agreement, invoice and report.

## Works inside the app as it is now
- [ ] **Hold the report until paid and signed.** The client or agent can see the report only after the agreement is signed and the bill is paid.
- [ ] **Repair request list.** The agent checks off items in the report and gets a clean list to send the seller.
- [ ] **Discount codes.** For example MILITARY10 or REPEAT25, plus agent-specific discounts.
- [ ] **Inspector pay.** A set amount or a percentage per job, with a pay-period total on the Analytics page.
- [ ] **PIN for the Analytics page,** so only the office can see the money numbers.
- [ ] **Pay with Square on site.** A button on the job opens the Square app on the phone with the amount filled in, then comes back and records the payment with Square's transaction number.
  - Before building: Jacob must OK changing the "never link a payment system" rule, for Square only. PayPal stays as it is.
  - Needs a Square developer account, the app's web address registered there as the callback, and the Square application ID typed into the app's settings.
  - Android and iPhone only, not the Surface or PC. Needs a Square Reader or Tap to Pay, with Square signed in first.
  - No signal: record it as "waiting on Square" until confirmed. If nothing comes back, ask "Did this go through?" so nobody is charged twice.
  - Test with a real $1 charge and refund it (Square has no practice mode for this). Check that Square returns to the installed app, not a Chrome tab.
  - Square's guide: https://developer.squareup.com/docs/pos-api/build-mobile-web

## Done
- [x] Online booking page: people pick an open time, it goes on hold on the calendar, and the company calls to confirm (test version, Dec 30, 2026)
- [x] Eight extra features with On/Off switches: Needs attention list, agent follow-up, how they found you, fuller client card, "On my way" text, receipt reading, goals and last year, license reminders (test version, Dec 30, 2026)
- [x] Radon pickup visit, with its own inspector and access confirmed
- [x] Drive-time buffer warning between jobs
- [x] Re-inspection button
- [x] Spreadsheet export for bookkeeping (Analytics page)
- [x] Receipt design page, separate invoices (termite billed to the seller), receipt as its own PDF or Word file, and the receipt placed in the report where you choose
