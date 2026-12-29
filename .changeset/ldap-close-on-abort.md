---
'@backstage/plugin-catalog-backend-module-ldap': patch
---

Fixed an issue where an LDAP server that stopped responding could block the scheduled refresh of the LDAP entity provider until the backend was restarted. The refresh now closes its LDAP connections when the task times out or the backend shuts down, so that the next refresh can run. `LdapClient.create` accepts an optional `signal` option for the same purpose.
