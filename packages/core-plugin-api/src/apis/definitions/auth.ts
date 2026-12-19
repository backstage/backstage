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

/* Preserve both the value and the namespaced types of the original export. */
/* eslint-disable @typescript-eslint/no-redeclare */

import * as frontend from '@backstage/frontend-plugin-api';

/**
 * @public
 * @deprecated Use `AuthProviderInfo` from `@backstage/frontend-plugin-api` instead.
 */
export type AuthProviderInfo = frontend.AuthProviderInfo;

/**
 * @public
 * @deprecated Use `OAuthScope` from `@backstage/frontend-plugin-api` instead.
 */
export type OAuthScope = frontend.OAuthScope;

/**
 * @public
 * @deprecated Use `AuthRequestOptions` from `@backstage/frontend-plugin-api` instead.
 */
export type AuthRequestOptions = frontend.AuthRequestOptions;

/**
 * @public
 * @deprecated Use `OAuthApi` from `@backstage/frontend-plugin-api` instead.
 */
export type OAuthApi = frontend.OAuthApi;

/**
 * @public
 * @deprecated Use `OpenIdConnectApi` from `@backstage/frontend-plugin-api` instead.
 */
export type OpenIdConnectApi = frontend.OpenIdConnectApi;

/**
 * @public
 * @deprecated Use `ProfileInfoApi` from `@backstage/frontend-plugin-api` instead.
 */
export type ProfileInfoApi = frontend.ProfileInfoApi;

/**
 * @public
 * @deprecated Use `BackstageIdentityApi` from `@backstage/frontend-plugin-api` instead.
 */
export type BackstageIdentityApi = frontend.BackstageIdentityApi;

/**
 * @public
 * @deprecated Use `BackstageUserIdentity` from `@backstage/frontend-plugin-api` instead.
 */
export type BackstageUserIdentity = frontend.BackstageUserIdentity;

/**
 * @public
 * @deprecated Use `BackstageIdentityResponse` from `@backstage/frontend-plugin-api` instead.
 */
export type BackstageIdentityResponse = frontend.BackstageIdentityResponse;

/**
 * @public
 * @deprecated Use `ProfileInfo` from `@backstage/frontend-plugin-api` instead.
 */
export type ProfileInfo = frontend.ProfileInfo;

/**
 * @public
 * @deprecated Use `SessionState` from `@backstage/frontend-plugin-api` instead.
 */
export type SessionState = frontend.SessionState;

/**
 * @public
 * @deprecated Use `SessionState` from `@backstage/frontend-plugin-api` instead.
 */
export const SessionState: typeof frontend.SessionState = frontend.SessionState;

/**
 * @public
 * @deprecated Use `SessionState` from `@backstage/frontend-plugin-api` instead.
 */
export namespace SessionState {
  export type SignedIn = frontend.SessionState.SignedIn;
  export type SignedOut = frontend.SessionState.SignedOut;
}

/**
 * @public
 * @deprecated Use `SessionApi` from `@backstage/frontend-plugin-api` instead.
 */
export type SessionApi = frontend.SessionApi;

/**
 * @public
 * @deprecated Use `googleAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const googleAuthApiRef: typeof frontend.googleAuthApiRef =
  frontend.googleAuthApiRef;

/**
 * @public
 * @deprecated Use `githubAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const githubAuthApiRef: typeof frontend.githubAuthApiRef =
  frontend.githubAuthApiRef;

/**
 * @public
 * @deprecated Use `oktaAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const oktaAuthApiRef: typeof frontend.oktaAuthApiRef =
  frontend.oktaAuthApiRef;

/**
 * @public
 * @deprecated Use `gitlabAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const gitlabAuthApiRef: typeof frontend.gitlabAuthApiRef =
  frontend.gitlabAuthApiRef;

/**
 * @public
 * @deprecated Use `microsoftAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const microsoftAuthApiRef: typeof frontend.microsoftAuthApiRef =
  frontend.microsoftAuthApiRef;

/**
 * @public
 * @deprecated Use `oneloginAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const oneloginAuthApiRef: typeof frontend.oneloginAuthApiRef =
  frontend.oneloginAuthApiRef;

/**
 * @public
 * @deprecated Use `bitbucketAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const bitbucketAuthApiRef: typeof frontend.bitbucketAuthApiRef =
  frontend.bitbucketAuthApiRef;

/**
 * @public
 * @deprecated Use `bitbucketServerAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const bitbucketServerAuthApiRef: typeof frontend.bitbucketServerAuthApiRef =
  frontend.bitbucketServerAuthApiRef;

/**
 * @public
 * @deprecated Use `atlassianAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const atlassianAuthApiRef: typeof frontend.atlassianAuthApiRef =
  frontend.atlassianAuthApiRef;

/**
 * @public
 * @deprecated Use `vmwareCloudAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const vmwareCloudAuthApiRef: typeof frontend.vmwareCloudAuthApiRef =
  frontend.vmwareCloudAuthApiRef;

/**
 * @public
 * @deprecated Use `openshiftAuthApiRef` from `@backstage/frontend-plugin-api` instead.
 */
export const openshiftAuthApiRef: typeof frontend.openshiftAuthApiRef =
  frontend.openshiftAuthApiRef;
