# Mermaid 11.14.0 native class reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/classDiagram.md
Local exact source: `upstream/classDiagram.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `classDiagram`, class IDs, `class ID { ... }`, and one member per line. Methods include parentheses; attributes do not.
- Visibility: `+` public, `-` private, `#` protected, `~` package/internal. Generics use the documented tilde syntax rather than HTML angle brackets.
- Relationships include inheritance `<|--`, composition `*--`, aggregation `o--`, association `-->`, dependency `..>`, realization `..|>`.
- Multiplicities are quoted near endpoints, e.g. `Customer "1" --> "many" Order`. Relationship labels follow a colon.
- Namespaces and class bodies need matching closing braces. Notes use the class-diagram grammar, not sequence notes. Preserve method signatures and relationship endpoints.

## Minimal native pattern

```mermaid
classDiagram
    class Animal {
        +int age
        +move()
    }
    class Dog
    Animal <|-- Dog : inherits
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
