# Mermaid 11.14.0 native sankey reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/sankey.md
Local exact source: `upstream/sankey.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `sankey-beta` for the app target. The body is CSV with exactly three columns: source,target,value.
- Values are numeric flow weights. Quote CSV fields containing commas; embedded double quotes inside quoted CSV use doubled double quotes.
- Blank lines are allowed. Do not include an extra CSV header row unless it is actual flow data.
- Do not use flowchart arrows, Mermaid node bracket labels, XY axis statements or class members in CSV rows.
- MDpro may alias non-ASCII labels for rendering; keep original source labels and numeric weights unchanged.

## Minimal native pattern

```mermaid
sankey-beta

Source A,Target A,10
Source A,Target B,5
Source B,Target B,7
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
