# Mermaid 11.14.0 native ishikawa reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/ishikawa.md
Local exact source: `upstream/ishikawa.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `ishikawa-beta` followed by the problem/event text on the first content line.
- Subsequent causes and nested causes are defined by indentation.
- Do not use flowchart arrows, explicit graph nodes or mindmap shape syntax. Keep the event and causes distinct.

## Minimal native pattern

```mermaid
ishikawa-beta
    Delayed release
    Process
        Slow review
    Equipment
        Build failure
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
