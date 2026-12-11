# Antigravity Android Launcher (PWA)

A lightweight, zero-dependency Progressive Web App (PWA) you can install onto your Android (or iPhone) home screen to launch Google Antigravity in one tap.

## Features

- **Installable Android App**: Includes `manifest.json`, adaptive maskable icons, offline Service Worker caching (`sw.js`), and native Chrome `beforeinstallprompt` install support.
- **Instant Auto-Launch Mode**: Optionally jump straight into `antigravity.google` whenever you tap the home screen icon (with a 1.4-second Cancel bar so you can always adjust settings).
- **Android Long-Press App Shortcuts**: Hold the icon on your Android home screen to jump directly to **Launch**, **Docs**, or **Settings**.
- **Custom Shortcuts & Default URL**: Change your default destination URL or save your own project links locally.
- **Adaptive Light & Dark Theme**: Matches your Android system theme or lets you pick Light / Dark manually.

## How to Install on Android

PWAs require HTTPS to install via Chrome on Android. Deploy this folder to any free static host in ~30 seconds:

1. **Netlify Drop**: Drag and drop the `antigravity-launcher/` folder onto [app.netlify.com/drop](https://app.netlify.com/drop) to get an instant `https://...` link.
2. **GitHub Pages / Vercel / Cloudflare Pages**: Push this folder to a repository and enable static hosting.

Then on your Android phone:
1. Open your deployed `https://...` URL in **Google Chrome**.
2. Tap **Install App on Android** (or tap Chrome's `⋮` menu → **Add to Home screen** → **Install**).
3. Tap the new **Antigravity** icon on your home screen.
