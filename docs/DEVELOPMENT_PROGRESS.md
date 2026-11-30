# Development checkpoint

Updated November 30, 2026 (America/Chicago). Read before repeating investigation.

## Authorization and repository

The user authorized continued implementation until the usage limit, superseding the earlier phase-by-phase pause. The latest master engineering prompt still requires explicit approval before push, merge, publish, deploy or release. No paid fallback or new broad permissions are authorized. No separate daily Codex meter is exposed; available usage is account-wide, not a task-specific cost.

Work is on `feat/expertseal-2-local-research`. The user explicitly approved pushing and installing the tested build. Commit `e56eec7` is pushed to draft PR #1, and GitHub Actions run 46503942375 passed. All 19 packaged files were copied into the existing installed extension folder and hash-verified; the prior folder was backed up outside Git. The user confirmed reloading ExpertSeal. Existing companion configuration was not changed. Inspect `git log -1` for any subsequent documentation-only checkpoint.

## Completed

- Phase 0 audit: architecture, resources, existing defects, official tool/license comparison, phased file plan and evaluation criteria in `docs/PHASE0-AUDIT.md`.
- M1: typed operational outcomes, four-line overview, expandable grouped findings, unique URL counts, explicit collection failures, neutral unresolved evidence, exports and offline evaluation wired into CI.
- M2: serialized persistent request reservations, 80% threshold, day-change explicit resume, no failed-attempt refund, cache/in-flight reuse without charge, persistent cloud provider cooldowns and 512,000-byte streamed JSON cap. Partial reports stay in history and are reused for 15 minutes. Companion upstream HTTP 429/Retry-After backoff is process-local, not persistent.
- M3 core: Person microdata and narrowly scoped named HTML account links; generic icons, footers, recommendations and ambiguous layouts abstain. Explicit alternateName declarations reconcile already linked records, never unlinked same-name credentials. Retrieval time, record paths, named link text and declared aliases survive report rendering/export. Existing source size, robots, origin and DNS restrictions remain intact.
- M4 core: exact/related/other-field/unknown comparison using a small versioned field graph. Biography quotations, unverified leads, conflicts and self-reports cannot establish topic fit. No numerical expertise score. New configurations default to no-model reports; existing explicit choices are preserved. Unattributed candidates skip inference and concurrent summaries share one attempt.
- M5 preparation: updated architecture/privacy/setup/changelog/testing notes, repeatable model comparison and an offline visual harness (`node scripts/preview-report.mjs`). No new dependency or model download.

## Validation

- Full extension suite: 73 passed. Full companion suite: 51 passed, including real synthetic localhost HTTP/MCP/stdio tests.
- Final targeted checks after parser/UI changes: 32 UI/adapter/cloud-transport tests and 5 identity-link tests passed. Other tests were unchanged. Runtime/manifest checks pass; companion syntax checks include both new parsing modules.
- Offline evaluation v2: 19/19 passed, zero observed false identity attributions/unsupported claims in these curated synthetic cases, zero external requests. Not a live accuracy estimate.
- Local CPU comparison, four synthetic cases per mode: no-model 26/7/4/34 ms; Qwen 2B 19253/5118/1772/27959 ms. All eight retained expected identity/claim counts; matched and biography model summary ordering required fallback. Node peak RSS 76972 KiB excludes Ollama. Retrieval was mocked; these are not live web latency measurements. After comparison, unlinked candidate inference was eliminated and verified by regression rather than another live run.
- Edge visual check: linked, partial-search and unresolved scenarios rendered with concise overview, collapsed categories, expanded provenance and retrieval timestamps. This was the actual renderer with synthetic output, not the installed extension or a live creator. Preview tab/server closed afterward.
- Packaging explicitly allowlists 19 extension/runtime/documentation files; companion configuration, dependencies, test data and preview harness are excluded. Private configuration and ZIP output remain ignored by Git.

## Important limits / remaining work

- Broader live creator attribution is not validated. Professor Leonard's biography remains a relevant lead; no exact account connection was established in the prior live investigation. The source exceeded the fetch cap. That cap was not raised without measured justification.
- SearXNG has previously encountered upstream blocks; do not bypass CAPTCHA/robots or retry aggressively. OpenAlex/ORCID candidates remain unverified without account linkage. ORCID is optional and not live-tested here.
- Updated YouTube/Tavily behavior was observed live: a source report marked Fresh, safe page-reload recovery after context invalidation, then Cached reopening with the same report timestamp. This confirms report display and cache behavior, not credential authenticity or provider billing. New allowance settings, broader TikTok/X flows and local-companion changes still need live acceptance. No existing API key or private token was read.
- The HTML parser intentionally abstains on unfamiliar layouts. The topic vocabulary is narrow and hand-reviewed; it is not a comprehensive educational taxonomy or competence measure.
- Cloud provider citation membership does not prove claim entailment. Institutional source classification is operator-reviewed; publisher claims are not issuer-authenticated degrees. Direct LinkedIn profile API integration remains unimplemented.
- Shared Codex five-hour usage was 83% at the start of final review; weekly usage was 29%. This is not attributable solely to this task. No paid provider API or new software installation occurred.

## Next action

Push/install approval has been carried out; keep PR #1 as a draft preview. Continue bounded acceptance of the allowance settings and optional local companion, then broader creator/site coverage. An Ali Abdaal YouTube report was left open for the user. Do not claim the full project is finished or publish synthetic benchmark results as real-world accuracy. Merge/store release/hosted deployment still require separate approval.
