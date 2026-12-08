# Mermaid 11.14.0 native treemap reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/treemap.md
Local exact source: `upstream/treemap.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `treemap-beta`. Quoted parent labels create branches; quoted labels followed by colon and a numeric value create leaves.
- Indentation defines hierarchy. Preserve positive area quantities and leaf placement.
- Optional class styling uses documented :::class syntax. Do not add flowchart arrows, node IDs or XY axes to this language.

## Minimal native pattern

```mermaid
treemap-beta
"Products"
    "A": 10
    "B": 20
"Services"
    "C": 15
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
