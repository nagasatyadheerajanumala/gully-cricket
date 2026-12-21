# Gully Cricket

[Open match chat](https://nagasatyadheerajanumala.github.io/gully-cricket/) · [Privacy](https://nagasatyadheerajanumala.github.io/gully-cricket/privacy.html)

A free, ad-free cricket community built for fun. No sponsorship placements, subscriptions, wagers, ad trackers or paid features.

## Watch together

Open your usual broadcast and click the extension icon, or open the site on a phone. Choose the same team pair and stand as your friends. Order doesn't matter. Use a nickname. If the chat is ahead of the stream, set an incoming delay of up to two minutes. This is a manual time offset and spoilers can still happen.

The extension uses only Chrome's sidePanel permission. It works beside a standard browser tab and has no access to streaming content. Exit fullscreen to see the panel. This independent project has no broadcaster affiliation.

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

The free database has usage limits. This pilot loads the newest 100 messages in each persistent team-pair stand. Concurrent fixtures between the same teams share a room. The delay can miss older posts in very busy rooms. Nicknames are not verified or unique. Anonymous accounts can be replaced, so rate limits and bans are best effort.

Administrators should check the Firestore reports collection group during matches. Review the parent message, remove abusive posts and add a bans document keyed by the offending uid to deny future requests. Delete related reports separately when resolving them. No automated moderation or retention job runs. Review usage and remove stale records before expanding beyond a small pilot.

## Bring a friend

Use **Invite fans** to send the stand link or scan its QR code. The recipient can check the room and set a delay before joining. Links contain only the two teams and the stand. Every room is public.

Choose **Call it** before typing a prediction. Once posted, choose **Share my call** to save a card with the original post time and an invite. These are fan opinions. Gully does not verify match outcomes or award money. Cards are available from the newest 100 posts while using the same guest account.

The QR encoder runs on the device. QR Code Generator for JavaScript is copyright © 2009 Kazuhiko Arase and distributed under the [MIT license](https://opensource.org/license/mit/).
