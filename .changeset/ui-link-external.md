---
'@backstage/ui': patch
---

Added an `external` prop to `Link`. External links get `rel="noreferrer noopener"` unless you pass your own `rel`, and show an external link icon after the link text. The icon is a link of its own that opens the destination in a new tab. The link itself keeps opening in the current tab, following [WCAG technique G200](https://www.w3.org/WAI/WCAG22/Techniques/general/G200); pass `target="_blank"` to open it in a new tab instead. By default (`external="auto"`), links whose `href` starts with `http://` or `https://` are treated as external, while other schemes such as `mailto:` and `tel:` are not. Use `external="always"` (or `true`) to treat any link as external, and `external="no"` (or `false`) to opt out, for example for `https://` links that should stay plain.

**Affected components:** Link
