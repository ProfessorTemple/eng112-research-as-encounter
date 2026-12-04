# Notebook resilience implementation plan

Goal: protect writing from stale sequential browser saves and malformed persisted state before larger consolidation.

Scope: isolated `notebook-resilience` branch; main and stable classroom site unchanged. Retain storage key, existing backup schema, and attachment shelf. No automatic merge, deletion, migration, or live AI. The initial guard compares the last observed raw stored value before every save and restore; this is optimistic conflict detection, not an atomic cross-tab lock. A later design must address truly simultaneous writers and older application versions.

1. Write direct tests against actual inline script: stale writer cannot erase newer essay; stale writer retains unsaved text; malformed persisted state cannot be overwritten; valid legacy data loads; denied storage and malformed JSON remain recoverable; ordinary saves and reference no-write preserved. Run red before implementation.
2. Introduce a single validated stored-state reader, a guarded persistence function, conflict/recovery status, raw recovery download, and explicit reload confirmation. Preserve existing backup controls. Block restore from a stale or invalid session before attachment staging; commit restore through same guard after staged writes. No automatic resetting invalid data. Keep raw bytes available for recovery.
3. Run same direct tests green, parse the complete script, add real browser regression tests and run branch-only CI (Chromium/WebKit). Do not claim release readiness until actual browser logs are reviewed. Preserve existing storage fixtures and backup formats; test legacy data and invalid nested records. No independent agent available in this session.
4. Pause at browser verification and atomic-write design review; safe new notebook and module extraction follow only after persistence foundation is validated.
