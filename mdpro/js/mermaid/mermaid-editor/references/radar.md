# Mermaid 11.14.0 native radar reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/radar.md
Local exact source: `upstream/radar.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `radar-beta`. Axes use IDs and optional bracket labels; multiple axes may be comma-separated.
- Curves use `curve id["Label"]{numbers}` with values corresponding to the declared axes. The braces are not XY array syntax.
- Optional statements include max, min, ticks, showLegend and `graticule circle`/`graticule polygon`.
- Preserve axis/value correspondence. Do not use `line`, `bar`, or x-axis/y-axis statements in radar grammar.

## Minimal native pattern

```mermaid
radar-beta
    title Comparison
    axis speed["Speed"], cost["Cost"], quality["Quality"]
    curve a["A"]{4, 3, 5}
    curve b["B"]{3, 5, 4}
    max 5
    min 0
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
