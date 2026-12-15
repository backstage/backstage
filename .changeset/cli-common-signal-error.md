---
'@backstage/cli-common': minor
---

**BREAKING**: `waitForExit()` now rejects when a child process is terminated by a signal.

The `run` helper rejects with a `SignalError` instead of resolving successfully. `runOutput` attaches `stdout` and `stderr` to the error, and `runCheck` returns `false`.
