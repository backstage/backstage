---
'@backstage/cli-common': minor
---

The `run` helper now rejects with a new `SignalError` from `waitForExit()` when the child process is terminated by a signal, instead of resolving as if it had succeeded. `runOutput` attaches `stdout` and `stderr` to the error as well, and `runCheck` returns `false`, just like for a non-zero exit code.
