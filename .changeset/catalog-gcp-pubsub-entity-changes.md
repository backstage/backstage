---
'@backstage/plugin-catalog-backend-module-gcp': patch
---

Added an experimental module, exported from `@backstage/plugin-catalog-backend-module-gcp/alpha`, that publishes catalog entity changes to a Google Pub/Sub topic. Configure it with `catalog.changesConsumingGooglePubSubPublisher.targetTopicName`. See the [catalog configuration docs](https://backstage.io/docs/features/software-catalog/configuration#publishing-changes-to-google-pubsub) for details.
