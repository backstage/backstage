---
'@backstage/plugin-events-node': patch
---

Set `instances: 'all'` when subscribing to deliver each event to every active instance of the subscriber. By default, instances with the same subscriber ID continue to share the work.

**BREAKING PRODUCERS**: If you provide a custom `EventsService`, make sure it delivers each event to every subscribed instance when `instances: 'all'` is set. The Signals backend relies on this behavior to reach clients connected to different instances.
