# RSSL Customer Survey — production notes

**Live site:** https://www.reservoirlaundry.com.au/survey/

## Design
- A single self-contained file, `survey/index.html`, contains the customer-facing
  HTML, CSS, JavaScript, survey endpoint and public kiosk identifier.
- Do not edit `survey/app.js`, `survey/config.js` or `survey/styles.css`:
  they were retired and removed to avoid having conflicting versions.
- The small `sw.js` service worker enables offline re-opening of the survey after
  the first online visit. The cache is network-first and specific to `/survey/`, plus the shared logo asset.
- `survey/manifest.webmanifest` and `icon.svg` provide installable-app metadata.

## Customer flow
1. Each customer sees the circular business logo and **11 large language tiles**.
   The logo reuses the existing main-site asset `../IMG_7178.jpeg`.
2. Tap a tile to immediately start question 1 in that language:
   English, 简体中文, 繁體中文, 日本語, 한국어, हिन्दी, Bahasa Indonesia,
   Español, Français, Português, Deutsch. No small dropdown is required.
3. Five anonymous questions follow; every question can be skipped.
   A small **Languages** control on question screens returns to language selection,
   clearing unfinished answers rather than mixing responses between customers.
4. The form sends **only English-coded choice values** (e.g. `google_maps`) and
   timestamps to the Supabase `public.rssl_customer_surveys` table.
   Translations never alter the database schema or reporting calculations.
5. A confirmation screen distinguishes server receipt from locally queued data.
6. The next customer starts in English after Finish, or on automatic reset.
   An in-progress form resets after **120 seconds** without interaction;
   the confirmation screen resets after **9 seconds**.

## Galaxy Tab A11+ installation (landscape)

The survey is tuned for the **Samsung Galaxy Tab A11+ Wi-Fi 128GB** in
**landscape** (wide-screen) orientation:
- Four columns of language-selection tiles (12 languages across three rows).
- Three columns of large answer buttons in landscape so even the longest
  question remains compact without tiny tap targets.
- Compressed but readable header/logo and spacing at typical 16:10 tablet
  viewport sizes, including shorter browser viewports.
- Portrait styles remain as a graceful fallback, not the intended kiosk use.
- The web-app manifest now asks for `landscape` when launched as an
  installed standalone web app. Regular browser tabs may ignore this hint.

For a fixed wall-mounted kiosk, rotate the Galaxy tablet to **landscape** and
turn **Auto rotate off** in Android Quick Settings to keep that orientation.
Open https://www.reservoirlaundry.com.au/survey/ in Chrome, or install the
site to the home screen as a standalone web app. If a kiosk app is used,
configure it to open this exact URL, show the page in immersive/full-screen,
and prevent untrusted users from exiting.

Screen readability can vary with Android display zoom, font scaling and
browser toolbar visibility. Test the shortest/longest translated question
on the actual hardware before leaving the kiosk unattended.

## Acquisition Survey V2 — LIVE (18 November 2026)

The live survey uses the conditional five-question design in all 12 languages.
The launch followed a read-only Supabase schema check, anon INSERT grant,
and successful real database tests for both V2 branches **and a legacy V1 row**.
All synthetic test records were confirmed removed; anonymous SELECT was blocked.

- **Every customer:** first/repeat, initial discovery (including accommodation
  hosts/hotels and Apple Maps) and Google use today.
- **First-time or unknown:** principal reason for choosing the laundry and
  nearby resident/worker versus hotel/Airbnb guest/visitor.
- **Returning:** original experience and improvement questions.
- **Data:** five additive nullable columns (`choice_reason`, `customer_context`,
  `discovery_detail`, `survey_language`, `survey_version`).
- Accommodation referrals and Apple Maps still save legacy
  `discovery_source='other'` plus a detailed `discovery_detail` code;
  historical source comparisons remain valid.
- Old queued submissions with no V2 fields remain accepted.

## When the internet is down
- A previously loaded survey can reopen via the service-worker cache.
- Finished responses are saved to this tablet's local storage and retried every
  30 seconds while online, or when internet access returns.
- **Do not clear the tablet's browser site data/cache while submissions are pending.**
  Pending entries would be lost.
- The top-right status indicates pending submissions, not a live Supabase health check.
- If a response says *Upload not yet confirmed*, check the tablet internet access.
  No old unsent entries are silently discarded.

## Survey storage

The 67 Res Supabase project stores submissions in `public.rssl_customer_surveys` and the notification timestamp in `public.rssl_survey_notify_state`. The tablet submits only through the `rssl-submit` function. Row-level security is enabled and browser roles have no direct table privileges. The kiosk ID is public and gives no database access. Keep all database keys out of these files.

Reload the online kiosk without clearing its site data. The service worker retains the submission queue and redirects submissions from older open pages. Submission IDs prevent double-counting on retries. The earlier SQL files describe the previous project. Do not grant anonymous access on the new project.

## Continuous testing
The GitHub workflow `RSSL Survey Quality Checks` runs when survey/report code
changes. It uses only built-in Node and Python libraries:
- `node survey/test_kiosk.js` — 12 translation sets; kiosk flow; English data
  codes; offline retries; duplicate and error handling; reset
- `node survey/test_sw.js` — offline boot/cache migration/homepage isolation
- `python -m unittest discover -s scripts -p 'test_rssl_weekly_report.py' -v`
  — 8 tests for reporting calculations, Sydney time boundaries, Supabase auth
  request and mocked Gmail SMTP composition

## Weekly email

[Google Apps Script setup](GMAIL_APPS_SCRIPT_SETUP.md) covers the private Monday report and the verification function that sends no email. The GitHub report is a manual preview. Its existing Actions secret slot `RSSL_SUPABASE_SECRET_KEY` now accepts only a scoped report token. For local use set `RSSL_REPORT_TOKEN`. Never supply a project administrator key.
