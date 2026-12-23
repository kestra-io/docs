---
title: "Authentication in Kestra Enterprise: OIDC Setup"
h1: Configure Basic Auth and OIDC Login in Kestra
description: Configure Authentication in Kestra. Set up Basic Auth and OpenID Connect (OIDC) for secure user login and access management.
sidebarTitle: Authentication
icon: /src/contents/docs/icons/admin.svg
editions: ["EE", "Cloud"]
---

Kestra supports three authentication methods: Basic Auth (enabled by default), OpenID Connect (OIDC), and passwordless One-Time-Password (OTP).

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/MNXewBufBw0?si=CGjEVa-KEDN5N5ii" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

JWT signing keys secure session tokens and must be identical across all Webserver instances. When they are unset, Kestra signs sessions with `kestra.encryption.secret-key`, which the controller also sends to every worker. Give each secret its own key, as described in [signing keys](../../../security-hardening/index.md#signing-keys-ee).

```yaml
micronaut:
  security:
    token:
      jwt:
        generator:
          refresh-token:
            secret: refresh-token-256-bits-secret
        signatures:
          secret:
            generator:
              secret: signature-256-bits-secret
```

:::alert{type="info"}
You can change the JWT cookie behavior using [Micronaut Cookie Token Reader](https://micronaut-projects.github.io/micronaut-security/latest/guide/#cookieToken) configuration. To set both the access token expiry and the cookie lifetime — for example, to 10 hours — add the following to your Kestra configuration:

```yaml
micronaut:
  security:
    token:
      generator:
        access-token:
          expiration: 36000
      cookie:
        cookie-max-age: 10h
```

On Kestra Cloud, contact support to change this setting.
:::

## Sessions

:::badge{version=">=2.1" editions="EE,Cloud"}
:::

Each sign-in opens its own session, so signing in on another browser or device keeps the sessions you already have open. A session lasts as long as its refresh token cookie, 30 days by default, and each token refresh extends it by that lifetime again. To change it, set `micronaut.security.token.refresh.cookie.cookie-max-age`, which is separate from the access token cookie above:

```yaml
micronaut:
  security:
    token:
      refresh:
        cookie:
          cookie-max-age: 7d
```

These events end every session of a user at once, including their current access tokens:

- the user logs out, in any browser
- the user's password changes
- an Instance Owner revokes the user's sessions with `DELETE /api/v1/users/{id}/refresh-token` or [`kestractl users revoke-refresh-token`](../../../kestra-cli/kestractl/index.md#users)
- the user is deactivated, including by [SCIM](../scim/index.mdx), or deleted

Sessions opened with a password also end when the password [expires](../rbac/index.md#expired-passwords).

When a session ends while the UI is open, Kestra asks the user to [sign in again](../../../09.ui/index.mdx#expired-sessions) without losing their unsaved changes.

Kestra deletes expired sessions when their user next signs in, and a background job deletes the rest. See [User sessions](../../../configuration/05.security-and-secrets/index.md#user-sessions) to configure it.

## Basic authentication

The default installation comes with no users defined. Create the first administrator account with the [setup wizard](../../01.overview/02.setup/index.md) on first launch, or define it in the [`kestra.security.instance-owner`](../../05.instance/00.instance-owner/index.md#through-configuration) configuration.

After the first account exists, create additional users in the UI or with [`kestractl users create`](../../../kestra-cli/kestractl/index.md#users).

## Single sign-on (SSO)

Single Sign-On (SSO) is an authentication process that allows users to access multiple applications with one set of login credentials (e.g., Sign in with Google). Kestra supports SSO using the OpenID Connect (OIDC) protocol, which is a simple identity layer built on top of the OAuth 2.0 protocol.

OIDC is enabled in the Micronaut configuration:

```yaml
micronaut:
  security:
    oauth2:
      enabled: true
      clients:
        google:
          client-id: "{{ clientId }}"
          client-secret: "{{ clientSecret }}"
          openid:
            issuer: "{{ issuerUrl }}"
```

See the [Micronaut OIDC configuration guide](https://micronaut-projects.github.io/micronaut-security/latest/guide/#openid-configuration) for full details. See [Single Sign-On](../sso/index.md) to configure SSO with Google, Microsoft, and other providers.

Kestra Enterprise Edition also supports SSO with a SAML 2.0 identity provider. See [SAML 2.0](../sso/saml/index.md).

## Passwordless (One-Time-Password)

Passwordless login lets users sign in without a password. When a user enters their email address, Kestra sends a one-time code to that address. The user enters the code to authenticate.

OTP requires a mail service to deliver codes. Configure the mail service before enabling OTP — see [Enterprise and Advanced configuration](../../../configuration/06.enterprise-and-advanced/index.md#mail-service) for the full property reference.

OTP is enabled via the following configuration:

```yaml
kestra:
  security:
    one-time-password:
      enabled: true
      expiration: PT5M       # how long a code remains valid (default: 5 minutes)
      code-length: 6         # number of digits in the code (default: 6)
      rate-limit:
        max-requests: 10     # maximum code requests per window (default: 10)
        window: PT1H         # rate limit window (default: 1 hour)
```

:::alert{type="info"}
OTP is more convenient than Basic Auth but less secure than SSO with MFA. [OIDC/SSO](../sso/index.md) with MFA enabled at the identity provider provides the strongest security posture.
:::
