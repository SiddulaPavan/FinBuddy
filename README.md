# FinBuddy

FinBuddy is an installable, offline-capable personal finance PWA. It keeps transaction, budget, savings-goal, learning and preference data in the current browser's local storage; it does not connect to a bank or send records to a server.

## Run locally

```sh
npm ci
npm run dev
```

Create a production build with `npm run build`. Vite writes the static site to `dist`.

## Publish on GitHub Pages

The GitHub Actions workflow builds the app on pushes to `main` and deploys `dist` to GitHub Pages. In the repository's **Settings → Pages**, choose **GitHub Actions** as the build and deployment source. The Vite base path is configured for the `SiddulaPavan/FinBuddy` project site.

After the first successful deployment, open the Pages URL once while online. The service worker caches the app shell and production assets for later offline use. Browser notifications require permission and can run only while the app is open; local reminder preferences remain on the device.
