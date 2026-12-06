# Mermaid 11.14.0 native kanban reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/kanban.md
Local exact source: `upstream/kanban.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `kanban`. Columns are IDs with bracket labels. Indented task IDs and labels belong to the preceding column.
- Task metadata uses the documented `@{ ... }` form with supported keys such as assigned, ticket, priority.
- Priority values are documented enums, not arbitrary styling commands. Keep task IDs unique.
- Indentation matters; do not replace columns/tasks with flowchart arrows. Ticket links require the documented configuration.

## Minimal native pattern

```mermaid
kanban
    todo[Todo]
        task1[Write specification]
    doing[In progress]
        task2[Implement]
    done[Done]
        task3[Review]
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
