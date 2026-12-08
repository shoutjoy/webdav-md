# Mermaid 11.14.0 native journey reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/userJourney.md
Local exact source: `upstream/userJourney.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `journey`, optional title, section headings, then `Task name: score: actor1, actor2`.
- The native score scale is 1 to 5. Use the supplied scores; do not substitute quantities from other chart scales.
- Actors are comma-separated text after the second colon. This is not CSV source,target,value syntax.
- Keep the order of sections and tasks. Do not draw task labels as graph nodes or use XY axis statements.

## Minimal native pattern

```mermaid
journey
    title Working day
    section Preparation
      Make tea: 5: Me
      Review work: 3: Me, Team
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
