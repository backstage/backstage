---
id: service-to-service-auth
title: Service to Service Auth
description: This section describes service to service authentication works, both internally within Backstage plugins and when external callers want to make requests.
---

This article describes how _service-to-service auth_ works in Backstage, both
between Backstage backend plugins and for external callers who want to make
requests to them. This is in contrast to _user and user-to-service auth_ which
use different flows.

Each section describes one distinct type of auth flow.

## Standard Plugin-to-Plugin Auth

Backstage plugins that use the backend system and handle credentials using
the `auth` and `httpAuth` service APIs are secure by default, without requiring
any configuration. They generate self-signed tokens automatically for making
requests to other Backstage backend plugins, and the receivers use the caller's
public key set endpoint to be able to perform verification.

A backend plugin wishing to make a request to another backend plugin acquires
the required token as follows, where `auth` and `httpAuth` are assumed to be
injected from `coreServices.auth` and `coreServices.httpAuth`, respectively:

```ts
const credentials = await httpAuth.credentials(req);
const { token } = await auth.getPluginRequestToken({
  onBehalfOf: credentials,
  targetPluginId: '<plugin-id>', // e.g. 'catalog'
});
```

In this example we are assuming that we are in an Express request handler, and
we extract the caller credentials (typically a user or a service) out of its
`req` and make the upstream request on-behalf-of that principal. Prefer to use
this pattern wherever there's an incoming set of credentials to refer to.

If you want to initiate a request entirely as your own service, not on behalf of
anybody else, you can do so as follows:

```ts
const { token } = await auth.getPluginRequestToken({
  onBehalfOf: await auth.getOwnServiceCredentials(),
  targetPluginId: '<plugin-id>', // e.g. 'catalog'
});
```

Callers pass along the tokens verbatim with requests in the `Authorization`
header:

```yaml
Authorization: Bearer eyJhbG...
```

You may occasionally also see some code, e.g. clients to other systems, that
accept a `credentials` argument directly instead of a token. For those, just
pass in the credentials as acquired above, instead of making a token. The client
code will know what to do with those credentials internally.

By default, plugin-to-plugin tokens are signed with the ES256 algorithm. With
the database key store you can choose a different algorithm with
`backend.auth.pluginTokenAlgorithm`. For example, set it to `ML-DSA-65` if your
runtime supports that algorithm (Node 24 or newer with a compatible OpenSSL
build):

```yaml
backend:
  auth:
    pluginTokenAlgorithm: ML-DSA-65
```

Leave the option unset to keep the ES256 default. All backends in a deployment
should use the same algorithm so they can verify each other's tokens. This
option applies to the database key store; with a static `pluginKeyStore`, set
`algorithm` on each key entry instead (see below).

When both `backend.auth.pluginTokenAlgorithm` and `auth.identityTokenAlgorithm`
are set to an ML-DSA algorithm such as `ML-DSA-65`, on-behalf-of plugin tokens
nest a limited user token and carry two large signatures. The resulting
`Authorization` header is typically around 9–11 kB, which exceeds nginx's
default 8 kB per-header limit. Raise `large_client_header_buffers` (or the
equivalent proxy setting) before enabling ML-DSA on both paths.

This flow also has `backend.auth.dangerouslyDisableDefaultAuthPolicy`, which can
be set to `true` if you for some reason need to completely disable both the
issuing and verification of tokens between backend plugins. This makes your backends
insecure and callable by anyone without auth, so only use this as a last resort
and when your deployment is behind a secure ingress like a VPN.

External callers cannot leverage this flow; it's only used internally by backend
plugins calling other backend plugins.

