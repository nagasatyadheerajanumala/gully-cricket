# Gully Cricket

[Open match chat](https://nagasatyadheerajanumala.github.io/gully-cricket/) · [Privacy](https://nagasatyadheerajanumala.github.io/gully-cricket/privacy.html)

A free, ad-free cricket community built for fun. No sponsorship placements, subscriptions, wagers, ad trackers or paid features.

[Play the fictional IND–SL final over](https://nagasatyadheerajanumala.github.io/gully-cricket/#demo) · [Join the public IND–SL Banter stand](https://nagasatyadheerajanumala.github.io/gully-cricket/#IND-SL-banter)

## Matchday

The preview runs a scripted six-ball chase with simulated fans and no database writes. Pause, skip to the next delivery or replay. Opt in to locally synthesized crowd sound. The score and automatic ending exist only in the demo.

In real rooms, tap a heart to cheer one post per guest identity. Battle ranks recent lines. Tap a fan’s short ID for career cheers and star them on this device. The short ID is a recognition aid, not proof of identity. Use a shared public crew name and recent rooms to meet again. Nine language stands are available alongside Global, Banter and Analysis. No automatic translation.

Receipts shows recent predictions independently of the main chat window. Recap creates an on-demand personal card from your recent activity seen in the stand. Rooms persist across fixtures. Scores and results are not tracked in public chat. Use a fixture-specific crew name if you want to separate games.

## Watch together

Open your usual broadcast and click the extension icon, or open the site on a phone. Choose the same team pair and stand as your friends. Order doesn't matter. Use a nickname. If the chat is ahead of the stream, set an incoming delay of up to two minutes. This is a manual time offset and spoilers can still happen.

On desktop web, open Willow and use Pop out chat for a compact companion window. The extension uses Chrome sidePanel and scripting. Choose Sync Willow in a live stand to request optional access only to willow.tv and www.willow.tv. The extension samples the main video element on the selected tab locally. It estimates lag from the end of the seekable window, adds your manual delay, and holds other fans’ posts while paused or buffering. It cannot measure the broadcaster’s upstream latency, detect a delivery or read a cross-origin embedded player. Stop sync to return to manual timing. Exit fullscreen to see the panel. This independent project has no broadcaster affiliation.

## Install and test

Chrome 116 or newer. Download the release ZIP, extract it and select the extracted directory with **Load unpacked** in developer mode at chrome://extensions. Alternatively run npm ci and npm run build, then load dist.

Use Node 24, Java 21+, Firebase CLI and Playwright Chromium for local development.

```sh
npm ci
npx playwright install chromium
node build.cjs --local
firebase emulators:exec --only auth,firestore --project demo-gully "npm test"
```

The preview build only contacts local emulators. Never upload preview. Production builds generate docs for GitHub Pages and gully-cricket.zip for Chrome. firebase-web.json contains public client configuration. Keep administrative credentials out of this repository.

## Pilot limits and moderation

The free database has usage limits. This pilot loads the newest 100 messages in each persistent team-pair stand and up to 100 calls. Concurrent fixtures between the same teams share a room. The delay can miss older posts in very busy rooms. Nicknames are not verified or unique. Anonymous accounts can be replaced, so rate limits and bans are best effort.

Administrators should check the Firestore reports collection group during matches. Review the parent message, remove abusive posts and add a bans document keyed by the offending uid to deny future requests. Delete related reports separately when resolving them. No automated moderation or retention job runs. Review usage and remove stale records before expanding beyond a small pilot.

## Bring a friend

Use **Invite fans** to send the stand link or scan its QR code. The recipient can check the room and set a delay before joining. Links contain only the two teams, the stand and any public crew name. Every room is public.

Choose **Call it** before typing a prediction. Once posted, choose **Share my call** to save a card with the original post time and an invite. These are fan opinions. Gully does not verify match outcomes or award money. Cards are available from recent messages and archived calls while using the same guest account.

The QR encoder runs on the device. QR Code Generator for JavaScript is copyright © 2009 Kazuhiko Arase and distributed under the [MIT license](https://opensource.org/license/mit/).
