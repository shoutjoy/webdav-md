# Mermaid 11.14.0 native venn reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/venn.md
Local exact source: `upstream/venn.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `venn-beta`. Declare sets with unique IDs and optional labels.
- Overlaps use `union A,B["Label"]` with previously declared sets. Use only documented sizing/text/styling syntax from the full source.
- Do not invent mathematical set expressions or XY plot commands as Mermaid statements. This is an evolving beta grammar.

## Minimal native pattern

```mermaid
venn-beta
    title "Overlap"
    set A["Alpha"]
    set B["Beta"]
    union A,B["Shared"]
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
