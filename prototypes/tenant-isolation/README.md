# Local tenant isolation proof of concept

**Not production rules.** This prototype is intentionally outside the live app's `firebase.json`, `firestore.rules`, and deployment paths. It uses only synthetic records in the local demo project and does not enable sign-up, publication or tenant hosting on the live site.

## Run the proof of concept

Prerequisites: Node 24 or 26, npm, Java 25 or later. The pinned Firebase CLI downloads a Firestore emulator on first run. No Firebase account, login, project credentials or paid service are needed.

```sh
cd prototypes/tenant-isolation
npm ci --ignore-scripts
npm test
```

The command starts Firestore on `127.0.0.1:8089`, runs tests with fixed synthetic identities and stops the emulator. The tests refuse any other emulator address; the CLI uses a fixed `demo-` project. Never run `firebase deploy` from this directory. Tests temporarily load the repository's existing rules to exercise its current About-document access and confirm that the new prototype paths are not currently deployable, then load the isolated prototype rules.

## Data boundaries and behavior

The existing portfolio uses globally readable content (`portfolio`, `skills`, `projects`, `experience`, `education`, `achievements`, `socialLinks`) and existing admin-controlled writes. This is appropriate to the current personal site but does not isolate independent owners. No change is made to those collections, existing admin auth, public content, API, or production rules.

- `workspaces/{owner}/drafts/profile`: singleton owner-private document with `ownerUid`, `name`, `headline`, `summary`, `privateNotes`, `revision`, `updatedAt`.
- `publishedProfiles/{owner}`: synthetic public projection containing only `ownerUid`, `name`, `headline`, `summary`, `revision`, `publishedAt`. A direct lookup is permitted; listing is denied. Only the owner can write a projection matching their draft using strict allowed keys and server timestamps.
- Saving a draft does not change a snapshot. Every draft mutation advances its revision exactly once. Stale draft writes and stale review approvals fail. Publication is an explicit separate write matching the draft revision; republishing copies the new approved fields. Unpublishing deletes the snapshot but preserves the draft. A draft cannot be deleted while its snapshot remains; deletion of both can be atomic.
- All other paths and access are denied by default. Tests cover ownership boundaries, guest access, field/type/size validation on writes, role injection, snapshot projection, independent unpublication, and the current app's access pattern.

## Local application service

`workspace.mjs` implements first-save onboarding (revision 0), transactional private
draft save, allowlisted preview, revision-matched publish, guest read and
revision-checked unpublish. It refuses a non-demo project or emulator address.
The integration test exercises these application calls with two synthetic owners.
No production route or UI calls this module; real authentication and explicit
review confirmation UI, opaque slugs and cache invalidation remain release gates.

## Limits before considering production

This is a small rules prototype, **not** a complete hosted portfolio service or proof of perfect security. The synthetic public lookup uses a UID as an identifier; production needs separately authorized, opaque public slugs, collision handling and ownership mapping, rather than exposing auth UIDs. Free-form public text can still itself contain sensitive information; a narrow schema cannot replace explicit preview and consent, PII review, and escaping/rendering checks. The prototype does not model full résumé data, assets/storage, imports, AI data handling, billing/quotas, auth signup, deletion retention, indexes, cache/CDN invalidation, or migration. A previously fetched or indexed public copy cannot be recalled by unpublishing. Server/Admin SDK operations bypass Firestore Security Rules and require their own authorization tests. Emulator tests do not prove the live project's configuration or browser UX; no real account or user data is used. Before deploying, expand the schema, implement browser review/publish UX and secure server contracts, test actual multi-user flows and production staging with separate test infrastructure, review rules independently, and obtain explicit release approval.

Official references: [Firestore Security Rules unit testing](https://firebase.google.com/docs/firestore/security/test-rules-emulator), [demo-project emulator isolation](https://firebase.google.com/docs/emulator-suite/connect_firestore), and [Rules access control](https://firebase.google.com/docs/firestore/security/rules-conditions).
