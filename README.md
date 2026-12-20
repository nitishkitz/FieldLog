# FieldLog

[Watch the 16-second walkthrough](FieldLog.mp4) · Offline photo attachment, reconnect, reload and simulated failure recovery.

<img src="docs/list.png" width="29%" alt="Visit list"> <img src="docs/form.png" width="29%" alt="Log a visit"> <img src="docs/home.png" width="29%" alt="Start of day">

Log shop visits in low-signal areas. The two screens share one local store. The list shows today's visits in device time, newest first. Pending work from earlier days continues to sync.

## Run

Use Node 22 LTS with npm. From the repository root, run `npm ci && npm run web` for the browser demo. For Android or iOS use `npm ci && npm start` with an Expo SDK 54 compatible client. Press a for an Android emulator or i for an iOS simulator on macOS.

## Try it

1. Open the app and switch off connectivity. Enter a shop and choose an outcome. A note is optional.
2. Save and look for Saved offline. Restore connectivity and watch the status change. Reopen the app to verify persistence. The web build requires the dev server to load the page.
3. Tap the sliders beside Online, choose Simulate sync failure and log another visit. Open the sliders again and choose Restore sync to retry immediately.
4. Attach a shop image using Camera or Gallery. Tap the thumbnail in the list to inspect it after a reload. On the web, camera behavior depends on the browser and may open a file picker.

## How it works

App.js only closes the form after AsyncStorage confirms the write. The visit doubles as a queue entry. queue.js serializes writes while leaving the form usable during uploads. One worker handles retries while the app runs. Failures persist a deadline starting at five seconds and doubling up to a minute. The manual retry skips that wait.

The fake endpoint writes a local receipt keyed by visit ID. If the app stops after delivery but before updating the status, replay overwrites that receipt. Synced means the stub acknowledged the visit. No data leaves the device.

## Checks and limits

Run `npm test` for offline recovery, retry timing, concurrent saves and storage failure. The demo uses one JSON list to keep the workflow easy to inspect. With more time I would move visits into SQLite with an index on the retry deadline to avoid rewriting the entire history. Native photos are copied into app documents. The browser demo uses resized JPEG data in local storage, so storage quotas limit photo volume. The stub records attachment presence without copying image bytes. Sync resumes on launch and runs in the foreground.

Design references: [Android offline-first guide](https://developer.android.com/topic/architecture/data-layer/offline-first) and [Flutter persistence patterns](https://docs.flutter.dev/cookbook/persistence/sqlite).

## Verification

Five Node tests passed, including photo reference recovery after failure. Expo exported Android, iOS and web bundles. The recording shows Chromium at a 390 × 844 viewport. The demo uses a sample illustration as the gallery file. Chromium checks also covered photo removal at 320, 360 and 430 pixels wide. Native permission prompts, camera capture and device storage still need hardware verification.

## Interaction design

The summary counts local saves separately from pending deliveries. A failed upload keeps its place in the list so the agent can continue the route. The status text remains readable without color, and the short entrance transition respects reduced motion. The street scene and logomark are original SVG artwork. Manrope ships with the app. Lucide provides interface icons.
