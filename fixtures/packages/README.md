# Harbor clinic · synthetic, AGPL-3.0

Nora records 14 visits. B2 supplies the memo and the slide. Finch suggests a clearer chart title. The change history identifies the editor, while the pending item still has no reviewer. The custom number format is deliberately outside the initial display set. Keep its exact text even when displaying the plain number.

Run `node schemas/validate-package.mjs` from the repository root. The missing version fails the schema check. The broken B9 link passes shape checks but fails the reference check. Append a file path to test another JSON document.

This check covers the vocabulary in the local v1 schema and typed targets in this snapshot. It does not evaluate formula strings, prove an audit trail authentic, or migrate old files. Links require existing cells. A pending write can fill a blank address on an existing sheet. References normalize to uppercase for lookup. Legacy snapshots may omit both logs. If either log is present, each accepted or rejected item needs exactly one decision. An acceptance must advance beyond the proposal’s base revision.

The duplicate-link sample uses one segment ID for two different cells. The reviewed sample retains an unresolved correction, a title acceptance and refusal, and a subsequent undo. Decisions use a zero-based item index and the human reviewer ID. The earlier clinic record with an operation ID is readable as a separate shape. Duplicate decisions across the two representations are refused. Operation revisions increase strictly. When history is present, an acceptance must match the operation and human reviewer at that revision. A refusal can share a revision with the preceding decision. Run the validator to check both samples and the in-memory negative cases.
