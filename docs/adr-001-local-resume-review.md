# ADR 001: Versioned local career-file review boundary

**Status:** proposed/implemented in a review branch; not a production tenant feature.

## Context

The existing admin Content Manager writes directly to single-owner Firestore collections under the global administrator policy. The public career export intentionally omits contact and private metadata. The staged platform plan calls for a separate import, review, and publication lifecycle; wiring an imported file directly to that CRUD editor would bypass review and leak unapproved claims.

The earlier tenant-isolation emulator proof is separate from production rules and is not a multi-user deployment. Neither it nor this ADR authorizes a production migration.

## Decision and contract

Add a local JSON Resume 1.x subset adapter (`src/utils/jsonResumeImport.ts`) and an isolated admin preview (`PortfolioDataImport.tsx`). Existing frontend TypeScript and Zod validate the untrusted document; no additional dependency, service, network request or account is introduced.

- Entry point: existing authenticated Admin → Content Manager → Review a career profile file. Select a JSON document, inspect the candidate, and clear or replace it. This is a preview only with no apply, save, upload, publish or automatic import action.
- Input: UTF-8 JSON, maximum 256 KiB (file size before reading, bounded text again before parse). Required `basics.name`, optional professional headline/summary and optional work, education, skills, and projects. Names identify entries; career-break records without an employer, PDF/DOCX, arbitrary profiles and unsupported JSON Resume sections are outside v1.
- Validation: bounded text lengths, entry counts (100 per section), nested list counts (40), known field types, no C0 control characters except tabs/newlines, and valid reduced ISO 8601 calendar dates. Exact dates and month/year precision remain as supplied; missing dates are omitted. Date-range interpretation, conflicts, and factual verification are deferred to field review. JSON's usual last-key-wins parsing is not an approval of duplicate fields.
- The projected `ResumeImportCandidateV1` has a literal `version: 1`, `source: 'json-resume'`, normalized basics and bounded section arrays. It is not a Firestore document or published snapshot, and is not the original JSON Resume file. It has no generated IDs, fabricated classifications/dates, or inferred claims.
- Zod strips unknown keys at each object. Contact fields, addresses, arbitrary custom objects, credentials and unsupported sections are excluded as fields; work location remains professional career data. Unknown keys and unapproved URLs never enter candidate state. GitHub and LinkedIn references use the same HTTPS, host/path, no-credentials policy as export; query strings and fragments are discarded. Unsupported/invalid references are omitted and counted. URL shape is not proof of identity.
- The input and candidate may contain sensitive free text in allowed fields. Render the candidate only as escaped, plain React text, not markup or links; never fetch referenced URLs, treat it as instructions, or send it to AI. Do not serialize raw data or Zod diagnostics into errors, telemetry, logs, session storage, local storage, browser cache, Firebase, Worker prompts, public files or analytics.
- Successful parse returns only the typed candidate and omitted-reference count. Failures return fixed reason codes and display safe generic guidance. A replacement, clear, invalid file or unmounted panel discards the prior preview; a stale asynchronous file read cannot replace a newer candidate.

The local validation boundary is stricter than the upstream JSON Resume schema and not a complete conformity validator. This is deliberate: the existing app cannot safely infer arbitrary imported sections or publish them. It does not ensure allowed free text is free of PII, misinformation or malicious instructions. Review is still necessary.

## Alternatives and tradeoffs

- Automated PDF/LinkedIn ingestion would add parsing, legal/consent, privacy and provider failure risk before a review workflow exists. Defer it.
- A separate cloud CMS/LLM or direct Firestore write would add data exposure, expense, and permissions. Reject for this slice.
- A typed private candidate that is smaller than the app's full content model provides a stable adapter boundary and prevents accidental direct persistence. It sacrifices complete JSON Resume schema compatibility in favor of bounded safe review.

Current app runtime, public routes, Firebase rules, production CMS, published data, assistant context and access permissions stay unchanged except for the new admin local panel and shared URL normalization function (existing export behavior retained).

## Verification and next milestone

Synthetic tests exercise import/export compatibility, valid and invalid calendar dates, malformed/oversized files, schema limits, allowlisted fields, prototype pollution, unsafe URLs, escaped markup, local file selection, stale reads, clear and no network/storage writes. Existing frontend, worker, CSP, lint and build checks remain release gates.

Next: define independent owner-scoped draft records and stable source/revision IDs. Implement explicit field-level diff, acceptance/edit/rejection and provenance in a separate nonproduction two-owner emulator. Only after review and independent authorization tests should an explicitly approved snapshot publish flow be considered. Never add a new user to the global admin collection as a shortcut.

References: [JSON Resume 1.x specification](https://jsonresume.org/spec), [JSON Resume schema](https://jsonresume.org/schema), [Zod object validation](https://zod.dev/api#objects). No external schema retrieval occurs at runtime.
