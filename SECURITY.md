# Security and release boundaries

Use the emulator build for contributions. Run `npm ci` and `npm run build` and load `preview/` in Chrome. This build ignores production configuration. It uses the demo project and localhost for Firebase. External links still open their real destinations. Never enter real passwords in an emulator.

## Release builds

Copy `firebase-web.example.json` to the ignored `firebase-web.json` or set `GULLY_WEB_CONFIG` to a file outside this repository. Supply only the three Web app fields for your own project. Run `npm run build:release` to generate the unpacked extension in `dist/`, a fresh `gully-cricket.zip` and a web bundle in `web-build/`. No deployment is performed. Review the public invite URL in src/share.js before hosting a fork.

The published Pages snapshot lives under docs on main. A release maintainer must explicitly promote reviewed web assets from web-build into docs for a Pages release. Keep feature commits independent of that snapshot.

## Private material

Web app identifiers are visible in distributed JavaScript. The ignored file prevents collaborators from accidentally using a shared project. Follow [Firebase’s key guidance](https://firebase.google.com/docs/projects/api-keys), review API restrictions, enforce Firestore rules and monitor quotas. Never put Admin credentials, vendor keys, account exports or user messages in a client bundle, commit, issue, screenshot or public CI log. The trusted score publisher reads credentials outside the repository. Use synthetic examples for contributions.

For suspected exposure, contact the maintainer privately, revoke affected private credentials and review access records. Do not include credentials or personal data in a report. Removing a file from the current branch does not remove earlier copies.
