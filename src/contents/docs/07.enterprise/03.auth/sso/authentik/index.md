---
title: Set Up authentik SSO in Kestra
h1: Configure authentik as Your OIDC Provider
description: Configure authentik SSO for Kestra. Enable seamless user authentication using authentik as your OpenID Connect provider.
sidebarTitle: authentik SSO
icon: /src/contents/docs/icons/tutorial.svg
editions: ["EE", "Cloud"]
---

Set up authentik as an OIDC provider for Kestra authentication. In conjunction with SSO, see the [authentik SCIM provisioning guide](../../scim/authentik/index.md).

## Install authentik

authentik provides a simple docker-compose installer for testing purposes. Follow [the instructions](https://docs.goauthentik.io/docs/install-config/install/docker-compose/) and click on the [initial setup URL](http://docker.for.mac.localhost:9000/if/flow/initial-setup/) to create your first user.

![scim-for-authentik-user](./authentik1.png)

## Create application and SSO provider in authentik

On the left-hand side, select **Applications → Applications**. Click **Create with Wizard** to create both an application and a provider in one step.

![scim-for-authentik-2](./authentik2.png)

On the **Application Details** screen, fill in the application **Name** and **Slug**. Set both to `kestra` and click **Next**.

![scim-for-authentik-3](./authentik3.png)

On the **Provider Type** screen, select **OAuth2/OIDC** and click **Next**.

![scim-for-authentik-4](./authentik4.png)

On the **Provider Configuration** screen:
1. In the **Authentication flow** field, select “default-authentication-flow (Welcome to authentik!)”.
2. In the **Authorization flow** field, select “default-provider-authorization-explicit-consent (Authorize Application)”.
![scim-for-authentik-5](./authentik5.png)
3. Keep the Client type as **Confidential**. Under the **Redirect URIs/Origins (RegEx)**, enter your Kestra host's `/oauth/callback/authentik` endpoint in the format `http://<kestra_host>:<kestra_port>/oauth/callback/authentik` (e.g., http://localhost:8080/oauth/callback/authentik) and click **Submit**.
![scim-for-authentik-6](./authentik6.png)

Note the `Client ID` and `Client Secret` for the next step.

## Configure authentik SSO in Kestra

Add the following to your `micronaut` configuration:

```yaml
        micronaut:
          security:
            oauth2:
              enabled: true
              clients:
                authentik:
                  clientId: "CLIENT_ID"
                  clientSecret: "CLIENT_SECRET"
                  openid:
                    issuer: "http://localhost:9000/application/o/kestra/"
```

You may need to adjust the above `issuer` URL if you named your application something other than `kestra`. Update that URL to match your application name: `http://localhost:9000/application/o/<application_name>/`.

## Configure a default role for SSO users

At a user's first login, Kestra creates their account only if one of their groups exists in Kestra, a tenant has a default role, or the user has a pending invitation. Otherwise, the login is refused. See [First login](../index.md#first-login).

A default role gives every new SSO user the same permissions in its tenant, across every namespace, so keep it minimal. This one gives read-only access to flows and executions:

```yaml
kestra:
  security:
    default-role:
      name: sso_viewer
      description: "Read-only access for new SSO users"
      permissions:
        FLOW: ["VIEW", "LIST"]
        EXECUTION: ["VIEW", "LIST"]
```

To give users more access, bind roles to their groups or invite them. See [Group sync](../index.md#group-sync) and [Default role](../../../../configuration/05.security-and-secrets/index.md#default-role).

:::alert{type="info"}
Place `default-role` under `kestra.security`, not under `micronaut.security`.
:::
