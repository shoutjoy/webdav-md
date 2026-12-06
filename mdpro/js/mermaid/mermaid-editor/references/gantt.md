# Mermaid 11.14.0 native gantt reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/gantt.md
Local exact source: `upstream/gantt.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `gantt`, a title, `dateFormat`, optional `axisFormat`, and named sections.
- A task is `Task label :metadata`. Metadata can contain `done`, `active`, `crit`, `milestone`, task ID, start date/`after ID`, end date or duration.
- Task IDs are referenced by dependencies; display labels are not IDs. Durations need documented units such as d or h.
- `excludes weekends` is supported; do not invent `excludes weekdays`. Dates must match dateFormat.
- Preserve original dates and durations. Do not silently resolve unknown or conflicting dates by inventing values.

## Minimal native pattern

```mermaid
gantt
    title Release plan
    dateFormat YYYY-MM-DD
    section Build
    Design :a1, 2026-01-01, 3d
    Implement :a2, after a1, 5d
    Ship :milestone, after a2, 0d
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
