# FieldLog

[Watch the 18-second walkthrough](FieldLog.mp4) · Offline save, reconnect, reload and simulated failure recovery.

Log shop visits in low-signal areas. The two screens share one local store. The list shows today's visits in device time, newest first. Pending work from earlier days continues to sync.

## Run

Use Node 22 LTS with npm. From the repository root, run `npm ci && npm run web` for the browser demo. For Android or iOS use `npm ci && npm start` with an Expo SDK 54 compatible client. Press a for an Android emulator or i for an iOS simulator on macOS.

## Try it

1. Open the app and switch off connectivity. Enter a shop and choose an outcome. A note is optional.
2. Save and look for Saved offline. Restore connectivity and watch the status change. Reopen the app to verify persistence. The web build requires the dev server to load the page.
3. Choose Simulate sync failure and log another visit. Restore sync to retry immediately.

## How it works

App.js only closes the form after AsyncStorage confirms the write. The visit doubles as a queue entry. queue.js serializes writes while leaving the form usable during uploads. One worker handles retries while the app runs. Failures persist a deadline starting at five seconds and doubling up to a minute. The manual retry skips that wait.

The fake endpoint writes a local receipt keyed by visit ID. If the app stops after delivery but before updating the status, replay overwrites that receipt. Synced means the stub acknowledged the visit. No data leaves the device.

## Checks and limits

Run `npm test` for offline recovery, retry timing, concurrent saves and storage failure. The demo uses one JSON list to keep the workflow easy to inspect. With more time I would move visits into SQLite with an index on the retry deadline to avoid rewriting the entire history. No photo capture or background worker is included.

Design references: [Android offline-first guide](https://developer.android.com/topic/architecture/data-layer/offline-first) and [Flutter persistence patterns](https://docs.flutter.dev/cookbook/persistence/sqlite).

## Verification

Four Node tests passed. Expo exported Android, iOS and web bundles. The recording shows Chromium at a 390 × 844 viewport. Native device behavior remains unverified.

## Interaction design

The summary counts local saves separately from pending deliveries. A failed upload keeps its place in the list so the agent can continue the route. The status text remains readable without color, and the short entrance transition respects reduced motion. The storefront is original SVG artwork.
