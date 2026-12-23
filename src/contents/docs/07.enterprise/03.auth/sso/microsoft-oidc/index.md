---
title: Set Up Microsoft OIDC SSO in Kestra
h1: Authenticate with Microsoft Entra ID via OIDC
description: Configure Microsoft OIDC SSO for Kestra. Enable users to sign in with their Microsoft Entra ID (Azure AD) credentials using OpenID Connect.
sidebarTitle: Microsoft OIDC SSO
icon: /src/contents/docs/icons/admin.svg
editions: ["EE", "Cloud"]
---

Authenticate Kestra users with their Microsoft Entra ID credentials using OIDC.

## Configure Microsoft OIDC

To authenticate with Microsoft, add the following to your [Kestra Security and Secrets configuration](../../../../configuration/05.security-and-secrets/index.md):

```yaml
micronaut:
  security:
    oauth2:
      enabled: true
      clients:
        microsoft:
          client-id: "{{ clientId }}"
          client-secret: "{{ clientSecret }}"
          openid:
            issuer: 'https://login.microsoftonline.com/common/v2.0/'
```

To get your `client-id` and `client-secret`, refer to the [Microsoft Entra ID OIDC documentation](https://learn.microsoft.com/en-us/entra/identity-platform/v2-protocols-oidc).

## Configure Microsoft Entra ID

### Create an Enterprise Application

1. Visit the [Azure portal](https://portal.azure.com/).
2. Select **Microsoft Entra ID**.
3. Navigate to **App registrations**.
4. Click **New registration** and provide the necessary details:
   - Enter a name for your application.
   - Set **Supported account types** (e.g., "Default Directory only - Single tenant").
   - Under **Redirect URI**, select *Web* and enter `https://{{ url }}/oauth/callback/microsoft`. Use `https` and your actual webserver URL.

### Generate client secret

1. Go to **Certificates & secrets**.
2. Under **Client secrets**, click on **New client secret**.
3. Copy the generated secret and use it in the `{{ clientSecret }}` field in your [Security and Secrets configuration](../../../../configuration/05.security-and-secrets/index.md).

### Kestra configuration

- Copy the **Application (client) ID** from the **Overview** section and use it as your `{{ clientId }}`.
- In the **Endpoints** section, locate the **OpenID Connect metadata document** URL. Remove the `.well-known/openid-configuration` suffix, and use the remaining base URL as your `{{ issuerUrl }}`.

The final URL should look like `https://login.microsoftonline.com/{{ directory }}/v2.0/`.

Example configuration:

```yaml
micronaut:
  security:
    oauth2:
      enabled: true
      clients:
        microsoft:
          client-id: "{{ clientId }}"
          client-secret: "{{ clientSecret }}"
          openid:
            issuer: '{{ issuerUrl }}'
```

Replace all placeholders with the values obtained from Entra ID.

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
