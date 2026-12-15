---
title: "Single Sign-On in Kestra: Providers and Setup"
h1: Configure SSO with Google, Microsoft, Okta, and Keycloak
description: Enable Single Sign-On (SSO) in Kestra Enterprise. Configure OIDC authentication with providers like Google, Microsoft, Okta, and Keycloak.
sidebarTitle: SSO
icon: /src/contents/docs/icons/admin.svg
editions: ["EE", "Cloud"]
---

How to enable and set up SSO in your Kestra Enterprise instance.

## Configure single sign-on

Single Sign-On (SSO) is an authentication process that allows users to access multiple applications with a single set of login credentials (e.g., "Sign in with Google"). Kestra supports SSO using the OpenID Connect (OIDC) protocol, which is a simple identity layer built on top of the OAuth 2.0 protocol.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/avb90NfNdTc?si=G-pzFMy8zxzsgynm" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

## Configuring single sign-on with OpenID Connect (OIDC)

To implement OIDC SSO, you'll need to configure the Micronaut framework that Kestra uses under the hood. Start by enabling OIDC in your `yaml` configuration file as follows:

```yaml
micronaut:
  security:
    oauth2:
      enabled: true
      clients:
        oidc-provider:
          client-id: "{{ clientId }}"
          client-secret: "{{ clientSecret }}"
          openid:
            issuer: "{{ issuerUrl }}"
```

Replace `oidc-provider` with your chosen provider's name, `{{ clientId }}` with your client ID, `{{ clientSecret }}` with your client secret, and `{{ issuerUrl }}` with your issuer URL.

For more configuration details, refer to the [Micronaut OIDC configuration guide](https://micronaut-projects.github.io/micronaut-security/latest/guide/#openid-configuration).

### Stop startup when the identity provider is unreachable

When the webserver starts, it fetches each provider's discovery document at `<issuer>/.well-known/openid-configuration`. By default, if the provider can't be reached at that moment, for example because Kestra and Keycloak restart at the same time, Kestra starts anyway. Login with that provider then fails with HTTP 500 and `Failed to retrieve OpenID configuration for <provider>` until you restart Kestra, even after the provider is back.

To make Kestra fail fast instead, set `kestra.security.oidc.validate-issuers` to `true`. The default is `false`.

```yaml
kestra:
  security:
    oidc:
      validate-issuers: true
```

With the setting on, the webserver requests the discovery document of every enabled provider that has an `openid.issuer`. If a request fails or returns a status of 400 or higher, the webserver stops with `Unable to validate OIDC issuer <url>`. The check runs in the `webserver` and `standalone` server commands only. It looks at the status code, not at the content of the document.

Pair the setting with a restart policy, such as `restart: on-failure` in Docker Compose. In Kubernetes, the pods of a Deployment restart on their own. Kestra restarts until the provider responds, then comes up with a working login.

:::alert{type="info"}
The startup error message says you can disable the check by setting `kestra.security.oidc.validate-issuers=true`. To disable it, set the property to `false` or remove it.
:::

## Provider guides

Check out our guides for specific SSO providers:
- [Google](/docs/enterprise/auth/sso/google-oidc)
- [Microsoft](/docs/enterprise/auth/sso/microsoft-oidc)
- [Keycloak](/docs/enterprise/auth/sso/keycloak)
- [Okta](/docs/enterprise/auth/sso/okta)
- [authentik](/docs/enterprise/auth/sso/authentik)
