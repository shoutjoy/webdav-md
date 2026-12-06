# Mermaid 11.14.0 native wardley reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/wardley.md
Local exact source: `upstream/wardley.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `wardley-beta`. Anchors/components have names and [visibility,evolution] normalized coordinates.
- Links use the documented dependency arrow, with component names rather than flowchart bracket IDs.
- Evolution/movement uses `evolve Component targetEvolution`; preserve supplied positions and targets.
- Use only pinned documented decorators, pipelines, notes and stage syntax. This is an evolving beta grammar introduced in 11.14.

## Minimal native pattern

```mermaid
wardley-beta
    title Value chain
    anchor User [0.95, 0.60]
    component App [0.75, 0.50]
    component Database [0.40, 0.70]
    User -> App
    App -> Database
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
