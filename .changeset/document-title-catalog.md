---
'@backstage/plugin-catalog-react': patch
'@backstage/plugin-catalog': patch
---

In the new frontend system, the entity page now sets the browser's document title through the app's document title support instead of `react-helmet`. The title shows the selected entity content tab, then the entity name, then the app title, for example `CI/CD | my-service | Backstage`. Content at the entity's index route, such as the overview tab, adds no segment of its own, so the overview shows as `my-service | Backstage`. Entity pages that use a header from `EntityHeaderBlueprint` keep setting the title through `react-helmet`, so that the header's own title keeps including the selected tab.
