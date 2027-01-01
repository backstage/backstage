---
'@backstage/repo-tools': minor
---

**BREAKING**: Generated OpenAPI clients are now named after the title of the spec, normally the plugin ID, as `<PluginId>Client` instead of `DefaultApiClient`. The frontend and backend clients, `<PluginId>FrontendClient` and `<PluginId>BackendClient`, are opt-in: pass `--client-runtimes frontend` or `--client-runtimes backend` when generating. The frontend client sends requests to `plugin://` URLs that the app's `FetchApi` resolves, the backend client uses the discovery and auth services and requires the credentials to make each request on behalf of, and the isomorphic client keeps the previous discovery and fetch based behavior.

To migrate, regenerate your client and switch from `DefaultApiClient` to `<PluginId>Client` for an unchanged setup.
