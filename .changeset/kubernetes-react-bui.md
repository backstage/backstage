---
'@backstage/plugin-kubernetes-react': patch
---

The Kubernetes components now use Backstage UI instead of Material UI, except for the YAML view. Logs use the new log viewer for Backstage UI. Resource details now open in a dialog instead of a drawer. The button for it is next to the expand button of the row instead of inside it. Resource fields are shown with their original names, such as `minReadySeconds`, and nested values as a tree.
