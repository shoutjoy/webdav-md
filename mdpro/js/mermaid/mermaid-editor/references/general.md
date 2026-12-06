# Mermaid 11.14.0 native syntax foundation

This guide is an MDpro-authored concise adaptation of the MIT-licensed official Mermaid documentation, pinned to release `mermaid@11.14.0`, commit `2b9d054d622101a727b03c5d47a15f3bd98125fa`. Exact upstream documents, their source URLs, SHA-256 digests and the original MIT license are packaged beside this guide. Official repository: https://github.com/mermaid-js/mermaid . Current online docs may describe newer features; the app targets 11.14.0.

## Choose a language before writing its body

Each Mermaid code block contains one complete diagram. Use the correct case-sensitive declaration and that language's grammar. Do not blend statements from different diagram languages.

| Visual task | Declaration | Native body pattern |
| --- | --- | --- |
| Process, decision or node network | flowchart TD/LR | IDs, quoted labels and directed edges |
| Messages between lifelines | sequenceDiagram | participants, A->>B: message, notes/fragments |
| Class members/inheritance | classDiagram | class braces and relationship arrows |
| States and transitions | stateDiagram-v2 | states, --> transitions, [*] |
| Database entities/cardinality | erDiagram | entity attribute braces and cardinality edges |
| Dated tasks/dependencies | gantt | dateFormat, section, task metadata |
| Numeric-axis line/bar chart | xychart-beta | x-axis, y-axis, line [numbers], bar [numbers] |
| Slices of one quantity | pie | quoted label : number |
| Four-quadrant positions | quadrantChart | normalized [x,y] coordinates |
| Radial hierarchy | mindmap | indented tree |
| Directory-like hierarchy | treeView-beta | quoted indented items |
| Proportional hierarchy | treemap-beta | quoted parents and numeric leaves |
| Time periods and events | timeline | period : event |
| Experience task scores | journey | task : score : actors |
| Git commit history | gitGraph | commit, branch, checkout, merge |
| Weighted flow between labels | sankey-beta | exactly three CSV fields per row |
| Grid of blocks | block-beta | columns, blocks, optional edges |
| Binary field layout | packet-beta | inclusive bit range : quoted label |
| Task columns | kanban | column IDs and indented tasks |
| Infrastructure ports/groups | architecture-beta | group/service/port-specific edges |
| Engineering requirements | requirementDiagram | requirement/element blocks and relationships |
| C4 software structure | C4Context / other documented C4 headers | documented macros with ordered arguments |
| Multiaxis curve comparison | radar-beta | axis declarations, curve ID{numbers} |
| Set overlaps | venn-beta | set, union |
| Cause-and-effect fishbone | ishikawa-beta | indented event/causes |
| Visibility/evolution map | wardley-beta | anchors/components with coordinates |

## Shared construction constraints

- Preserve the supplied diagram type, title, language, labels, data, endpoints, ordering and groups. Do not invent categories, numbers, dependencies or branches to get a successful parse.
- A declaration selects its grammar. Flowchart node shapes/classDef rules do not automatically apply to sequence, XY, ER or other languages. Use the selected type guide for details.
- Keep complete matching braces, brackets, parentheses, double quotes, group/fragment `end` statements and Markdown code fences. Use one statement per line for unambiguous generation.
- A native Mermaid comment starts with `%%`. Place optional comments on their own lines. An MDpro `%% points true` or `%% legend [...]` line is metadata, not a native chart command.
- Separate an ASCII identifier from its human-readable label where the language supports aliases. Quote flowchart labels containing punctuation, reserved words, parentheses or spaces. Use that language's own quoting rules rather than applying a flowchart-wide rewrite to other languages.
- Optional YAML front matter is between opening/closing `---` lines at the very start of the Mermaid source. Diagram configuration is under `config:`. Use exact documented configuration keys and value types. A configuration setting is not a body statement.
- Do not generate JavaScript callbacks or executable HTML as a substitute for unsupported syntax. Use native theme configuration and the app's documented comment extensions.
- For numeric arrays, preserve finite numeric values, signs and decimal precision. Keep category/series lengths consistent. Never insert zero for unreadable or missing data.

## Version boundary and MDpro customization

The 11.14 XY grammar uses unnamed `line [numbers]` and `bar [numbers]`; multiple plots can coexist. The native `showDataLabel` and `showDataLabelOutsideBar` options are available. Named XY series/automatic legends are later (11.17+), and per-point inline text is later (11.16+). Do not copy those later features into 11.14 source. The app's separate skill documents portable optional legend, circular markers, bar labels and grouped bars as %% comments. Native syntax is the foundation; app metadata is an additional layer.

## Validation discipline

Validate the exact prepared source that the app sends to the installed native parser, after MDpro comment preprocessing. A prompt or copied example is not proof of valid syntax. On an error, use the parser's actual message and the selected official type reference, keep the user's data, and make a bounded syntax correction. If validation still fails, report that failure and retain the source for editing; do not call it validated or silently switch chart types. Parser acceptance does not prove visual fidelity or semantic correctness.
