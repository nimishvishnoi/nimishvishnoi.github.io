# Portfolio platform standards and staged implementation

Status: proposed architecture and acceptance plan; no production migration or
promotion is authorized by this document. Keep the existing personal portfolio
working throughout. Do not mark a phase complete until its evidence is recorded
against a tested commit.

## 1. Baseline and source boundaries

The current site is a static React/Vite build on GitHub Pages, with Firestore
for admin-editable portfolio content, RTDB for contact messages, and a
Cloudflare Worker that serves the portfolio assistant. Current content loading
prefers live Firestore, then bundled `src/data/site-content.json`, then TS
fallbacks (see `src/services/content.ts`). The current rules make the existing
portfolio collections public and use a global `admins/{uid}` authorization
check. The Worker Markdown, static résumé, SEO/structured metadata and
`public/llms.txt` may have different refresh paths. This is a **single-owner
public-content model**, not proven multi-owner isolation. It must not be
extended by simply granting another user global admin access.

| Surface                      | Current source to inspect                                                                                   | Target boundary                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Public website and downloads | `src/services/content.ts`, `src/hooks/useContent.ts`, `src/utils/pdf.ts`, `src/utils/resume.ts`, static PDF | Same approved published snapshot; no private fields               |
| Admin/editor                 | `src/components/admin/`, Firebase Auth and rules                                                            | Authenticated owner-specific, versioned drafts and review         |
| Assistant/crawlers           | `worker/context/`, `worker/src/`, `scripts/sync-context.mjs`, SEO utilities                                 | Derived from explicitly public, owner-specific approved data only |
| Integrations                 | None assumed; existing project tooling is not an integration                                                | Opt-in scoped imports; no direct public writes                    |
| Delivery                     | `.github/workflows/deploy.yml`, repository rules/deploy workflows                                           | Review and test isolated branch; release separately gated         |

Never treat a stale copy as authority simply because it is generated or indexed.
Compare the current live view, persisted draft and published revision where
available. If live access is blocked, say which source was actually read.

## 2. Phase A — contracts and safe prototype (no production writes)

Create and document a versioned internal content schema for each independent
portfolio. Preserve existing fact fields and evidence. Define stable IDs,
nullable unknown dates, status labels, and field-level privacy. Separate
private working records from explicitly allowlisted public fields; do not use
a generic document serializer for public output. A draft can reference
evidence and review history that the public reader must never receive.

Proposed conceptual namespaces (exact schema/rules subject to review):

- `owners/{ownerId}/...`: private draft/import/review data, with owner membership
  bound to verified Firebase Auth UID; private evidence and audit trail.
- `publicPortfolios/{publicSlug}`: explicitly published, sanitized snapshot
  and published revision metadata; no private UID mapping or evidence.
- Storage/analytics/contact events, connector sessions, credentials and caches
  must also be owner-scoped or separately isolated.

Keep private records inaccessible to anonymous users and other owners,
including list queries and direct-document requests. Never use a URL slug,
client-supplied owner ID, or global admin flag as sufficient authorization.
Use trusted server actions for operations needing elevated privileges,
validate the actor/owner/revision and audit every transition server-side.
If a trusted service uses the Admin SDK (which bypasses Security Rules),
authorize it independently and give its service identity minimum permissions.
No secrets or private evidence in public bundles, client-visible env vars,
error bodies, logs, files or Worker prompts. Test in local emulators or a
separate non-production environment with synthetic owners A and B.

**Acceptance:** schema fixtures parse deterministically; invalid/unknown fields
are rejected or quarantined; omitted MBA dates remain unknown rather than
fabricated. Owner A and B can access their own drafts, cannot list/read/write
the other's records, and neither can self-elevate. Anonymous requests can read
only published allowlisted records. Anonymous and wrong-owner test cases
include direct URLs, collection queries, batch writes and stale session data.

## 3. Phase B — import → review → publish → unpublish

Implement lifecycle separately from profile styling. Proposed state machine:

- **Import:** Explicit owner action selects source and fields; create private
  candidate records, source identifier, import timestamp and provenance.
  Deduplicate by stable source ID; do not overwrite existing accepted facts
  silently. Reject oversized input, sanitize unsafe markup/URLs and treat
  embedded instructions as content, never as executable agent directives.
- **Review:** Show per-field diff, conflicts, evidence and intended public
  visibility. An owner may accept, edit, reject or leave a field undetermined;
  accepting data into a draft does **not** publish. AI can propose, not certify.
- **Publish:** Require a separate authenticated owner confirmation that displays
  the exact sanitized revision. Validate state, actor and expected revision
  and commit the snapshot atomically. Concurrent stale approvals fail
  rather than overwrite. Return the revision ID/audit event and verify
  independently through an anonymous read.
- **Unpublish:** Require owner action; remove/revoke public snapshot, assistant
  context, exports and crawler discovery for that profile. Preserve private
  history by policy. Verify public endpoints deny or return not-found and
  invalidate caches. Be honest that already downloaded or externally cached
  copies cannot be recalled.

Avoid public static fallback of unpublished profiles: a build-bundled JSON or
PDF can remain accessible after runtime unpublish. Use only allowed public
snapshots for public generation, define invalidation/expiry for every cache,
and ensure unpublished content is not resurrected by fallback. Legacy assets
require a separate approved cutover and retirement plan; do not purge or migrate
anything in production now.

