# Continuity under interruption

Experimental notebook-resilience branch only. No release or merge.

- One-time return cue derives from restored state, differentiates completed reading notes and unfinished entry, and points to current page.
- Save now verifies storage readback; transient write failures preserve in-memory work and offer retry. Conflict and invalid data protections retained. A pagehide retry is best-effort, not a durability guarantee.
- PDF retention has an 8-second asynchronous budget and attempts transaction abort/late connection close. New imports publish attachment references after citation checks; prior attachment references are retained. Manual continuation may require reattaching the original file. A late or orphaned stored blob is still possible; no automatic deletion.
- 17/17 direct persistence/resume scenarios passed in an isolated JS runner against real app script, including 7 new cases. Full app script parses. Browser reload scenario added to existing CI suite, not run in this session.

Remaining: browser and mobile verification, offline reload support (not implemented), attachment identity and orphan recovery, full regression run and branch reconciliation. Next: end-to-end classroom readiness and interruption testing.
