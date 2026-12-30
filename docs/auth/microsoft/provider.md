---
id: provider
title: Microsoft Azure Authentication Provider
sidebar_label: Azure
description: Adding Microsoft Azure as an authentication provider in Backstage
---

The Backstage `core-plugin-api` [package](../../references/glossary.md#package) comes with a Microsoft [authentication](../../references/glossary.md#authentication)
provider that can authenticate users using Azure [OAuth](../../references/glossary.md#oauth).

## Configure App Registration on Azure

Depending on how locked down your company is, you may need a directory administrator to do some or all of these instructions.

Go to [Azure Portal > App registrations](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade) and find your existing app registration, or create a new one.
If you have an existing App Registration for Backstage, use that rather than create a new one.

On your app registration's overview page, add a new `Web` platform configuration, with the configuration:

- **Redirect URI**: `https://your-backstage.com/api/auth/microsoft/handler/frame` (for local dev, typically `http://localhost:7007/api/auth/microsoft/handler/frame`)
- **Front-channel logout Url**: blank
- **Implicit grant and hybrid flows**: All unchecked

On the **API permissions** tab, click on `Add Permission`, then add the following `Delegated` [permission](../../references/glossary.md#permission) for the `Microsoft Graph` [API](../../references/glossary.md#api).

- `email`
- `offline_access`
- `openid`
- `profile`
- `User.Read`
- Optional custom [scopes](../../references/glossary.md#scope) of the `Microsoft Graph` API defined in the app-config.yaml file.

Your company may require you to grant [admin consent](https://learn.microsoft.com/en-us/azure/active-directory/manage-apps/user-admin-consent-overview) for these permissions.
Even if your company doesn't require admin consent, you may wish to do so as it means users don't need to individually consent the first time they access backstage.
To grant admin consent, a directory admin will need to come to this page and click on the **Grant admin consent for COMPANY NAME** button.

![App Registration Permissions](permissions.png)

If you're using an existing app registration, and backstage already has a client secret, you can re-use that.
If not, go to the **Certificates & Secrets** page, then the **Client secrets** tab and create a new client secret.
Make a note of this value as you'll need it in the next section.

### Using a client certificate instead of a client secret

If your organization doesn't allow client secrets, Backstage can authenticate to Microsoft Entra ID with a
[certificate credential](https://learn.microsoft.com/en-us/entra/identity-platform/certificate-credentials) instead.
Go to the **Certificates & Secrets** page, then the **Certificates** tab, and upload the public certificate (`.cer`, `.pem` or `.crt`).
Backstage needs the certificate together with its RSA private key in PEM format, without a passphrase.
It signs a client assertion with the private key whenever it exchanges an [authorization code](../../references/glossary.md#code-grant) or refreshes a [token](../../references/glossary.md#token).

## Outbound Network Access

If your environment has restrictions on outgoing access (e.g. through
firewall rules), make sure your Backstage backend has access to the following
hosts:

- `login.microsoftonline.com`, to get and exchange authorization codes and
  [access tokens](../../references/glossary.md#access-token)
- `graph.microsoft.com`, to fetch user profile information (as seen
  in [this source code](https://github.com/seanfisher/passport-microsoft/blob/0456aa9bce05579c18e77f51330176eb26373658/lib/strategy.js#L93-L95)).
  If this host is unreachable, users may see an `Authentication failed, failed to fetch user profile` error when they attempt to log in.

## Configuration

The provider configuration can then be added to your `app-config.yaml` under the
root `auth` configuration:

```yaml
auth:
  environment: development
  providers:
    microsoft:
      development:
        clientId: ${AZURE_CLIENT_ID}
        clientSecret: ${AZURE_CLIENT_SECRET}
        tenantId: ${AZURE_TENANT_ID}
        domainHint: ${AZURE_TENANT_ID}
        signIn:
          resolvers:
            # See https://backstage.io/docs/auth/microsoft/provider#resolvers for more resolvers
            - resolver: userIdMatchingUserEntityAnnotation
```

The Microsoft provider is a structure with three mandatory configuration keys:

- `clientId`: Application (client) ID, found on App Registration > Overview
- `clientSecret`: Secret, found on App Registration > Certificates & secrets.
  Alternatively, set `clientCertificate` or `clientCertificatePath` instead, see below.
- `tenantId`: Directory (tenant) ID, found on App Registration > Overview
- `domainHint` (optional): Typically the same as `tenantId`.
  Leave blank if your app registration is multi tenant.
  When specified, this reduces login friction for users with accounts in multiple tenants by automatically filtering away accounts from other tenants.
  For more details, see [Home Realm Discovery](https://learn.microsoft.com/en-us/azure/active-directory/manage-apps/home-realm-discovery-policy)
- `additionalScopes` (optional): List of scopes for the App Registration, to be requested in addition to the required ones.
- `skipUserProfile` (optional): If true, skips loading the user profile even if the `User.Read` scope is present. This also disables the separate Microsoft Graph call that is otherwise made to fetch the profile when acquiring tokens for non-Graph resources (for example the Azure Management API). This is a performance optimization and can be used with resolvers that only needs the email address in `spec.profile.email` obtained when the `email` OAuth2 scope is present.
- `sessionDuration` (optional): Lifespan of the user session.

To authenticate with a client certificate, replace `clientSecret` with exactly one of `clientCertificate` (the PEM-encoded certificate including its private key) or `clientCertificatePath` (the path to a file containing it):

```yaml
auth:
  providers:
    microsoft:
      development:
        clientId: ${AZURE_CLIENT_ID}
        clientCertificatePath: /path/to/cert.pem # or clientCertificate: ${AZURE_CLIENT_CERTIFICATE}
        tenantId: ${AZURE_TENANT_ID}
```

### Resolvers

This provider includes several resolvers out of the box that you can use:

- `emailMatchingUserEntityProfileEmail`: Matches the email address from the auth provider with the User [entity](../../references/glossary.md#entity) that has a matching `spec.profile.email`. If no match is found it will throw a `NotFoundError`.
- `emailLocalPartMatchingUserEntityName`: Matches the [local part](https://en.wikipedia.org/wiki/Email_address#Local-part) of the email address from the auth provider with the User entity that has a matching `name`. If no match is found it will throw a `NotFoundError`.
- `emailMatchingUserEntityAnnotation`: Matches the email address from the auth provider with the User entity where the value of the `microsoft.com/email` annotation matches. If no match is found it will throw a `NotFoundError`.
- `userIdMatchingUserEntityAnnotation`: Matches the user profile ID from the auth provider with the User entity where the value of the `graph.microsoft.com/user-id` annotation matches. This resolver is recommended to resolve users without an email in their profile. If no match is found it will throw a `NotFoundError`.

:::note

The resolvers will be tried in order, but will only be skipped if they throw a `NotFoundError`.

:::

If these resolvers do not fit your needs you can build a custom resolver, this is covered in the [Building Custom Resolvers](../identity-resolver.md#building-custom-resolvers) section of the Sign-in Identities and Resolvers documentation.

## Backend Installation

To add the provider to the backend we will first need to install the package by running this command:

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-microsoft-provider
```

Then we will need to this line:

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-microsoft-provider'));
/* highlight-add-end */
```

## Adding the provider to the Backstage frontend

To add the provider to the frontend, add the `microsoftAuthApiRef` reference and
`SignInPage` component as shown in
[Adding the provider to the sign-in page](../index.md#sign-in-configuration).
