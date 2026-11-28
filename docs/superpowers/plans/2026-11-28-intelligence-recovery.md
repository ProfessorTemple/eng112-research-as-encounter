# Failure-tolerant intelligence and intelligent recovery

## Scope
Experimental notebook-resilience branch only; no merge or public release. Keep the student path and existing state schema unchanged.

## Decisions
- Bound optional DOI lookup (8s), PDF import reading (20s), PDF search (15s), and evidence guidance (12s total, 5s per attachment). Timing is provisional; asynchronous deadlines cannot interrupt synchronous main-thread blocking.
- Keep manual citation confirmation available; use request tokens and connected-element checks to reject stale results. PDF attachment retention itself is not yet bounded.
- Retain provenance of saved passages; fall back to them if the broader retrieval fails. Incomplete retrieval takes precedence over an interpretation of a no-match result.
- Distinguish short selection, incomplete retrieval, no published notes, vocabulary gap, tentative interpretation, and successful retrieval. Wording heuristics are not semantic judgments. Do not invent evidence or classify a student's intellectual ability. Preserve existing claim-limitation checks for strong causal or universal claims.
- No new student page, live AI provider, network service, or data collection.

## Verification
- [x] Full application script parses.
- [x] 20 direct fault-injection/recovery checks executed against application functions in an isolated JS runner; all passed.
- [x] Direct suite and Chromium/WebKit browser scenarios included in branch CI.
- [ ] Confirm actual GitHub Actions and full classroom regressions. Browser scenarios have not yet been executed in this session.
- [ ] Audit attachment retention, PDF cleanup and stale source identity under interrupted operations; then reconcile branch with main and review release readiness.

Next: continuity under interruption, including bounded attachment operations and a clear distinction between saved, unsaved and partially processed work.
