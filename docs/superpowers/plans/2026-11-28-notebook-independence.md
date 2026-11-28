# Notebook independence and safe recovery implementation plan

Approved direction: separate independent journeys, not a destructive reset. Continue on the isolated notebook-resilience branch. No merge or public deployment.

Design decisions: preserve the original storage key; identify new notebooks with a validated opaque 32-hex ID in the notebook query parameter; derive a distinct text key and PDF/figure IndexedDB name. No freewrite in URLs. Create a blank notebook under a fresh ID before navigation; never replace a pre-existing ID. Discover notebooks from existing scoped keys rather than maintaining a second index that could become stale. Display a title or untitled label, no freewrite excerpts. A malformed notebook URL fails closed. A new notebook uses the current course section only if the student selects it; no copying of encounter, notes or essay. Explicitly open a fresh notebook for restoring backups. Retain current text/ZIP formats and warn that text-only backups do not move attachments. Do not delete any notebook or attachment. Recovery of invalid stored data keeps original bytes and can start a different notebook on the same device. Guard navigation when unsaved changes exist; preserve both versions.

Tasks:
- [ ] Add direct regressions for distinct keys/attachment DB, listing/reopening, collision retry, storage failure and invalid URL. Run against unchanged branch to demonstrate red.
- [ ] Implement scoped key helpers, new notebook creation, local shelf, navigation and recovery; add shared recovery controls on later writing pages (previous review found only welcome/bibliography mounted the controls).
- [ ] Run direct tests and prior storage suite; prepare browser tests for switching, reload, independent PDFs/figures, restore into another notebook, invalid URL and unsaved conflict.
- [ ] Update branch CI and checkpoint. Actual browser results, simultaneous-write exclusion, Safari/VoiceOver, and release approval remain separate gates.

Scope: no sync service, deletion, automatic migration, live AI, or change to main. This phase is not an atomic multi-tab locking implementation.
