---
'@backstage/repo-tools': minor
---

The `backstage-repo-tools` CLI now runs through the standard Backstage CLI module system. The help output for the top-level command and command groups now uses the same format as the Backstage CLI. Commands that have moved to CLI modules may now exit with a code other than 1 for some failures, for example 74 for invalid input, so scripts that check for an exit code of exactly 1 should check for any non-zero code instead.

The `api-reports` command now generates TypeScript reports directly from source using its own TypeScript compiler. Regenerate your reports and review the new format. Remove `--tsc` and `--omit-messages` (`-o`) from scripts. Use TypeDoc separately to replace `--docs`.
