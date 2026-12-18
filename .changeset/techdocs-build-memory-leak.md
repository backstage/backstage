---
'@backstage/plugin-techdocs-backend': patch
---

Fixed a memory leak when TechDocs builds docs locally. A failed build kept a timer running forever that logged a progress message every 10 seconds. With a custom build log transport, every build request also left a reference behind. On instances where builds fail often, memory kept growing until the backend ran out of heap.
