# Mermaid 11.14.0 native treeview reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/treeView.md
Local exact source: `upstream/treeView.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use exact case `treeView-beta` in this 11.14 target.
- Each item is quoted text; indentation creates nested folder/file structure.
- Do not add flowchart edges, mindmap shape delimiters or treemap leaf numeric values. This diagram type was introduced in 11.14.

## Minimal native pattern

```mermaid
treeView-beta
    "packages"
        "mermaid"
            "src"
        "parser"
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
