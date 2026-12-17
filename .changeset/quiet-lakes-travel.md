---
'@backstage/plugin-events-node': patch
---

Set `delivery: 'fanout'` when subscribing to deliver each event to every active instance of the subscriber. By default, instances with the same subscriber ID continue to share the work.
