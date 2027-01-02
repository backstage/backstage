---
id: react-accessibility
title: Filter Predicate Editor Accessibility
sidebar_label: Accessibility
description: Keyboard use and screen reader announcements in the filter predicate editor
---

The filter editor is built from Backstage UI and
[React Aria](https://react-spectrum.adobe.com/react-aria/) components, and can
be used fully with a keyboard and a screen reader. This page describes what
users can expect, and what you need to provide.

## What you need to provide

- **A label.** Give the editor a `label` that says what the filter is for, such
  as "Entity filter", or point `aria-labelledby` at a visible heading. Each mode
  uses it to name its region.
- **Field labels that make sense on their own.** Screen readers read conditions
  as "field, operator, value", so prefer "Owner" to "spec.owner".
- **Labels in custom value editors.** See
  [Replace a value editor](./react-customizing.md#replace-a-value-editor).

## Keyboard

All modes follow the usual pattern: `Tab` moves between controls, and `Enter`
or `Space` activates them. Pickers and menus open with `Enter`, `Space` or the
down arrow, and close with `Escape`.

The mode menu at the top of the editor is a button named after the current
mode, such as "Editor view: Simple".

### Simple mode

| Key                     | Action                          |
| ----------------------- | ------------------------------- |
| Arrow keys              | Move between chips.             |
| `Enter`                 | Open the focused chip's editor. |
| `Delete` or `Backspace` | Remove the focused chip.        |
| `Escape`                | Close a chip's editor.          |

In the **Filter** menu, typing searches the fields. When a field is picked, its
editor opens straight away, with focus on the value, or on the operator when it
takes no value.

### Advanced mode

Each group and condition has an actions menu, so everything that can be done by
dragging in other tools can be done from the keyboard here, including **Move
up**, **Move down** and **Move to group**. When a condition or group is
removed, focus moves to the next item in the group, or the previous one if it
was the last, or to the group's **Add condition** button if the group is now empty.

### JSON mode

The text is checked when the user selects **Apply**, presses `Cmd+Enter` or
`Ctrl+Enter`, or moves focus out of the field. A hint under the field says how to
apply changes, and screen readers announce it as the field's description.
**Apply** is turned off while there's nothing new to apply. After it's used,
focus returns to the field, where any error is announced.

## Announcements

The editor tells screen reader users about changes that happen out of sight,
using a polite live region:

- Changes to the filter, such as "Filter added", "Condition moved to Group 1"
  or "All filters cleared".
- The number of matches, when you pass `matchCount`. The count is announced
  half a second after it stops changing, so fast typing doesn't produce a
  stream of numbers.
- Errors in the **JSON** mode, which are announced straight away.

Incomplete conditions show their error next to the condition, linked so that
it's read along with it.
