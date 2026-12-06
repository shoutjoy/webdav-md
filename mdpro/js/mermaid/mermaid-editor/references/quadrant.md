# Mermaid 11.14.0 native quadrant reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/quadrantChart.md
Local exact source: `upstream/quadrantChart.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use exact `quadrantChart`, optional title and axis endpoint labels, then quadrant-1 through quadrant-4 text.
- A point is `Label: [x, y]` with normalized coordinates between 0 and 1. This is not an XY numeric-range chart.
- Axis syntax is `x-axis low --> high` and `y-axis low --> high`, not category arrays.
- Preserve point coordinates. Styling may use the documented point attributes/class definitions rather than invented series statements.

## Minimal native pattern

```mermaid
quadrantChart
    title Priorities
    x-axis Low effort --> High effort
    y-axis Low impact --> High impact
    quadrant-1 Plan
    quadrant-2 Act
    quadrant-3 Review
    quadrant-4 Defer
    Item A: [0.3, 0.8]
    Item B: [0.7, 0.4]
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