Plugin-to-plugin tokens include an `iss` (issuer) claim set to the external
base URL of the plugin that issued them. There's also an experimental option for
adding the issuer to limited user tokens, which is described in
[Issuer Claims](#issuer-claims).

### Issuer Claims

`auth.experimentalUserIdentityProofIssuer` adds the issuer to the limited user
tokens that backends send along with on-behalf-of requests. Only the auth
backend reads this setting. Before you enable it, upgrade every backend in your
deployment to a version of `@backstage/backend-defaults` that supports it.
Otherwise, on-behalf-of requests from backends running older versions will
fail.

```yaml
auth:
  experimentalUserIdentityProofIssuer: true
```

This option is temporary. When it's removed, limited user tokens will always
include an issuer claim.

### Strict Issuer Validation

`backend.auth.strictIssuerValidation` makes backends reject user and plugin
tokens unless their issuer exactly matches the external base URL that the
discovery service returns for the issuing plugin. User tokens, including limited
user tokens, must be issued by the `auth` plugin, and plugin tokens must be
issued by the plugin named in their subject.

```yaml
backend:
  auth:
    strictIssuerValidation: true
```

Only enable this option if your discovery service returns a single, stable
external base URL for each plugin. You also need to enable
`auth.experimentalUserIdentityProofIssuer` in the auth backend first, since
limited user tokens without an issuer are rejected. User tokens issued before
that option was enabled can only produce limited user tokens without an issuer,
so wait for them to expire, which takes an hour by default, before enabling
strict issuer validation. Otherwise, requests that backends make on behalf of
those users fail until the users sign in again or their tokens are refreshed.

### Static Keys for Plugin-to-Plugin Auth

In some special circumstances, such as when running worker nodes on readonly
database replicas, you may wish to opt out of the standard database based
public-key scheme. As an alternative, you can put static keys in your config
that are used for token signing and validation.

You can make keys using the `openssl` command line utility.

- First generate a private key using the ES256 algorithm:

  ```sh
  openssl ecparam -name prime256v1 -genkey -out private.ec.key
  ```

- Convert it to PKCS#8 format:

  ```sh
  openssl pkcs8 -topk8 -inform PEM -outform PEM -nocrypt -in private.ec.key -out private.key
  ```

- Extract the public key:

  ```sh
  openssl ec -inform PEM -outform PEM -pubout -in private.key -out public.key
  ```

After this you have the files `private.key` and `public.key`. Put them in a
place where you know their absolute paths, and then set up your app-config
accordingly:

```yaml
backend:
  auth:
    # This is the new section for configuring plugin-to-plugin key storage
    pluginKeyStore:
      type: static
      static:
        keys:
          - publicKeyFile: /absolute/path/to/public.key
            privateKeyFile: /absolute/path/to/private.key
            keyId: some-custom-id
            # Optional. Defaults to ES256. Must match the key material.
            # algorithm: ES256
```

Set `algorithm` on each key entry to match the key material. For example, use
`ML-DSA-65` when the files contain ML-DSA keys. Generating those keys requires a
post-quantum-capable runtime; the OpenSSL commands above are for ES256 only.

As long as all your nodes have this same config with the same set of keys, they
will now be able to successfully communicate with each other without touching the
database.

You'll note that the `keys` value is an array, which is useful for key rotation.
The first entry will always be used for signing, but any of the subsequent
entries will also be used for token validation. This lets you have a period of
time where tokens signed by the previous top entry are still accepted by
receivers, by just inserting your new key pair as the top entry and leaving the
old ones intact. You can remove old private keys however; those won't be used.

## Static Tokens

This access method consists of random static tokens that can be handed out to
external callers who want to make requests to Backstage backend plugins. This is
useful for the most basic callers such as command line scripts, web hooks and
similar.

You configure this access method by adding one or more entries of type `static`
to the `backend.auth.externalAccess` app-config key:

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: static
        options:
          token: ${CICD_TOKEN}
          subject: cicd-system-completion-events
        # Restrictions are optional; see below
        accessRestrictions:
          - plugin: events
      - type: static
        options:
          token: ${ADMIN_CURL_TOKEN}
          subject: admin-curl-access
```

The tokens can be any string without whitespace, but for security reasons should
be sufficiently long so as not to be easy to guess by brute force. You can for
example generate them on the command line:

```shell
node -p 'require("crypto").randomBytes(24).toString("base64")'
```

The subjects must be strings without whitespace. They are used for identifying
each caller, and become part of the credentials object that request recipient
plugins get.

Callers must pass along tokens verbatim with requests in the `Authorization`
header when calling Backstage plugins:

```yaml
Authorization: Bearer eZv5o+fW3KnR3kVabMW4ZcDNLPl8nmMW
```

## JWKS Token Auth

This access method allows for external caller token authentication using configured
JSON Web Key Sets (JWKS). This is useful for callers that are authenticating to our
instance of Backstage with third-party tools, such as Auth0.

You can configure this access method by adding one or more entries of type `jwks`
to the `backend.auth.externalAccess` app-config key:

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: jwks
        options:
          url: https://example.com/.well-known/jwks.json
          issuer: https://example.com
          algorithm: RS256
          audience: example, other-example
          subjectPrefix: custom-prefix
          claims:
            department: platform
            scope:
              $contains:
                $any: [catalog:read, catalog:write]
      - type: jwks
        options:
          url: https://another-example.com/.well-known/jwks.json
          issuer: https://example.com
```

The URL should point at an unauthenticated endpoint that returns the JWKS.

`issuer` specifies the issuer(s) of the JWT that the authenticating app will accept.
Passed JWTs must have an `iss` claim which matches one of the specified issuers.

`algorithm` specifies the algorithm(s) that are used to verify the JWT. The passed JWTs
must have been signed using one of the listed algorithms.

`audience` specifies the intended audience(s) of the JWT. The passed JWTs must have an "aud"
claim that matches one of the audiences specified, or have no audience specified.

`claims` optionally restricts which callers are accepted based on the claims in their JWT. It's a
[filter predicate expression](../features/software-catalog/catalog-customization.md#entity-predicate-queries)
that's evaluated against the verified JWT payload, and tokens that don't match it are rejected. Keys
are claim names, and dot-separated paths can be used to match nested claims. Use `$in` to allow
any one of several values, and `$contains` to match an entry of a claim whose value is an array. The
`scope` claim is conventionally a space-delimited string of individual scopes (as used by OAuth), so
it's split into an array before evaluation and can be matched using `$contains` as well. Claims are
matched strictly, since JWT claim values are case sensitive and typed: string comparisons are
case-sensitive, and a number only matches a number, so `2` doesn't match `"2"`. The `claims` check
applies in addition to the `issuer`, `algorithm`, and `audience` checks above, so all of them must
pass. For example, the configuration above only accepts tokens whose `department` claim is
`platform` and whose `scope` claim contains `catalog:read` or `catalog:write`.

`subjectPattern` specifies the regular expression(s) that the `sub` claim of the JWT must
match. It can be either a single pattern or a list of patterns:

```yaml
# A single pattern
subjectPattern: 'project_path:my-group/my-project:ref_type:branch:ref:main'

# A list of patterns, where the subject must match at least one of them
subjectPattern:
  - 'project_path:my-group/my-project:ref_type:branch:ref:main'
  - 'project_path:my-other-group/[^:]+:ref_type:branch:ref:main'
```

Each pattern must match the entire subject, as if it was wrapped in `^` and `$`. Unlike
`issuer`, `algorithm` and `audience`, a single string is never split on commas or spaces,
since those characters are meaningful in regular expressions. To allow several subjects, use a
list or an alternation such as `(a|b)` inside one pattern. Quoting patterns with single quotes
is recommended, so that YAML does not interpret characters like `:` or `[`.

This matters when the issuer signs tokens for callers you do not control, which is the case
for shared CI/CD OIDC providers such as GitLab.com or GitHub Actions: any project on these
platforms can request a token with your `issuer` and any `audience` it likes, so `issuer` and
`audience` alone do not identify the caller. For example, to only accept GitLab CI/CD
[ID tokens](https://docs.gitlab.com/ci/secrets/id_token_authentication/) from the default
branch of projects in one group:

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: jwks
        options:
          url: https://gitlab.com/oauth/discovery/keys
          issuer: https://gitlab.com
          algorithm: RS256
          audience: https://backstage.example.com
          subjectPattern: 'project_path:my-group/[^:]+:ref_type:branch:ref:main'
          subjectPrefix: gitlab
        accessRestrictions:
          - plugin: catalog
            permissionAttribute:
              action: read
```

For additional details regarding the JWKS configuration, please consult your authentication
provider's documentation.

The subject returned from the token verification will become part of the
credentials object that the request recipient plugins get. All subjects will have the prefix
`external:`, but you can also provide a custom `subjectPrefix` which will get appended before the
subject returned from your JWKS service (ex. `external:custom-prefix:sub`).

Callers must pass along tokens with requests in the `Authorization` header when
calling Backstage plugins:

```yaml
Authorization: Bearer eyJhbG...
```

## Access Restrictions

Each `externalAccess` entry may optionally have an `accessRestrictions` key,
which limits what that particular access method can do. Let's look at an
example:

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: static
        options:
          token: ${CICD_TOKEN}
          subject: cicd-system-completion-events
        accessRestrictions:
          - plugin: events
```

In this short example there's only one entry. It says that for anyone trying to
make access with the CICD token, they will be rejected if they try to contact
anything but the `events` backend plugin. You could add additional entries to
the array that allow targeting more plugins if that's what you want.

:::note

If no `accessRestrictions` are added, the access method has unlimited access to
all functionality of all plugins. It is recommended that you try to specify
access restrictions whenever possible, to reduce risk.

:::

Each entry has one or more of the following fields:

- **`plugin`**: Required. A plugin ID as a string, for example `'catalog'`. Permits
  access to make requests to this plugin. Can be further refined by setting
  additional fields as per below.

  Example:

  ```yaml
  accessRestrictions:
    # access to any other plugin will be rejected
    - plugin: my-plugin
  ```

- **`permission`**: Optional. A collection (comma/space separated string or
  string array) of permission names. If given, this method is limited to only
  performing actions with these named permissions in the plugin with the ID
  given above.

  Note that this only applies where permissions checks are enabled in the first
  place. Endpoints that are not protected by the permissions system at all, are
  not affected by this setting.

  Example:

  ```yaml
  accessRestrictions:
    - plugin: my-plugin
      # Any other permission check will be rejected.
      permission:
        - my-plugin.add-item
        - my-plugin.remove-item
      # Also supports the shorthand form:
      # permission: my-plugin.add-item, my-plugin.remove-item
  ```

- **`permissionAttribute`**: Optional. A key-value object of permission attributes
  where each value is a collection (comma/space separated string or string
  array) of allowed such values. If given, this method is limited to only
  performing actions whose permissions have these attributes.

  Note that this only applies where permissions checks are
  enabled in the first place. Endpoints that are not protected by
  the permissions system at all, are not affected by this
  setting.

  In practice, this is typically used to limit by the `action` attribute, for
  `'create'`, `'read'`, `'update'`, or `'delete'` values.

  Example:

  ```yaml
  accessRestrictions:
    - plugin: my-plugin
      permissionAttribute:
        # Updates and deletes will be rejected.
        action:
          - create
          - read
        # Also supports the shorthand form:
        # action: create, read
  ```

## Adding custom or logic for validation and issuing of tokens

The `pluginTokenHandlerDecoratorServiceRef` and `externalTokenHandlersServiceRef` can be used to extend the existing token handler without having to re-implement the entire `AuthService` implementation.
This is particularly useful when you want to add additional logic to the handler, such as logging or metrics or custom token validation.

### PluginTokenHandler decoration

The `pluginTokenHandlerDecoratorServiceRef` can be used to decorate the default PluginTokenHandler used for create and verify tokens from plugins.

The `PluginTokenHandler` interface has two methods:

- `issueToken`: This method is used to issue a token for a plugin. It takes in the `pluginId` and `targetPluginId` as arguments, an optional `limitedUserToken` object which can be used to issue a token on behalf of another user, and optional `additionalClaims` to include in the token. The method returns a promise that resolves to an object containing the issued token.

- `verifyToken`: This method is used to verify a token. It takes in the token as an argument and returns a promise that resolves to an object containing the subject of the token and an optional limited user token.

```ts
import {
  PluginTokenHandler,
  pluginTokenHandlerDecoratorServiceRef,
} from '@backstage/backend-defaults/auth';
import { createServiceFactory } from '@backstage/backend-plugin-api';

const decoratedPluginTokenHandler = createServiceFactory({
  service: pluginTokenHandlerDecoratorServiceRef,
  deps: {},
  async factory() {
    return (defaultImplementation: PluginTokenHandler) =>
      new CustomTokenHandler(defaultImplementation);
  },
});
```

#### Adding custom claims to plugin tokens

A decorator can add custom claims to every plugin token by passing `additionalClaims` to the default implementation. The claims are computed each time a token is issued, based on the plugin that issues it, the target plugin, and the user it's issued on behalf of, if any.

```ts
const pluginTokenClaims = createServiceFactory({
  service: pluginTokenHandlerDecoratorServiceRef,
  deps: {},
  async factory() {
    return (defaultImplementation: PluginTokenHandler) => ({
      verifyToken: token => defaultImplementation.verifyToken(token),
      issueToken: async options =>
        defaultImplementation.issueToken({
          ...options,
          additionalClaims: {
            department: await lookUpDepartment(options.pluginId),
          },
        }),
    });
  },
});
```

Custom claims can't replace the standard claims of a plugin token: `iss`, `sub`, `aud`, `iat`, `exp` and `obo`. Issuing a token fails if any of them are set. Plugin tokens are issued by each backend, so install the decorator in every backend that should add the claims.

### Adding custom ExternalTokenHandler

The `externalTokenHandlersServiceRef` can be used to add custom external token handlers to the default implementation.

Your service factory must return an object with a `type` property that matches the token type in your configuration (e.g., 'custom', 'api-key'). When Backstage encounters tokens of this type, it calls your `initialize` method with all the configuration entries that match this type. Your factory can return either a single token handler or an array of handlers to process and validate these tokens.

:::note

During token verification, all the token handlers are tested. Consider this when adding many token handlers, as it may impact performance.

:::

For example, if we want to add a custom external token handler for the `custom` type:

our config would look like this:

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: custom
        options:
          customOptions: additional-value
        accessRestrictions:
          - plugin: events
      - type: custom
        options:
          customOptions: another-value
        accessRestrictions:
          - plugin: events
```

And we can implement the custom token handler like this:

```ts
import {
  ExternalTokenHandler,
  externalTokenHandlersServiceRef,
  createExternalTokenHandler,
} from '@backstage/backend-defaults/auth';
import { createServiceFactory } from '@backstage/backend-plugin-api';

const customExternalTokenHandlers = createServiceFactory({
  service: externalTokenHandlersServiceRef,
  deps: {},
  async factory() {
    return createExternalTokenHandler({
      type: 'custom',
      initialize({ options }) {
        // Initialize your handler context from config
        const customOptions = options.getString('customOptions');
        return { customOptions };
      },
      async verifyToken(token, context) {
        // Your custom token validation logic here
        // Return undefined if token is invalid
        // Return { subject: 'your-subject' } if token is valid

        if (token === 'valid-token') {
          return { subject: `custom:${context.customOptions}` };
        }
        return undefined;
      },
    });
  },
});
```

The `createExternalTokenHandler` helper simplifies creating external token handlers with the new API:

- **`type`**: A string identifier for your token handler type that matches the config
- **`initialize`**: Called once for each config entry of this type, receives the config options and returns a context object that will be passed to `verifyToken`
- **`verifyToken`**: Called for each token verification with the token and context, returns the subject if valid or `undefined` if not

```ts
// Example of a more complex handler with external API call
const apiTokenHandler = createExternalTokenHandler({
  type: 'api-validation',
  initialize({ options }) {
    const apiBaseUrl = options.getString('apiBaseUrl');
    const apiKey = options.getString('apiKey');
    return { apiBaseUrl, apiKey };
  },
  async verifyToken(token, { apiBaseUrl, apiKey }) {
    try {
      const response = await fetch(`${apiBaseUrl}/validate-token`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      if (response.ok) {
        const { userId } = await response.json();
        return { subject: `api:${userId}` };
      }
    } catch (error) {
      // Log error but don't throw - return undefined for invalid tokens
    }
    return undefined;
  },
});
```
