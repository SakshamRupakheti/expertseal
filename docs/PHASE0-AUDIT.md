# Phase 0 audit and implementation plan

Date: November 29, 2026 (America/Chicago). Scope: user-approved 20-minute audit and planning phase only. No implementation, installs, provider generation calls, push, merge or release in this phase.

## Baseline and inspected scope

The checkout is on `feat/expertseal-2-local-research`, at `b1ceffb`. GitHub confirms the same head on [draft PR #1](https://github.com/SakshamRupakheti/expertseal/pull/1); the open-issues collection contains that PR and no separate open issues. Recent changes cover stale-extension recovery and biography quotations. Twelve pre-existing modified source/test files are preserved; they are not a published release. See the checkpoint for their inventory.

Inspected README, architecture/design/setup/testing documents, privacy policy, manifest, worker authorization/storage/cache paths, creator extraction, provider adapters, local research/evidence/network/schema code, report rendering/export, popup settings, tests, packaging and `.github/workflows/test.yml`.

Useful foundations already exist: user-initiated checks, provider-specific keys, trusted-context storage, seven-day/50-report cache, duplicate-request suppression, safe text rendering, bounded local HTTP/MCP transport, approved-origin collection, and deterministic evidence validation. The companion already implements eight official-SDK tools. Rebuilding this architecture would add risk without solving the observed retrieval problem.

Live evidence: the user reports that Tavily returns sources for Professor Leonard. Earlier user-confirmed local checks established an account link and self-reported biography quotations for another creator. These observations establish particular flows, not overall credential accuracy. No new browser trace or fresh provider research was performed in this audit.

## Most significant weaknesses

| Priority | Finding and code evidence | Consequence / planned correction |
| --- | --- | --- |
| 1 | `companion/research.js` depends on SearXNG results; prior live diagnostics reported CAPTCHA and rate-limit failures. Pending code notices failed engines. | Missing search coverage must be visible as incomplete research, separately from absence of qualifications. Keep Tavily usable; no automatic provider switch. |
| 1 | `companion/config.js` defaults to an empty source-origin allowlist. `network.js` rejects redirects and pages over 512,000 bytes. Earlier collection of the instructor biography exceeded this limit. | Discovery can succeed while collection yields no records. Add specific collection outcomes and a reviewed, bounded source policy; never bypass robots or access controls. Do not simply remove limits. |
| 1 | `evidence.js` attributes only source-scoped Person/ORCID records linking the exact account. Ordinary biography links, documented aliases and YouTube handle/channel-ID equivalence are not handled. Any leads can produce `possible_match`, even without a useful name match. | Preserve the strong attribution gate; add auditable link evidence and explicit candidate relevance. Never resolve an identity by surname, embedding similarity or model confidence alone. |
| 1 | AI adapters in `lib/verification.js` require citations returned by the provider, but do not fetch those pages or verify that their text entails the claimed credential. | Citation membership is not independent validation. Label cloud results as provider assessments; do not silently give them the stronger local evidence status. |
| 2 | `biography.js` requires one linked Person, selected HTML elements, English patterns and narrowly scoped sentences. Structured credentials omit a per-claim excerpt and retrieval date; dates live in source records. Source classification is configured per origin. | Good precision safeguards, limited coverage. Add claim-to-passage/provenance records; distinguish institution-hosted biography claims from issuer confirmation. ORCID item provenance is currently discarded by blanket self-reported labeling. |
| 2 | `topicRelevance()` only checks exact field/title phrase overlap and returns two states. Collected post hints do not establish the subject automatically. | This cannot reliably connect calculus to mathematics, or distinguish related from outside-topic expertise. Start with a reviewed taxonomy and explicit subject; abstain on unknown relations. |
| 2 | Old local UI leads with four often-empty assessment lines. Pending changes put up to twelve source excerpts before the assessment. | Neither consistently meets a five-to-ten-second summary. Use 3–4 short supported statements, a visible source/coverage indicator, and expandable grouped findings. Unresolved identity must still expose useful leads. |
| 2 | Worker limits concurrent requests, but has no daily request/credit budget. Completed-check count is not API usage. Local `partial` is inferred from error-message wording; any partial report is not cached. | Repeated incomplete checks can spend resources again. Use typed stage outcomes, a conservative request reservation ledger, provider cooldowns and an explicit resume rule. Separate evidence freshness from provider health. |
| 2 | Local JSON is bounded; cloud adapters consume `response.json()` without a byte cap. The extension-side local validator checks only part of the companion schema. | Add bounded cloud reads and full nested validation. Retain SSRF, origin/token, prompt-injection and DOM defenses. This audit is not a complete security review. |
| 3 | Tests are mostly synthetic; no unified labeled evaluation runner measures precision, recall, latency, memory and cost. README/PR test counts lag the working tree. | Build a versioned evaluation manifest before expanding model scope; update documentation against measured results. |

## Technology decisions

These are engineering selections, not claims of benchmark superiority. Official documentation, repository metadata and relevant source were inspected. GitHub `pushed_at` is an activity signal, not a release-quality guarantee. All repository candidates below were unarchived when checked. No candidates were installed.

| Candidate / official source | License or access; activity observed | Fit and decision |
| --- | --- | --- |
| [SearXNG](https://docs.searxng.org/dev/search_api.html) | AGPL-3.0 repository; November 2026 push | Keep optional. JSON must be enabled; queries still reach upstream search services. WSL/container administration and engine blocks are material costs. Not a guaranteed replacement for Tavily. |
| [Sherlock](https://github.com/sherlock-project/sherlock) | MIT; November push | Reject for MVP. Python username enumeration creates many requests and ambiguous account candidates; it supplies no credential linkage. |
| [Maigret](https://github.com/soxoj/maigret) | MIT; November push | Reject for MVP. Broad username dossiers exceed relevant professional-data collection and increase false matches. |
| [SpiderFoot](https://github.com/smicallef/spiderfoot) | MIT; April 2026 last push | Reject. Broad OSINT/threat-intelligence scope, Python service and many integrations add maintenance and privacy costs unrelated to the core task. |
| [OpenAlex](https://help.openalex.org/api/authentication/) | Public API with quota; free key available | Retain optional bounded author/work candidates. HTTP only, no local model required. Common names and indexed affiliations do not establish creator identity. Preserve usage headers and stop at quota. |
| [ORCID](https://info.orcid.org/documentation/api-tutorials/api-tutorial-read-data-on-a-record/) | Public API authorization/terms apply | Retain optional. Read public professional sections and item source metadata. Researcher-entered records and organization assertions require different provenance. No private member data. |
| [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) | Public JSON metadata; content-specific reuse rights | Defer until identity-linked DOI lookup is needed. Author/ORCID metadata can corroborate a work; name search alone cannot assign authorship. Abstract/full-text rights are not implied by API access. |
| [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) | Structured data CC0; public service limits | Optional later discovery, not verification. Community assertions and external IDs need original references; coverage of small creators is uncertain. Avoid bulk SPARQL work. |
| [Ollama](https://docs.ollama.com/capabilities/structured-outputs) | Runtime MIT; November repository push | Keep installed runtime optional. JSON-schema output is supported, but schema validity does not establish truth. No model is necessary for retrieval or deterministic reports. |
| [llama.cpp](https://github.com/ggml-org/llama.cpp) | MIT; November push | Defer alternative runtime. CPU/quantized inference is useful, but another native binary/backend matrix does not fix missing evidence. |
| [Qwen3.5-2B](https://huggingface.co/Qwen/Qwen3.5-2B/blob/main/README.md?code=true) | Apache-2.0 model card; model-specific terms checked | Keep as an optional evaluation candidate, not an evidence authority. Existing CPU tests accepted some selections and rejected others. Recommend `model: none` for the next retrieval benchmark. Do not download a larger model. |
| [GLiNER](https://github.com/urchade/GLiNER) | Apache-2.0 code; November push; weights need separate review | Defer. CPU-capable entity extraction may help find spans, but detecting a university or person is not proof of a relationship. Adds Python/model dependencies. |
| [sentence-transformers](https://github.com/huggingface/sentence-transformers) | Apache-2.0 code; November push; model license separate | Defer. Useful for candidate ranking after evaluation; similarity must never become identity evidence. Adds Python/PyTorch or export runtime and model memory. |
| [Trafilatura](https://github.com/adbar/trafilatura) | Current Apache-2.0; November push | Extraction benchmark candidate. Main-text extraction could improve coverage, but adds Python and must accept already-fetched bounded HTML rather than bypass the collector. |
| [Mozilla Readability](https://github.com/mozilla/readability) | Apache-2.0; August 2026 push | Prefer comparing this JavaScript alternative before adding Python. Requires a DOM implementation; biography pages may not resemble articles. Return text only, preserve source scope; do not execute page scripts. |
| [Official MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) | Installed v2.4.0 package declares Apache-2.0; upstream license retains transition notices for MIT contributions; November push | Keep pinned client/server and stdio integration. Existing modular tests justify reuse. Preserve shipped license notices; do not add another MCP layer. |

The smallest selected stack is the existing MV3 extension + Node companion + Cheerio/Zod/network protections + official MCP SDK, with optional SearXNG/OpenAlex/ORCID. Tavily remains the working cloud search option. The open-source extension must not be described as a fully open-source search service when using Tavily.

## Architecture and trust boundaries

```text
Explicit user click + bounded public creator/topic inputs
  -> trusted extension worker: provider choice, budget, cache, schema checks
  -> selected cloud adapter OR authenticated fixed-loopback companion
  -> companion's existing stdio MCP tools + approved retrieval endpoints
  -> source records and typed retrieval outcomes
  -> identity links -> attributed claim passages -> topic relationship
  -> optional local extractive model -> deterministic validator
  -> concise summary + expandable findings and provenance
```

The social page is untrusted. It cannot select a network endpoint or read keys. The companion must continue checking exact Origin, Host and bearer token. All fetched HTML/model text is untrusted; no tools, permissions or URLs are accepted from instructions in it. Discovery, account linkage, source claims and independent corroboration are distinct records. Two pages copying one biography are not independent evidence. Development-time Codex tools are not distributed to extension users.

## Implementation sequence and exact file plan

Proposed work below requires a separately approved phase budget. Reuse this feature branch. Review the pending changes first; do not overwrite or ship them as an already accepted solution.

| Milestone | Files to modify / create | Acceptance criterion |
| --- | --- | --- |
| M1: measurable retrieval and honest outcomes | Modify `companion/research.js`, `companion/schemas.js`, `lib/local-research.js`, `lib/report.js`, `companion/tests/research.test.js`, `tests/local.test.js`, `tests/ui.test.js`; create `tests/fixtures/evaluation-cases.json`, `scripts/evaluate.mjs` | Engine failure, blocked source, unrelated candidates and genuinely empty discovery produce distinct outcomes. Source leads remain accessible without attribution. Compact report passes deterministic tests. No model/API needed for fixtures. |
| M2: resource protection | Modify `background/service-worker.js`, `lib/verification.js`, `companion/network.js`, `companion/server.js`, `popup/popup.js`, `popup/popup.html`; create `lib/request-budget.js`, `tests/budget.test.js`; extend existing worker/network tests | Atomic reservation covers parallel calls and attempts, not only successes. Cache reuse costs zero. Configured 80% stop threshold, cooldown and explicit resume are tested; no automatic paid fallback. Bound cloud responses. |
| M3: source and identity coverage | Modify `companion/network.js`, `companion/evidence.js`, `companion/biography.js`, `companion/schemas.js`; create `companion/identity-links.js`; extend `companion/tests/evidence.test.js`, `biography.test.js`, `network.test.js` | Subject-scoped exact account links and documented alias chains survive adversarial tests; unrelated people/footer links fail. A changed byte limit needs measured justification. Every attributed claim retains passage, source, retrieval time and linkage. |
| M4: topic relevance and extraction evaluation | Modify `companion/evidence.js`, `companion/research.js`, `companion/config.js`, `companion/schemas.js`, `content/content.js`; create `companion/topic-taxonomy.js`; extend evidence/UI evaluation cases | Supported direct/related/outside/unknown relationships remain separate from identity. Explicit user subject is default until author-scoped extraction is validated. Compare no-model baseline with existing 2B model before selecting defaults. |
| M5: hardening and release preparation | Modify `README.md`, `ARCHITECTURE.md`, `PRIVACY.md`, `docs/LOCAL-RESEARCH.md`, `docs/TESTING.md`, `CHANGELOG.md`, `scripts/package.mjs`, `.github/workflows/test.yml` as evidence requires | Reproducible evaluation, fresh/cached live browser checks, safe package inspection and current setup/license notices. Any new dependency must improve measured results. Publish/merge/release only with explicit approval. |

No new installation or broad permission is needed for M1. Existing Node dependencies suffice. A future extractor trial may add one dependency after comparison; no stack-wide install. Existing local setup is documented, but this audit did not restart WSL, Docker or Ollama or verify their current running state. Optional claim fact-checking remains out of scope.

## Evaluation plan and public benchmark

Use existing synthetic fixtures for linked educators, practical software work, same-name people, conflicts, self-reporting, wrong-topic qualifications, prompt injection, fabricated citations and unavailable services. Add controlled small-creator, public-alias, intentionally anonymous and quota/budget cases. Anonymous cases must abstain without seeking private identity.

The [Professor Leonard instructor biography](https://petersonacademy.com/instructors/brandon-leonard) explicitly connects Brandon Leonard with that public alias and reports mathematics education and teaching experience. This is evidence for a discoverable professional biography and its claims, not issuer confirmation of degrees. The retrieved text did not expose an exact YouTube-account URL. Expected benchmark: retrieve a relevant candidate and show provenance; only attribute its credentials after independently documented exact-account linkage. A failure to fetch the page must report a collection limitation. Do not hardcode this person or invent publication records. Store minimal permitted excerpts and source/retrieval metadata, not whole copyrighted pages.

Metrics: identity precision = correct attributed identities / all attributed identities; false attribution = wrong attributed identities / evaluated cases; credential precision and unsupported-claim rate use individually adjudicated claims; citation validity checks both safe/reachable URL and passage support. Topic accuracy uses labeled relationships. Report correct abstentions alongside positive-case coverage so always abstaining cannot appear successful. Zero observed false attribution is a fixture gate, not a population guarantee. Measure median/p95 latency, process peak memory, external request count and reported provider cost separately for cached, uncached and failed runs. Those benchmark measurements are not available yet.

## Validation and resource limits

- Fresh extension `npm test`: 59 passed, zero failures. Fresh companion `npm test`: successful exit; suite contains 36 tests (also explicitly reported 36/36 in the preceding regression run). Local HTTP/MCP fixtures required network permission. No external provider generation calls occur in these suites.
- `npm run check` passed in both packages. `npm run package` produced a 17-file allowlisted ZIP and unpacked folder under ignored `dist/`. These were not copied into the installed extension or published. No dependency reinstall was needed.
- Environment reports Node 24.15.0, Ryzen 5 7535HS, 12 logical processors and approximately 7 GiB OS-visible RAM. GPU availability and current peak memory were not measured. Existing CPU inference worked previously; automatic GPU selection timed out.
- The [current Ollama 2B artifact](https://ollama.com/library/qwen3.5:2b) lists a roughly 2.7–3.1 GB download depending on backend. Download size is not runtime RAM. Windows + WSL/search + inference may pressure this machine; use the no-model baseline first. Retain small bounded context; [Ollama documents increasing memory with context length](https://docs.ollama.com/context-length).
- Four existing basic Tavily searches cost up to four credits per fresh report; [current pricing](https://docs.tavily.com/documentation/api-credits) lists 1,000 free monthly credits. That implies at most 250 complete four-search reports if no credits are used elsewhere; it is not a measurement of this user's remaining quota. Billing-enabled accounts can incur charges.
- [OpenAlex exposes usage information and rate-limit responses](https://help.openalex.org/api/authentication/); the current network abstraction discards useful headers. Provider balances were not inspected. No paid services were enabled, API keys read, models downloaded or software installed.
- Codex account usage was checked. Account-wide percentages/credits are not attributable session costs or a configured daily project budget. This phase has a 20-minute work cap, not a guaranteed credit price. Stop at this planning checkpoint and obtain approval for the next phase.

## Decision

Start with M1 after approval: make retrieval outcomes measurable and the report useful without weakening attribution. Then add resource controls before further live evaluation. Improving the evidence pipeline is the priority; a larger model is not a demonstrated remedy for missing sources.
