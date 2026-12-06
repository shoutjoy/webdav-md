# Mermaid 11.14.0 native block reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/block.md
Local exact source: `upstream/block.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `block-beta` for the app target. `columns N` defines the grid; blocks occupy cells.
- A block can span columns with `ID:span`. `space` reserves space; `space:span` reserves multiple cells.
- Composite blocks use `block:ID ... end`. Ensure declared spans fit the intended grid.
- Shapes and connections must follow block-diagram grammar. Do not assume every flowchart layout directive works here.

## Minimal native pattern

```mermaid
block-beta
    columns 3
    A["Input"] B["Process"] C["Output"]
    A --> B
    B --> C
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
