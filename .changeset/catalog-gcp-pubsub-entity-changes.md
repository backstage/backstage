---
'@backstage/plugin-catalog-backend-module-gcp': patch
---

The module can now publish catalog entity changes to a Google Pub/Sub topic, which is experimental. Configure it with `catalog.changesConsumingGooglePubSubPublisher.targetTopicName`. When publishing is configured and `catalog.providers.gcp.gke` isn't, the GKE entity provider is no longer set up, so the module can be installed for publishing changes alone. See the [catalog configuration docs](https://backstage.io/docs/features/software-catalog/configuration#publishing-changes-to-google-pubsub) for details.
