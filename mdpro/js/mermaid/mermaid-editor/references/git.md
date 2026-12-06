# Mermaid 11.14.0 native git reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/gitgraph.md
Local exact source: `upstream/gitgraph.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use exact case `gitGraph`. `commit` creates a commit on the active branch; `branch name` and `checkout name` control branches.
- Custom IDs use `commit id: "value"`. Commit type uses documented NORMAL/REVERSE/HIGHLIGHT values.
- `merge name` merges an existing other branch into the current branch. Do not merge a branch with itself.
- Cherry-pick uses the documented commit ID syntax and constraints. Do not fabricate a commit history from mere process arrows.
- Commit IDs must be unique. Preserve branch names, branch order, checkout context and merge parents.

## Minimal native pattern

```mermaid
gitGraph
    commit id: "initial"
    branch develop
    checkout develop
    commit id: "feature"
    checkout main
    merge develop
    commit id: "release"
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
