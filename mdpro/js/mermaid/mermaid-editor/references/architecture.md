# Mermaid 11.14.0 native architecture reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/architecture.md
Local exact source: `upstream/architecture.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `architecture-beta`. Groups use `group id(icon)[Title]` with optional `in parent`.
- Services use `service id(icon)[Title]` with optional `in group`. Built-in icons include cloud/database/disk/internet/server.
- An edge specifies endpoint ports: `leftId:R -- L:rightId`; use T/B/L/R and documented arrow forms.
- Junctions use `junction id` and optional grouping. Reference existing IDs and groups.
- External icon packs require registration; do not invent icon identifiers. This is not C4 function-call syntax or ordinary flowchart grammar.

## Minimal native pattern

```mermaid
architecture-beta
    group api(cloud)[API]
    service db(database)[Database] in api
    service server(server)[Server] in api
    db:L -- R:server
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
