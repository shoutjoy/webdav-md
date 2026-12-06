# Mermaid 11.14.0 native packet reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/packet.md
Local exact source: `upstream/packet.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `packet-beta` for the app target. Each field is `start-end: "Label"` or `start: "Label"` for one bit.
- This version also supports `+N: "Label"` for a relative field of N bits.
- Ranges are inclusive bit indices. Preserve bit counts and ordering; do not reinterpret byte offsets as bit offsets.
- Use quoted labels and valid non-overlapping ranges. No flowchart edges, class declarations or XY arrays.

## Minimal native pattern

```mermaid
packet-beta
    0-7: "Version"
    8-15: "Flags"
    16-31: "Length"
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
