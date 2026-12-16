---
title: Set Up Keycloak SSO in Kestra
h1: Integrate Keycloak as Your OIDC Identity Provider
description: Integrate Keycloak SSO with Kestra. Configure OpenID Connect authentication to manage user access via your Keycloak identity provider.
sidebarTitle: Keycloak SSO
icon: /src/contents/docs/icons/tutorial.svg
editions: ["EE", "Cloud"]
---

Set up Keycloak as the OIDC identity provider that users log in to Kestra with. To also provision users and groups from Keycloak, see the [Keycloak SCIM provisioning guide](../../scim/keycloak/index.md).

## Start a Keycloak service

If you don't already run Keycloak, you can use a managed service such as [Cloud IAM](https://app.cloud-iam.com). Its [tutorial](https://documentation.cloud-iam.com/get-started/complete-tutorial.html) deploys a managed Keycloak cluster for free.

## Create the Keycloak client

In Keycloak, open **Clients** and click **Create client**. Set a **Client ID**, for example `kestraclient`:

![The General settings step of Create client in Keycloak, with the client ID kestraclient](./client1.png)

On the **Capability config** step, turn on **Client authentication** and keep **Standard flow** selected:

![The Capability config step of Create client, with Client authentication on and Standard flow selected](./client2.png)

On the **Login settings** step, set `https://{{ yourKestraInstanceURL }}/oauth/callback/keycloak` as the valid redirect URI and `https://{{ yourKestraInstanceURL }}/ui` as the valid post-logout redirect URI, then click **Save**.

![The Login settings step of Create client, with a valid redirect URI and a valid post-logout redirect URI](./redirect-uri.png)

## Configure Kestra

Add the client to the Kestra configuration:

```yaml
micronaut:
  security:
    oauth2:
      enabled: true
      clients:
        keycloak:
          client-id: "{{clientId}}"
          client-secret: "{{clientSecret}}"
          openid:
            issuer: "https://{{keyCloakServer}}/realms/{{yourRealm}}"
```

Copy the client ID from the client's **Settings** tab:

![The Settings tab of the kestraclient client in Keycloak, showing its client ID](./clientId.png)

Copy the client secret from the client's **Credentials** tab:

![The Credentials tab of the kestraclient client, showing the client secret](./clientSecret.png)

Set a default role in your [Kestra Security and Secrets configuration](../../../../configuration/05.security-and-secrets/index.md) to assign initial permissions to new SSO users.

```yaml
kestra:
  security:
    defaultRole:
      name: Editor
      description: Default Editor role
      permissions:
        FLOW:
          - VIEW
          - LIST
          - CREATE
          - UPDATE
          - DELETE
          - EXECUTE
          - DISABLE
          - ENABLE
          - VALIDATE
          - EXPORT
          - IMPORT
        EXECUTION:
          - VIEW
          - LIST
          - UPDATE
          - DELETE
          - RESTART
          - KILL
          - REPLAY
          - PAUSE
          - RESUME
          - CHANGE_LABELS
          - ACCESS_LOGS
          - ACCESS_OUTPUTS
          - ACCESS_FILES
          - EXPORT
          - UNQUEUE
          - FORCE_RUN
          - FOLLOW
```

:::alert{type="info"}
Depending on your Keycloak configuration, you may need to adjust the issuer URL.
:::

For more configuration details, refer to the [Keycloak OIDC configuration guide](https://guides.micronaut.io/latest/micronaut-oauth2-keycloak-gradle-java.html).

If Kestra and Keycloak can start at the same time, set `kestra.security.oidc.validate-issuers` to `true` and give Kestra a restart policy, so that Kestra keeps restarting until Keycloak responds instead of starting without a working login. See [Stop startup when the identity provider is unreachable](../index.md#stop-startup-when-the-identity-provider-is-unreachable).

## Logout and session termination

By default, logging out of Kestra ends the Kestra session but not the Keycloak SSO session. At the next login, Keycloak skips the username and password prompt and signs the user in again through the still-active session.

To fully terminate the Keycloak session on logout, add `end-session` to your configuration:

```yaml
micronaut:
  security:
    oauth2:
      enabled: true
      clients:
        keycloak:
          client-id: "{{clientId}}"
          client-secret: "{{clientSecret}}"
          openid:
            issuer: "https://{{keyCloakServer}}/realms/{{yourRealm}}"
            end-session:
              enabled: true
              url: "https://{{keyCloakServer}}/realms/{{yourRealm}}/protocol/openid-connect/logout"
```

To also make users enter their credentials at every Kestra login, even when a Keycloak SSO session is active, add `?prompt=login` to the authorization URL:

```yaml
micronaut:
  security:
    oauth2:
      clients:
        keycloak:
          openid:
            authorization:
              url: "https://{{keyCloakServer}}/realms/{{yourRealm}}/protocol/openid-connect/auth?prompt=login"
```

These two settings are independent: `end-session` controls what happens on logout, while `prompt=login` controls what happens on the next login attempt.

## Manage groups via OIDC claims

If you can't use [SCIM with Keycloak](../../scim/keycloak/index.md), Kestra can read user groups from an OIDC claim instead, with Keycloak as the source of truth for group membership. This requires a `groups` client scope that adds the user's groups to a claim in the ID token.

### Create a groups client scope

In Keycloak, open **Client scopes** and click **Create client scope**. Name it `groups`, set **Type** to **Default**, and keep **Protocol** set to **OpenID Connect**:

![The Create client scope form, with the name groups, the type Default, and the protocol OpenID Connect](./01-groups_create_client_scope.png)

### Add a group membership mapper

In the `groups` scope, open the **Mappers** tab and click **Configure a new mapper**:

![The Mappers tab of the groups client scope, with the Configure a new mapper button](./02-add-mappers.png)

Select **Group Membership**:

![The Configure a new mapper dialog, listing mapper types including Group Membership](./03-configure-mappers.png)

Set the following, then click **Save**:
- **Name**: `groups`
- **Token Claim Name**: `groups`
- **Full group path**: Off
- **Add to ID token**: On

![The Add mapper form for a Group Membership mapper named groups, with the token claim name groups, Full group path off, and Add to ID token on](./04-mapper-details.png)

### Add the client scope to your client

Open **Clients**, select your Kestra client, and on its **Client scopes** tab, add the `groups` scope:

![The Add client scopes to kestraclient dialog, with the groups scope selected](./05-add_client_scope.png)

### Request the groups scope in Kestra

Add `groups` to the client's scopes in the Kestra configuration:

```yaml
micronaut:
  security:
    oauth2:
      enabled: true
      clients:
        keycloak:
          client-id: "{{clientId}}"
          client-secret: "{{clientSecret}}"
          openid:
            issuer: "https://{{keyCloakServer}}/realms/{{yourRealm}}"
          scopes: ["openid", "profile", "email", "groups"]
```

Then configure Kestra to synchronize groups from the `groups` claim:

```yaml
kestra:
  security:
    oidc:
      groups-claim-path: "groups"
```

Kestra then reads the user's groups from the `groups` claim of the ID token. Kestra never creates these groups: create each one in Kestra with the same name as the Keycloak group, and bind it to roles, as described in [Group sync](../index.md#group-sync).
