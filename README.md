# Gully Cricket

**Can you explain a chase without spoiling the next delivery?** Gully pairs a Chrome side panel with a cricket analyst, personal highlight recaps and fan chat.

[**Try Chase Lab**](https://nagasatyadheerajanumala.github.io/gully-cricket/lab.html) · [Open Gully](https://nagasatyadheerajanumala.github.io/gully-cricket/) · [Download Chrome extension](https://github.com/nagasatyadheerajanumala/gully-cricket/releases/latest/download/gully-cricket.zip) · [Model evaluation](CHASE.md)

**30 off 30. Six wickets in hand.** Change the next over in the 2024 final, then advance the actual replay. A local logistic model trained on 184 earlier matches updates the chase estimate. On 31 later matches it scored 0.144 Brier versus 0.255 for a constant forecast. [See assumptions and limitations](CHASE.md).

[![Interactive Chase Lab with South Africa needing 30 off 30 in Barbados](showcase/chase-lab.png)](https://nagasatyadheerajanumala.github.io/gully-cricket/lab.html)

**Follow the engineering decisions** · [Replay state](src/analyst/engine.js) → [question routing](src/analyst/query.js) → [validated local AI selections](src/analyst/local.js) → [browser checks](tests/panel.test.cjs). The forecast runs without a language model or an account.

<p>
  <img src="showcase/watch.png" width="30%" alt="Choose teams and delay in Watch">
  <img src="showcase/stand.png" width="35%" alt="Simulated final-over chat with predictions and reactions">
  <img src="showcase/history.png" width="30%" alt="Kohli against Rabada before the 2024 final">
</p>

## Settle a debate in the stand

Open **Duels** while chatting, search for Kohli, choose Rabada and filter to **Before 2024 final**. In the indexed matches Kohli had scored 15 off 16 against Rabada. Use **Insert stats into draft** to add the numbers to your message. Edit it and press Send when ready.

**Analyst → Head to head** also works offline. Explore 242 India men's T20Is through September 26, 2025 by phase or match. The separate explorer includes later results by default. Built-in replay comparisons automatically exclude match day and everything after it. [Coverage, attribution and rebuild guide](src/history/README.md).

[Walk through the analyst](ANALYST.md) · [Read the model card](MODEL_CARD.md) · [Host a competition](operator/README.md) · [Contribute a sport](CONTRIBUTING.md)

## Watching in Chrome

Open Gully from the Chrome toolbar beside your broadcast. **Watch** puts the room picker first. **Find teams on Willow** uses optional Willow access to suggest two teams from the current page title or first heading. Confirm the pairing before joining. It does not identify the tournament or distinguish simultaneous fixtures. Choose a crew name to separate rooms.

- **Hold chat** hides the feed until you resume. New messages still arrive. **Focus** keeps the chat and composer visible with fewer controls. Unsent drafts are remembered in panel memory by account and stand.
- **Chase** is a manual next-ball calculator. Enter runs required and legal balls left. Each tap consumes one legal ball. Use Undo or edit the equation for extras. No results are posted.
- Press **/** to focus the composer or **End** to catch up while focus is in the chat panel outside an input.
- On the supported YouTube replay, **Rewatch moment** seeks to seven seconds before the latest edited checkpoint. **Insights** toggles a computed match fact. The replay and public rooms are separate.

## Start with the final over

Open **Ask Gully** in the lobby and choose **Final over**. Ask how the chase changed, compare a dot with a boundary, or open **My recap** to catch up from a bookmark. The same panel can follow the supported YouTube replay. This demo uses a real scorecard and original simulated fans.

### Explore a different match

Switch to **2024 final · IND v SA**. Select **Chase** to reach the end of India’s innings. Ask “Kohli vs Rabada”, inspect **Duels**, or click an over to see its delivery sequence. Advance through the chase one ball at a time, then choose **My recap → Save PNG** for a shareable match card.

**Import T20** opens a supported Cricsheet JSON file locally. [See the accepted format and limitations](ANALYST.md#scorebook-mode). Neither the 2024 final nor imported matches require YouTube or a Firebase account.

| Feature | Engineering approach |
| --- | --- |
| [Ask Gully](src/analyst/local.js) | Optional on-device language model selects computed evidence. Citations point to a delivery or replay checkpoint. |
| [Personal recaps](src/analyst/engine.js) | Device-local bookmarks, team and player preferences, three or six ranked moments and [PNG export](src/analyst/card.js). |
| [Multilingual banter](src/translate.js) | Choose a source and target language under Catch up & translate, then translate a visible post on demand. |
| [Live competitions](operator/publish.mjs) | A separate trusted publisher scores immutable team entries from authorized cumulative snapshots. No live feed is connected. |
| [Sports formats](src/sports/formats.js) | Cricket, football and basketball scoring. Football and basketball practice rosters are fictional. Video synchronization remains cricket-specific. |

## Three engineering decisions

| Fan problem | Implementation | Trade-off |
| --- | --- | --- |
| Chat spoils a delayed broadcast | Filter messages before local classification. Replay cues use video time. | Manual delays still depend on the viewer. Highlight timestamps are approximate. |
| Someone copies a familiar nickname | Claim a lowercase handle and account profile atomically. Firestore checks badges on each new member post. | Guest names stay editable. A handle identifies an account, not a real-world identity. |
| A leaderboard can be manipulated in the browser | Recalculate the combined XI’s score in Firestore rules, using a fixed public scorecard. | Each new hosted fixture needs new authoritative data. |

## Fan club

**Fan profile** offers email sign-in, guest account upgrade, password recovery, team support, a favourite player and a tag. New member messages carry a snapshot of these badges. Hosting requires enabling Email/Password alongside Anonymous in Firebase Auth and deploying the matching rules to your own project.

**Pick your XI** uses 22 players from India v Sri Lanka in Dubai. Pick 11 across both sides, double one captain’s points and see how a different captain would have changed your total. One run earns one point, a bowling wicket earns 25, and catches and stumpings earn eight each. Regulation innings only. Draft locally or publish one locked entry per account. The board shows up to 50 entries with shared ranks for ties. It is a historical challenge with known results, free of financial stakes.

**Catch up** groups questions, tactics, reactions and predictions locally. The [classifier](src/lens.js) selects actual chat excerpts. The [evaluation harness](tools/evaluate.mjs) reports coverage separately from classification accuracy.

```mermaid
flowchart LR
  A[YouTube clock] --> B[Local replay cues]
  B --> C[Simulated crowd]
  D[Firestore chat] --> E[Mute and spoiler filters]
  E --> F[Local topic classifier]
  E --> G[Public room view]
  H[Scorecard] --> I[Local XI breakdown]
  I --> J[Firestore rules]
  J --> K[Top 50]
```

The [scorecard importer](tools/scorecard.mjs) uses Cricsheet match 1496937 JSON in the original team order. Rebuild player facts with `node tools/scorecard.mjs 1496937.json > src/sports/dubai.json`. Review scoring constants in the rules when changing data. Player statistics and replay snapshots are adaptations of [Cricsheet](https://cricsheet.org/) data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [MIT license](LICENSE) covers original software. Third-party data and dependencies retain their own licenses.

## Published version

[Open match chat](https://nagasatyadheerajanumala.github.io/gully-cricket/) · [Privacy](https://nagasatyadheerajanumala.github.io/gully-cricket/privacy.html)

A free, ad-free cricket community built for fun. No sponsorship placements, subscriptions, wagers, ad trackers or paid features.

[Play the fictional IND–SL final over](https://nagasatyadheerajanumala.github.io/gully-cricket/#demo) · [Join the public IND–SL Banter stand](https://nagasatyadheerajanumala.github.io/gully-cricket/#IND-SL-banter)

## YouTube replay

Load the unpacked extension, open [the ACC highlights directly](https://www.youtube.com/watch?v=zryGpo3FQZY&t=1030s) and click Gully in Extensions. Refresh once if arriving via in-site navigation. Press T in the player for theater mode. Lobby exits the simulation. Select Back to the YouTube replay in Watch to return while the supported video is active.

This one video has original scripted crowd exchanges keyed to approximate moments in the edit. Scores are snapshots for selected deliveries, not continuous live scoring. Selected and reformatted from [Cricsheet](https://cricsheet.org/) match 1496937 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No footage is included. The tiny blank test fixture was created with `ffmpeg -f lavfi -i color=size=16x16:rate=1/433 -frames:v 5 -c:v libvpx tests/clock.webm`.

## Matchday

The preview runs a scripted six-ball chase with simulated fans and no database writes. Pause, skip to the next delivery or replay. Opt in to locally synthesized crowd sound. The score and automatic ending exist only in the demo.

In real rooms, tap a heart to cheer one post per guest identity. Battle ranks recent lines. Tap a fan’s short ID for career cheers and star them on this device. The short ID is a recognition aid, not proof of identity. Use a shared public crew name and recent rooms to meet again. Nine language stands are available alongside Global, Banter and Analysis. No automatic translation.

Receipts shows recent predictions independently of the main chat window. Recap creates an on-demand personal card from your recent activity seen in the stand. Rooms persist across fixtures. Scores and results are not tracked in public chat. Use a fixture-specific crew name if you want to separate games.

## Watch together

Open your usual broadcast and click the extension icon, or open the site on a phone. Choose the same team pair and stand as your friends. Order doesn't matter. Use a nickname. If the chat is ahead of the stream, set an incoming delay of up to two minutes. This is a manual time offset and spoilers can still happen.

On desktop web, open Willow and use Pop out chat for a compact companion window. The extension uses Chrome sidePanel and scripting. Choose Sync Willow in a live stand to request optional access only to willow.tv and www.willow.tv. The extension samples the main video element on the selected tab locally. It estimates lag from the end of the seekable window, adds your manual delay, and holds other fans’ posts while paused or buffering. It cannot measure the broadcaster’s upstream latency, detect a delivery or read a cross-origin embedded player. Stop sync to return to manual timing. Exit fullscreen to see the panel. This independent project has no broadcaster affiliation.

## Install and test

Chrome 116 or newer. Download the release ZIP, extract it and select the extracted directory with **Load unpacked** in developer mode at chrome://extensions. For this branch, run npm ci and npm run build, then load preview.

Use Node 24, Java 21+, Firebase CLI and Playwright Chromium for local development.

```sh
npm ci
npx playwright install chromium
npm run verify
```

For a quick offline check, run `npm run test:unit` after installing dependencies. The full [verification workflow template](tools/verify.yml) also exercises the unpacked extension, fan registration, room isolation, score integrity and contest deadlines. Permission errors are expected in tests that attempt forbidden writes. Set `GULLY_CAPTURE` to a directory to save panel screenshots during verification.

The default build uses Firebase emulators. Never distribute preview. [Release configuration and security](SECURITY.md) explains how to build for your own project without publishing credentials or replacing the live Pages snapshot.

## Pilot limits and moderation

The free database has usage limits. This pilot loads the newest 100 messages in each persistent team-pair stand and up to 100 calls. Concurrent fixtures between the same teams share a room. The delay can miss older posts in very busy rooms. Guest nicknames are not verified or unique. Anonymous accounts can be replaced, so rate limits and bans are best effort.

Administrators should check the Firestore reports collection group during matches. Review the parent message, remove abusive posts and add a bans document keyed by the offending uid to deny future requests. Delete related reports separately when resolving them. No automated moderation or retention job runs. Review usage and remove stale records before expanding beyond a small pilot.

## Bring a friend

Use **Invite fans** to send the stand link or scan its QR code. The recipient can check the room and set a delay before joining. Links contain only the two teams, the stand and any public crew name. Every room is public.

Choose **Call it** before typing a prediction. Once posted, choose **Share my call** to save a card with the original post time and an invite. These are fan opinions. Gully does not verify match outcomes or award money. Cards are available from recent messages and archived calls while using the same guest account.

The QR encoder runs on the device. QR Code Generator for JavaScript is copyright © 2009 Kazuhiko Arase and distributed under the [MIT license](https://opensource.org/license/mit/).
