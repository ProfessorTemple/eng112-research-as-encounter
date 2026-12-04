# Mobile accessibility and release review

Scope: experimental notebook-resilience branch, no merge or classroom deployment.

## Changes
- Put the active research/search action before optional inquiry-formation and lens exploration on the question page. Move the notebook shelf after task navigation on active journey pages. Keep the shelf visible on start, recovery and bibliography screens.
- Use at least 44px minimum height for main interactive controls, 48px option rows, explicit mobile input font size and touch-friendly button/link behavior. Preserve focus and reduced-motion behavior; no sticky control over the keyboard.
- Add touch-context Playwright navigation and axe-core WCAG A/AA checks at 375px for 11 representative pages. Existing narrow viewport suite covers 31 page states at 320px. CI also includes prior classroom and resilience tests in Chromium and WebKit.

## Evidence and boundaries
- App script parses. Reran all three direct regression suites in isolated JS against current app with simulated storage: 24/24 persistence, 10/10 independence, 20/20 intelligence. 54/54 total.
- Browser tests added and configured; results not yet observed. Container cannot access GitHub directly. Automated axe checks cannot establish full accessibility conformance, and emulation cannot replace physical devices and screen readers.
- Main has two documentation-only commits since branch point as of review; do not merge without reconfirming.

## Release gates
- [x] Isolated experimental changes and direct regression verification.
- [ ] Actual Chromium and WebKit CI results, including all classroom, resilience and mobile tests; investigate failures rather than suppressing tests.
- [ ] Real-device iOS Safari and Android Chrome touch/keyboard trials; VoiceOver/TalkBack and keyboard-only walkthrough; zoom and reading burden review.
- [ ] Confirm attachment identity and storage recovery, cross-tab conflict behavior, source integrity and DOCX export.
- [ ] Instructor walkthrough and limited volunteer student pilot (no new data collection); obtain release approval.
- [ ] Reconcile main and re-run checks at merged candidate; deploy only after explicit release approval. Rollback reference: current main commit; record at promotion.

Pilot: use fictional or consented low-risk inquiry material; observe the next action, scroll burden, clarity of definitions, independent choice, return after interruption and successful export. Do not request raw writing or private disclosures for telemetry.
