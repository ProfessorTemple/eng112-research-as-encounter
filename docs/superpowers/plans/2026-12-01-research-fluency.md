# Research Fluency and Source Continuity

## Release boundaries
The current student pilot is frozen except for separately tested low-risk fixes. This branch starts from the verified search-diversity candidate ed035f40fe2a156ea737a098318a94e0ed1f967f. Do not publish this branch to the current student preview or change its localStorage namespace. Future experimental preview must have a separate URL and storage namespace, and an opt-in, validated backup transfer path. No automatic migration or forced restart.

## Student workflow
1. Freewrite, select meaningful words, then explain the purpose of the curiosity question before generating editable search combinations. Offer up to four genuinely distinct grounded searches, never pad vague inquiries. Make alternatives visible without clutter.
2. Explicit database workflow: copy full Boolean query, open library in another tab, paste into search box, search, return. Keep manual copy fallback. Preserve saved query edits and notes.
3. Citation-first source capture: database APA Cite text paste; manual source-type-specific fields for websites and books; distinguish personal communications. Original pasted citation remains student-owned and editable. Optional extraction is never required; no invented metadata. Student verifies citation against original source, including italics.
4. Stable source identity, with citation, original link/optional PDF, passages, page numbers, notes and reflections; preserve legacy source records and attachments. Review and edit during essay development without losing the current draft or requiring duplicate entries.
5. Candidate References assembly from saved sources, deduplicate cautiously, alphabetize, select actually cited works, preserve manually entered references and flag potential discrepancies. Exclude unpublished personal communications by default. No silent overwrite or automatic claim of APA correctness.

## Release gates
Direct and Chromium/WebKit regression tests covering old and new records, legacy backup round trip, attachment access, interrupted saving, independent storage, citation paste and manual entry, reference selection and export, and mobile/keyboard/accessibility. Require a verified separate preview, instructor review and voluntary pilot before any migration. Do not modify current student edition as part of this development block.
