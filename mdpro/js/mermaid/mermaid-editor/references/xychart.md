# Mermaid 11.14.0 native xychart reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/xyChart.md
Local exact source: `upstream/xyChart.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `xychart-beta` for the app target; a horizontal chart adds `horizontal` on the header.
- Categorical x-axis: `x-axis [A, B, C]`; numeric range: `x-axis "Title" min --> max`. y-axis takes a numeric range, not category labels.
- Native 11.14 plots are `line [numbers]` and `bar [numbers]`. Multiple lines/bars and mixed plots are supported. Preserve all values and series/category lengths.
- Native bar numbers use YAML config.xyChart.showDataLabel=true and showDataLabelOutsideBar=true. Keep valid front matter above the chart declaration.
- Native named `line "A" [...]`, automatic XY legends, and inline point text belong to later releases; do not generate them for the 11.14 target.
- Circular point markers, side-by-side grouping, and bare legend/points directives are not native 11.14 grammar. MDpro extensions must stay on separate %% comment lines and follow the app skill.
- The app corrects a native mixed-series numeric-label association defect. Do not change data to work around it or assume external 11.14 viewers perform this correction.

## Minimal native pattern

```mermaid
xychart-beta
    title "Profile means"
    x-axis [P1, P2, P3]
    y-axis "Mean" 0 --> 5
    bar [4.2, 1.5, 3.0]
    line [4.2, 1.5, 3.0]
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
