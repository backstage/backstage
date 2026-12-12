---
'@backstage/backend-defaults': patch
---

Built-in URL readers now pass cancellation signals on to their repository metadata and archive requests. This lets in-flight reads in the GitHub, Bitbucket Cloud, Bitbucket Server, Gitea, Gerrit and Harness readers stop when a caller cancels them, including glob searches started by catalog processing, instead of continuing in the background.
