# Mermaid 11.14.0 native er reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/entityRelationshipDiagram.md
Local exact source: `upstream/entityRelationshipDiagram.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `erDiagram`. A relationship is entity, left cardinality, identifying/non-identifying line, right cardinality, entity, colon, label.
- Cardinalities include `||` exactly one, `o|` zero or one, `o{` zero or more, `|{` one or more (mirror at the left endpoint). Lines `--` and `..` have distinct identification meaning.
- Attributes use `type name` with optional PK/FK/UK key markers and quoted comments. Entity attribute blocks use braces.
- Do not substitute class inheritance arrows for ER cardinality. Keep entity names, key markers and relationship labels distinct.
- Direction/styling support must follow this pinned version; do not infer later ER syntax from current online documentation.

## Minimal native pattern

```mermaid
erDiagram
    CUSTOMER ||--o{ ORDER : places
    CUSTOMER {
        int id PK
        string name
    }
    ORDER {
        int id PK
        int customerId FK
    }
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
