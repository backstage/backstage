---
'@backstage/plugin-catalog-backend-module-gcp': patch
---

The module can now publish catalog entity changes to a Google Pub/Sub topic, which is experimental. Configure it with `catalog.changesConsumingGooglePubSubPublisher.targetTopicName`. The GKE entity provider is now only set up when `catalog.providers.gcp.gke` is configured, instead of failing at startup when it isn't, so the module can be installed for publishing changes alone. See the [catalog configuration docs](https://backstage.io/docs/features/software-catalog/configuration#publishing-changes-to-google-pubsub) for details.
