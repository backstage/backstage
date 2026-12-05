---
'@backstage/core-app-api': patch
---

Fixed translations showing up as raw message keys, such as `aboutCard.title`, when more than one translation ref uses the same ID. This could happen when an app defines its own translation ref with the same ID as a plugin, or when an app contains duplicate versions of a plugin package. The default messages of every such ref are now available, rather than only those of the ref that happened to be used first. A warning is now logged to the console when this happens, listing any messages whose default text conflicts between the refs.
