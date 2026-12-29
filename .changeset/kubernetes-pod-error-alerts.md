---
'@backstage/plugin-kubernetes-react': patch
---

Pod log and event errors now use Backstage UI alerts. Dismissals are saved separately for logs and events in the browser’s `localStorage`. Previously dismissed messages may reappear.
