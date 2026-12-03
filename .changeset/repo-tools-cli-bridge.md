---
'@backstage/repo-tools': patch
---

The `backstage-repo-tools` CLI now runs through the standard Backstage CLI module system. All commands and options are invoked in the same way as before, but the help output for the top-level command and command groups now uses the same format as the Backstage CLI. Commands that have moved to CLI modules may now exit with a code other than 1 for some failures, for example 74 for invalid input, so scripts that check for an exit code of exactly 1 should check for any non-zero code instead.
