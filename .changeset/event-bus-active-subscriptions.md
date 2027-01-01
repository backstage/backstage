---
'@backstage/plugin-events-backend': patch
---

Fixed a bug where the event bus cleanup could remove subscriptions that were still in use after a period without any events, causing those subscribers to miss events. This only affected installations using PostgreSQL.
