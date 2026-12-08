# Mermaid 11.14.0 native timeline reference

Target: Mermaid 11.14.0. This guide adapts the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/timeline.md
Local exact source: `upstream/timeline.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `timeline`, optional `title`, then period labels followed by colon and event text.
- Multiple events for one period can appear as additional colon-separated events or continuation lines beginning with a colon.
- Sections group related periods. Preserve the chronology and event labels rather than turning dates into invented numeric chart values.
- Period text need not be a machine-readable date. This is not Gantt task duration syntax or XY line/bar syntax.
- Indentation and colons carry structure. Do not use flowchart arrow/node syntax to encode the events.

## Minimal native pattern

```mermaid
timeline
    title Milestones
    section Early
        2024 : First release
             : Documentation
    section Later
        2025 : Expansion
```

Use this pattern only for grammar and substitute the actual user content. Keep MDpro optional extensions in separate %% comments; never label them native grammar. Validate prepared source with the installed parser before accepting it.
