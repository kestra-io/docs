---
title: Set Up Google OIDC SSO in Kestra
h1: Authenticate Users with Google OIDC
description: Set up Google OIDC SSO for Kestra. Authenticate users with their Google accounts using OpenID Connect for secure and easy access.
sidebarTitle: Google OIDC SSO
icon: /src/contents/docs/icons/tutorial.svg
editions: ["EE", "Cloud"]
---

Authenticate Kestra users with their Google accounts using Google Identity Platform and OIDC.

## Prerequisites

- A Google Cloud project with billing enabled.
- Sufficient permissions to configure Identity Platform and manage identity providers.

See the [Google OIDC setup documentation](https://cloud.google.com/identity-platform/docs/web/oidc) for reference.

## Step 1: Enable Identity Platform in Google Cloud

1. Go to the [Identity Platform page](https://console.cloud.google.com/identity) in the Google Cloud Console.
2. Confirm the correct project is selected.

## Step 2: Add an OIDC Provider in Google Cloud

1. In the Identity Platform menu, select **Providers**.
2. Click **Add a Provider** and choose **OpenID Connect**.

![Add provider option in Google Identity Platform](./add-provider.png)

3. Configure the OIDC Provider:
   - **Grant type**: Select the Code Flow grant type.
   - **Provider Name**: Enter a display name for the OIDC provider.
   - **Client ID**: Enter the **Client ID** obtained from Google.
   - **Client Secret**: Enter the **Client Secret** associated with the Client ID.
   - **Issuer URL**: Provide the **Issuer URL** (e.g., `https://accounts.google.com`).
   - **Scopes**: Specify any additional scopes required by your application.

![OIDC provider configuration form in Google Identity Platform](./oidc-provider.png)

4. Click **Save** to add the provider.

## Step 3: Configure Kestra

Add the following to your [Kestra Security and Secrets configuration](../../../../configuration/05.security-and-secrets/index.md):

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
            issuer: 'https://accounts.google.com'
```
Replace `clientId` and `clientSecret` with the values from the Google Identity Platform, then restart Kestra.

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

## Additional resources

- [Managing SAML and OIDC Providers Programmatically](https://cloud.google.com/identity-platform/docs/managing-providers-programmatically)
- [Identity Platform Documentation](https://cloud.google.com/identity-platform/docs)
