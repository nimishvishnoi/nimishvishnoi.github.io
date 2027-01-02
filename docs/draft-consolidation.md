# December portfolio draft consolidation

The original assistant draft (`93bb4e58e037b5ff61c2e716048e3266709abc6a`) and the live résumé draft (`2e0317306ca46f47be35db6d1db5b5aa16068059`) predate the portfolio redesign and PR #31. This consolidation records normal two-parent merges of both histories; it does not replace the verified current runtime with older implementations.

## Conflict resolutions

- **Assistant context:** Online MBA at Manipal University Jaipur, in progress, is already present in the current profile context. Retain the verified wording.
- **Assistant retrieval:** Current `retrieveContext` already uses the entire skills document and the Education section instead of partial rankings. Retain it.
- **Assistant classifier:** Current classifier recognizes MBA, cloud/AWS/Azure, CI/CD, pipelines, TeamCity, SRE, site reliability, DevOps and tools; it prioritizes MBA and additionally recognizes verified observability/Splunk/New Relic/PagerDuty. Retain the richer tested implementation.
- **Assistant tests:** Current tests check MBA without fabricated dates and the AWS, Azure Pipelines, TeamCity, Splunk, New Relic and PagerDuty answer. Adapt the distinct draft assertion that the actual Workers AI system message receives these tools: mocked AI verifies complete context and one model call.
- **Résumé loader and download:** The newer architecture uses `useContent` with session cache, invalidation and offline fallback. All five public download entry points supply currently rendered content explicitly (App, Header, Navigation, MobileNav, ResumeSection). The helper retains standalone static fallback and analytics. Exporting the old private loader and changing the helper to unconditionally fetch would reintroduce the stale API and different cold/offline behavior. Retain current architecture.
- **Résumé test:** Adapt the distinct draft test to the current helper contract with synthetic supplied education; assert the generated PDF includes it rather than bundled education, preserves in-progress status and saves correctly. The existing static MBA test remains.
- **Incidental formatting:** Retain current repository formatting and later improvements.

Both draft histories are preserved; final production runtime files remain unchanged. Only the two adapted regression tests and this review note are added. No new claims, user data, external integration or production configuration are introduced.
