# Mermaid 11.14.0 native state reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/stateDiagram.md
Local exact source: `upstream/stateDiagram.md`. License: `upstream/LICENSE`.

## Native construction rules

- Prefer `stateDiagram-v2`. Transitions use `State1 --> State2 : label`. `[*]` denotes initial/final pseudo-states.
- Human-readable names can use `state "Label" as ID`. Composite states use `state ID { ... }`.
- Choice/fork/join use the documented `<<choice>>`, `<<fork>>`, `<<join>>` state annotations.
- Concurrency inside a composite state uses `--`. Use matching braces and valid transition endpoints.
- Do not mix flowchart shape delimiters or sequence fragment syntax into states. Quoted state labels are not IDs.

## Minimal native pattern

```mermaid
stateDiagram-v2
    [*] --> Idle
    state "Work in progress" as Working
    Idle --> Working : start
    Working --> [*] : finish
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
