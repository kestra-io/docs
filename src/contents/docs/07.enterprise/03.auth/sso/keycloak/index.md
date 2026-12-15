---
title: Set Up Keycloak SSO in Kestra
h1: Integrate Keycloak as Your OIDC Identity Provider
description: Integrate Keycloak SSO with Kestra. Configure OpenID Connect authentication to manage user access via your Keycloak identity provider.
sidebarTitle: Keycloak SSO
icon: /src/contents/docs/icons/tutorial.svg
editions: ["EE", "Cloud"]
---

Set up Keycloak as an OIDC provider for Kestra authentication. In conjunction with SSO, see the [Keycloak SCIM provisioning guide](../../scim/keycloak/index.md).

## Start a Keycloak service

If you don't have a Keycloak server already running, you can use a managed service like [Cloud IAM](https://app.cloud-iam.com).

See the [Keycloak tutorial documentation](https://documentation.cloud-iam.com/get-started/complete-tutorial.html) to deploy a managed Keycloak cluster for free.

## Configure Keycloak client

Once in Keycloak, create a new client:

![Create Client](./client1.png)
![Client Settings](./client2.png)

Set `https://{{ yourKestraInstanceURL }}/oauth/callback/keycloak` as the valid redirect URI and `https://{{ yourKestraInstanceURL }}/logout` as the valid post-logout redirect URI.

![Redirect URI](./redirect-uri.png)

## Kestra Configuration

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
    endpoints:
      logout:
        get-allowed: true
```

Retrieve the `clientId` and `clientSecret` from the Keycloak UI:

![Client ID](./clientId.png)
![Client Secret](./clientSecret.png)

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

By default, clicking logout in Kestra clears the Kestra session but does not terminate the underlying Keycloak SSO session. The next login will skip the username and password prompt and automatically re-authenticate the user via the still-active Keycloak session.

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
      endpoints:
        logout:
          get-allowed: true
```

If you also want to force users to re-enter their credentials on every Kestra login — even when an active Keycloak SSO session exists — add `?prompt=login` to the authorization URL:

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

If you are unable to use [SCIM with Keycloak](../../scim/keycloak/index.md), you can configure Kestra to source user groups from OIDC claims. In this setup, Keycloak acts as the single source of truth for user group membership. This method requires creating a `groups` client scope that exposes group membership via a claim in the ID Token.

### Create a groups client scope

In Keycloak, go to **Client Scopes** and click **Create Client Scope**. Name it `groups`, set Type to **Default**, and keep Protocol as **OpenID Connect**.

![Create Client Scope](./01-groups_create_client_scope.png)

### Add a group membership mapper

In the newly created `groups` scope, go to the **Mappers** tab and click **Configure a new mapper**.

![Add Mappers](./02-add-mappers.png)

Select **Group Membership** from the list of available mapper types.

![Configure Mapper](./03-configure-mappers.png)

Configure the mapper with the following settings:
- **Name**: `groups`
- **Token Claim Name**: `groups`
- **Full group path**: Off
- **Add to ID token**: On

![Mapper Details](./04-mapper-details.png)

### Add the client scope to your client

Go to **Clients**, select your Kestra client, and add the `groups` client scope.

![Add Client Scope](./05-add_client_scope.png)

### Configure Kestra

Update your Micronaut configuration to include `groups` in the scopes:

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
    endpoints:
      logout:
        get-allowed: true
```

Then configure Kestra to synchronize groups from the `groups` claim:

```yaml
kestra:
  security:
    oidc:
      groups-claim-path: "groups"
```

Once configured, Kestra will source user groups from the `groups` claim in the ID Token, with Keycloak as the single source of truth. Kestra never creates these groups: create each one in Kestra with the same name as the Keycloak group, and bind it to roles, as described in [Group sync](../index.md#group-sync).
