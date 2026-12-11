# Harbor clinic · synthetic, AGPL-3.0

Nora records 14 visits. B2 supplies the memo and the slide. Finch suggests a clearer chart title. The change history identifies the editor, while the pending item still has no reviewer. The custom number format is deliberately outside the initial display set. Keep its exact text even when displaying the plain number.

Run `node schemas/validate-package.mjs` from the repository root. The missing version fails the schema check. The broken B9 link passes shape checks but fails the reference check. Append a file path to test another JSON document.

This check covers the vocabulary in the local v1 schema and typed targets in this snapshot. It does not evaluate formula strings, prove an audit trail authentic, or migrate old files. Only existing targets are supported in this profile. History and decisions are optional for snapshots made before review.
