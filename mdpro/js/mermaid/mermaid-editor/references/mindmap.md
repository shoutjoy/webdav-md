# Mermaid 11.14.0 native mindmap reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/mindmap.md
Local exact source: `upstream/mindmap.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `mindmap` and indentation for hierarchy. Keep the root and siblings consistently indented.
- Native node shapes include square brackets, parentheses, double parentheses, bang/cloud/hexagon forms documented in the full source.
- Text at the same indentation is a sibling; deeper indentation is a child. Do not replace the tree with flowchart edges.
- Icons require available external icon resources. Do not add icon syntax when resources have not been registered.

## Minimal native pattern

```mermaid
mindmap
  root((Topic))
    Branch A
      Leaf A1
    Branch B
      Leaf B1
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
