---
'@backstage/ui': patch
---

Added support for resizing BUI table columns with a pointer or keyboard through the new `isResizable` column option.

When composing a table from primitives, wrap `TableRoot` in the exported `ResizableTableContainer` to use resizable columns.

**Affected components:** Table
