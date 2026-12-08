# Mermaid 11.14.0 native sequence reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/sequenceDiagram.md
Local exact source: `upstream/sequenceDiagram.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `sequenceDiagram`. Declare participants to control lifeline order; aliases use `participant ID as Label`.
- `A->>B: message` is solid with arrowhead; `A-->>B: message` is dotted. The sender and receiver must match the reference.
- Notes use `Note right of A: text`, `Note left of A: text`, or `Note over A,B: text`.
- Fragments use `loop ... end`, `alt ... else ... end`, `opt ... end`, `par ... and ... end`, `critical ... option ... end`, or `break ... end`.
- Activation is `activate A`/`deactivate A`, or the documented arrow suffix `+`/`-`. Balance activations.
- Do not turn message labels or notes into flowchart nodes. Use `autonumber` for message numbering. Newer version-only arrow forms must not be inferred from current web examples.

## Minimal native pattern

```mermaid
sequenceDiagram
    participant A as Alice
    participant B as Bob
    A->>B: Request
    B-->>A: Reply
    Note right of B: Processing
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
