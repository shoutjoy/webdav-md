# Mermaid 11.14.0 native pie reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/pie.md
Local exact source: `upstream/pie.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `pie`, optional `showData`, optional title, then one quoted label and numeric value per line separated by a colon.
- Values are data quantities, not precomputed percentages unless those are the supplied data.
- Pie syntax has no `line`, `bar`, axis statements or flowchart edges. Labels are quoted strings.
- Configuration belongs in valid front matter/initialization configuration, not invented chart-body commands.

## Minimal native pattern

```mermaid
pie showData
    title Shares
    "A" : 30
    "B" : 70
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
