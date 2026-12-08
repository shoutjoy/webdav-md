# Mermaid 11.14.0 native flowchart reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/flowchart.md
Local exact source: `upstream/flowchart.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `flowchart` or `graph` plus TD/TB/BT/LR/RL. IDs are separate from display labels.
- Quote display text containing spaces, punctuation, parentheses or reserved-looking text. For embedded quotes use the documented HTML entity form rather than opening a second string.
- Edges: `-->`, `---`, `-.->`, `==>`. Labels may use `A -->|"label"| B`.
- Groups use `subgraph SG1["Title"]` followed by lines and a matching `end`. Do not leave groups open.
- A lowercase bare `end` may terminate a group; use an ID such as Finish and a quoted label. Adjacent `o` or `x` after an edge can change the arrow type.
- `classDef`, `class`, `style`, and `linkStyle` are flowchart styling constructs, not universal statements for every diagram language. Avoid executable click callbacks.

## Minimal native pattern

```mermaid
flowchart TD
    A["Input (raw)"]
    B{"Valid?"}
    C["Process"]
    D["End"]
    A --> B
    B -->|"yes"| C
    B -->|"no"| D
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
