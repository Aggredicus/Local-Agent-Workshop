# Workshop design reference

Use the [four editable workspaces](https://www.figma.com/design/NcZlzj5WbFWs0n2KI3UNsc/Workshop?node-id=2-167) and [component sheet](https://www.figma.com/design/NcZlzj5WbFWs0n2KI3UNsc/Workshop?node-id=2-73) for design reviews. The [handoff](https://www.figma.com/design/NcZlzj5WbFWs0n2KI3UNsc/Workshop?node-id=2-458) lists token values, type and motion.

| Figma component | Implementation |
| --- | --- |
| Workspace switcher, 2:74 / 91 / 108 / 125 | modes.html nav, modes.js switchMode, aria-current |
| Chat composer, 2:142 | #compose, model selection and cancel |
| Primary action, 2:150 | .primary |
| Agent row, 2:152 | #team details |
| Brand, 2:158 | bloom.svg |
| Chat, 2:167 | #chat, orbit.svg |
| 3D Studio, 2:300 | #studio, studio.html and studio.source.js |
| Computer, 2:353 | #computer and the separate Freefall window |
| Swarm, 2:401 | #swarm and the existing Ask scheduler |

The Figma Workshop collection exposes CSS syntax for each variable. Edit the Figma values and the reviewed snapshot in design-tokens.json together, then update tokens.css. Run node test-tokens.mjs to check the CSS against that snapshot. This is a manual design handoff. The test cannot detect unpublished changes in Figma.

Use DM Sans on the canvas and Segoe UI or the platform sans in the app to avoid remote font requests. Allow text to reflow at smaller widths. The switcher remains visible as the old workspace recedes and the next one comes forward. Six intersecting circles articulate the transition. At reduced motion the switch is immediate. The native bar stays independent so changing modes never grants control or dismisses a pending review.
