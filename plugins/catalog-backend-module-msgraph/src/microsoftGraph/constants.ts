/*
 * Copyright 2020 The Backstage Authors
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
 * The (primary) user email. Also used by the Microsoft auth provider to resolve the User entity.
 *
 * @public
 */
export const MICROSOFT_EMAIL_ANNOTATION = 'microsoft.com/email';

/**
 * The tenant id used by the Microsoft Graph API
 *
 * @public
 */
export const MICROSOFT_GRAPH_TENANT_ID_ANNOTATION =
  'graph.microsoft.com/tenant-id';

/**
 * The group id used by the Microsoft Graph API
 *
 * @public
 */
export const MICROSOFT_GRAPH_GROUP_ID_ANNOTATION =
  'graph.microsoft.com/group-id';

/**
 * The user id used by the Microsoft Graph API
 *
 * @public
 */
export const MICROSOFT_GRAPH_USER_ID_ANNOTATION = 'graph.microsoft.com/user-id';

/**
 * The user's job title, as returned by the Microsoft Graph API
 *
 * @public
 */
export const MICROSOFT_GRAPH_USER_JOB_TITLE_ANNOTATION =
  'graph.microsoft.com/job-title';

/**
 * The user's office location, as returned by the Microsoft Graph API
 *
 * @public
 */
export const MICROSOFT_GRAPH_USER_OFFICE_LOCATION_ANNOTATION =
  'graph.microsoft.com/office-location';
