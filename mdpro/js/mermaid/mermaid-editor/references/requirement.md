# Mermaid 11.14.0 native requirement reference

Target: Mermaid 11.14.0. This is a concise adaptation of the official MIT documentation at commit 2b9d054d622101a727b03c5d47a15f3bd98125fa.
Official source: https://raw.githubusercontent.com/mermaid-js/mermaid/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax/requirementDiagram.md
Local exact source: `upstream/requirementDiagram.md`. License: `upstream/LICENSE`.

## Native construction rules

- Use `requirementDiagram`. Requirements and elements use named blocks with closing braces.
- Requirement fields include id, text, risk and verifymethod. Risk is low/medium/high; verification methods are the documented analysis/demonstration/inspection/test enums.
- Requirement kinds include requirement, functionalRequirement, interfaceRequirement, performanceRequirement, physicalRequirement, designConstraint.
- Relationships use `left - satisfies -> right` (or contains/copies/derives/refines/traces/verifies as documented).
- Do not invent field names or use class inheritance syntax. Preserve requirement identifiers and verification semantics.

## Minimal native pattern

```mermaid
requirementDiagram
    requirement req1 {
        id: 1
        text: The system records changes.
        risk: low
        verifymethod: test
    }
    element app {
        type: application
    }
    app - satisfies -> req1
```

Use this pattern only for grammar. Replace example labels and quantities with the actual user data; preserve the requested type, relationships and semantics. Never add an unsupported statement to make a visual decoration. MDpro optional features are ordinary %% comments from the app skill and must not be presented as native Mermaid syntax. Validate the prepared source with the installed parser before accepting it.
