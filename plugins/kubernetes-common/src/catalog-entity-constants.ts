/*
 * Copyright 2023 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * The annotation key used to identify Kubernetes resources in Backstage.
 * This constant represents the standard annotation 'backstage.io/kubernetes-id'
 * which links catalog entities to their corresponding Kubernetes resources.
 *
 * @public
 */
export const KUBERNETES_ANNOTATION = 'backstage.io/kubernetes-id';

/**
 * Annotation used to specify a Kubernetes label selector query for filtering resources.
 * When this annotation is added to a catalog entity, it defines criteria for selecting
 * Kubernetes resources based on their labels.
 *
 * @public
 *
 * @remarks
 * The value of this annotation should be a valid Kubernetes label selector query string.
 * For example: 'app=my-app,environment=production'
 */
export const KUBERNETES_LABEL_SELECTOR_QUERY_ANNOTATION =
  'backstage.io/kubernetes-label-selector';

/**
 * Annotation used to control how Kubernetes resources are grouped within each
 * cluster on the entity page.
 *
 * @public
 *
 * @remarks
 * Supported values are `namespace` (one group per namespace) and `type`
 * (groups for workloads, networking, configuration and storage). Any other
 * value, or omitting the annotation, lists resources without grouping.
 */
export const KUBERNETES_GROUP_BY_ANNOTATION =
  'backstage.io/kubernetes-group-by';

/**
 * Annotation for specifying the API server of a Kubernetes cluster
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_API_SERVER = 'kubernetes.io/api-server';

/**
 * Annotation for specifying the Certificate Authority of an API server for a Kubernetes cluster
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_API_SERVER_CA =
  'kubernetes.io/api-server-certificate-authority';

/**
 * Annotation for specifying the auth provider for a Kubernetes cluster
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_AUTH_PROVIDER =
  'kubernetes.io/auth-provider';

/**
 * Annotation for specifying the oidc provider used to get id tokens for a Kubernetes cluster
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_OIDC_TOKEN_PROVIDER =
  'kubernetes.io/oidc-token-provider';

/**
 * Annotation for specifying boolean value for skip metric lookup.
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_SKIP_METRICS_LOOKUP =
  'kubernetes.io/skip-metrics-lookup';

/**
 * Annotation for specifying boolean value for skip tls verify.
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_SKIP_TLS_VERIFY =
  'kubernetes.io/skip-tls-verify';

/**
 * Annotation for specifying the dashboard url for a Kubernetes cluster.
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_DASHBOARD_URL =
  'kubernetes.io/dashboard-url';

/**
 * Annotation for specifying the dashboard app for a Kubernetes cluster.
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_DASHBOARD_APP =
  'kubernetes.io/dashboard-app';

/**
 * Annotation for specifying the dashboard app parameters for a Kubernetes cluster.
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_DASHBOARD_PARAMETERS =
  'kubernetes.io/dashboard-parameters';

/**
 * Annotation for specifying the assume role use to authenticate with AWS.
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_AWS_ASSUME_ROLE =
  'kubernetes.io/aws-assume-role';

/**
 * Annotation for selecting credentials configured for an AWS account.
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_AWS_ACCOUNT_ID =
  'kubernetes.io/aws-account-id';

/**
 * Annotation for specifying the AWS ID of a cluster when signing STS tokens
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_AWS_CLUSTER_ID =
  'kubernetes.io/x-k8s-aws-id';

/**
 * Annotation for specifying an external id when communicating with AWS
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_AWS_EXTERNAL_ID =
  'kubernetes.io/aws-external-id';

/**
 * Annotation for specifying the microsoft authorization scope for Microsoft Entra ID
 *
 * @public
 */
export const ANNOTATION_KUBERNETES_MICROSOFT_ENTRA_ID_SCOPE =
  'kubernetes.io/microsoft-entra-id-scope';
