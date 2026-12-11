# Elsewhere v0.4

A tiny, hand-drawn woodland you can visit for two minutes. Silent, offline-capable, and it asks you to go and rest afterwards.

Built with HTML, CSS, vanilla JavaScript (ES modules), SVG and IndexedDB. No build step, no external services, no fonts or audio to download.

## Publish with GitHub Pages

1. Create a repository (for example `elsewhere`).
2. Upload the **contents** of this folder to the repository root, so `index.html` sits at the top level (not inside another folder).
3. Go to **Settings -> Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. Wait a minute, then open the HTTPS address GitHub shows.
5. On your phone, open that address once while online, then use the browser menu -> **Install app** / **Add to Home screen**.

All paths are relative, so it works from a project URL such as `https://you.github.io/elsewhere/`.

## Updating an existing install

The service worker cache is now named `elsewhere-v04`, so the new version replaces v0.3 automatically. If your phone still shows the old landscape layout, close the app completely and open it again (or clear site data once).

## Run locally

```bash
python -m http.server 8000
```
Then open `http://localhost:8000` (service workers need http, not `file://`).

## How a visit works

- A visit lasts **two minutes**, measured from a saved timestamp, so refreshing, closing or backgrounding the app does not pause or reset it.
- During the last 30 seconds the world grows sleepy: the light dims, stars appear, animations slow and Mothling yawns.
- When time is up you pick a **15 minute, 30 minute or 1 hour** nap. The wake time is saved, so reopening the app during the nap shows the sleeping screen.
- After the nap, **hold the button for three seconds** to wake the world. A new two-minute visit begins.
- During a nap, **Wake it a little early** skips the wait. You still hold the button for three seconds to wake the world.
- "Export my world" and "Import my world" back up and restore discoveries. Importing keeps this device's visit and nap timers.
- "Start over" in the journal only clears discoveries. It does not touch the visit or nap timestamps.

## Files

- `index.html` - portrait SVG world, message strip, sleeping screen, dialogs
- `css/main.css` - layout, seasons, ambient motion, sleeping screen
- `js/app.js` - startup, interactions, message area, journal, settings
- `js/visit.js` - two-minute visit, nap choice, hold-to-wake
- `js/fx.js` - particles and object reactions (visual only)
- `js/data/discoveries.js` - discoveries, object text, written sound effects
- `js/storage.js`, `js/core/events.js` - saving and a tiny event bus
- `sw.js`, `manifest.json` - offline support and install

## Notes

- Elsewhere has no audio of any kind. Sound effects like "plink!" are written words only.
- The timers rely on the device clock. Changing the clock can shorten or lengthen a nap, because there is no server to check against.
- Progress lives in this browser only. Use "Export my world" in the journal for a backup.
