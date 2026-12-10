# Elsewhere v0.1 — The Clearing

A tiny, hand-illustrated woodland PWA. Built with HTML, CSS, vanilla JavaScript, SVG and IndexedDB. Designed for GitHub Pages and offline use.

## Run locally

The app uses JavaScript modules and a service worker, so serve it over HTTP rather than opening `index.html` directly.

From the folder containing `index.html`:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

## Publish with GitHub Pages

1. Create a GitHub repository named `elsewhere`.
2. Upload the contents of this folder to the repository root (not the containing folder).
3. In repository Settings → Pages, choose **Deploy from a branch**.
4. Select `main` and `/ (root)`, then save.
5. Wait for the Pages deployment to finish.
6. Open the published URL over HTTPS.

The app uses relative paths so it can run from a GitHub Pages project URL.

## Install

On Android Chrome, open the published HTTPS URL, use the browser menu and choose **Install app** or **Add to Home screen**.

## Included in v0.1

- Original layered SVG woodland scene.
- Click/tap interactions for the tree, pond, mushrooms, flowers, log, stone, companion and butterfly.
- Six first discoveries and a local field journal.
- Four selectable seasonal colour treatments.
- Local save using IndexedDB, with a LocalStorage fallback.
- JSON save export and reset.
- PWA manifest and service worker.

## Notes

- The Google Fonts import is optional. The app falls back to system fonts if offline or unavailable.
- The first offline visit requires one successful online load so the service worker can cache the app shell.
- Browser storage is local to the browser/device. Export a backup before clearing site data.
- This is an initial playable foundation. The scene and character art are original hand-authored SVG, intended to be refined and expanded.