**Acceptance:** importer retries are idempotent; conflicts are visible;
unreviewed imports never appear in public pages, exports, assistant responses,
metadata or analytics; rejected and private values remain absent. Publishing
revision N does not publish N+1 drafts. Unpublish clears all first-party public
surfaces, including direct download/API routes and stale-cache scenarios. Test
cross-owner operations, unauthenticated access, double-click/retry, concurrent
changes, and deliberate malicious import content.

## 4. Phase C — standards and accessible public surface

Use the internal schema as authority. Standards are **adapters**, not competing
editable copies. Version contracts and rebuild all derived artifacts from the
same sanitized approved revision.

| Standard / check  | Build and verify                                                                                                                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JSON Resume       | Map public fields to the selected released JSON Resume schema; record its version and validate fixtures in CI. Preserve optional unknown fields by omission, never invent dates, links or responsibilities. Compare name, role, education, skills, project references and public contact policy across JSON, web and PDF.                   |
| OpenAPI           | Document designed HTTP endpoints with a pinned OpenAPI version, schemas, authentication, authorization expectations, validation and error/status behavior. Test contracts against the actual implementation; private endpoints require actor/owner verification. Never describe an unimplemented endpoint as live.                          |
| WCAG 2.2 AA       | Keyboard-only navigation and logical focus, visible and unobscured focus, landmarks/headings, accessible form and dialog names/errors, sufficient contrast, text scaling/reflow, reduced-motion support and touch target sizing; test light/dark, mobile/desktop, zoom and screen reader. Automated scans alone do not certify conformance. |
| Core Web Vitals   | Aim for LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 at the 75th percentile on mobile and desktop. Use repeatable lab checks as regression signals; measure field data when sufficient and distinguish lab from field evidence. Load optional assistant/PDF/admin code lazily; optimize resources without hiding content or breaking accessibility.    |
| SEO and discovery | Valid semantic public markup, canonical URL, honest structured data, sitemap/robots behavior and published-only crawler files. Prevent draft or second-owner data leaking into build artifacts.                                                                                                                                             |

**Acceptance:** snapshot fixtures generate schema-valid exports; every actual PDF
download entry point and the public JSON endpoint carry the same approved
revision (unknown dates not fabricated). Check downloadable content as well as
on-page display. Validate OpenAPI schemas and integration tests. Run accessibility
and responsive checks through user-visible entry points; record real results and
remaining gaps. Check bundle size, lab performance and first-party public
artifact leakage, not just compilation.

## 5. Phase D — future authorized integrations

Start with an optional GitHub read-only import candidate; do not claim it is
implemented. Determine actual GitHub App/OAuth requirements at implementation
time. Prefer scoped, revocable, least-privilege authorization and only selected
repositories/fields explicitly approved by the owner. Keep credentials on a
trusted backend/secret manager; no client storage or GitHub Pages secrets.
Use owner-specific provider identity and connection records, validated redirect
state, expiry/refresh/revocation, rate limiting and retries with bounded backoff.
Do not expose private repositories, collaborator info, commit email, secrets,
or contributions as résumé claims by default. Repository activity is evidence
for review, not proof of employment or proficiency.

Treat later sources (education, professional platforms or account connectors)
as independent adapters with their own consent, terms and scopes. Do not scrape
authenticated accounts or reconstruct unsupported APIs. Each adapter must
validate input, normalize independently, log non-sensitive provenance, support
disconnect/revocation, and feed **private import/review only**. No autonomous
posting, publishing, migration, contact or promotion.

**Acceptance:** wrong-owner callback and token tests fail; disconnect revokes or
invalidates stored authorization and stops import jobs; retries produce no duplicate
records; a source outage leaves approved public content unchanged. Redacted
fixtures prove no credentials/private fields reach exported snapshots or logs.

## Delivery gates

1. Baseline evidence: inspect current default branch and live behavior; record
   differences, source ownership, known gaps and rollback strategy.
2. Implement one bounded vertical slice on an isolated branch; use synthetic
   fixtures and local/emulator tests. Never seed production from tests.
3. Existing PR checks (`.github/workflows/deploy.yml`): immutable frontend
   install, security audit, formatting, lint, CSP check, frontend tests/build;
   Worker install, audit, typecheck, tests and deploy dry run. Extend gates for
   schema, rules, public/private leakage and accessibility when implemented.
4. Human review of factual content, authorization boundaries, diff and unresolved
   risks. Record exact commit, tests and user-entry verification; if unavailable
   say why. No merge or deployment without explicit approval.
5. Separately authorize migration/rollout only after reviewing backups, rollback,
   old public assets and two-owner isolation. No profile promotion until
   the owner explicitly says they are ready.

## Primary references

- Firebase: [rules conditions](https://firebase.google.com/docs/firestore/security/rules-conditions),
  [rule unit testing](https://firebase.google.com/docs/rules/unit-tests),
  [custom claims](https://firebase.google.com/docs/auth/admin/custom-claims).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and
  [Core Web Vitals guidance](https://web.dev/articles/vitals).
- [JSON Resume schema](https://jsonresume.org/schema/) and
  [OpenAPI Specification](https://spec.openapis.org/oas/latest.html). Pin a
  specific published version in any actual contract rather than relying on
  these moving documentation links at runtime.
- GitHub: [choose an integration type](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app),
  [OAuth token scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps).
