---
title: "MCP Flows: Expose Kestra Flows as AI Tools"
h1: Expose Your Flows as Tools for External AI Agents
description: Expose Kestra flows as MCP tools that Claude, Cursor, and other AI agents can call. Group them on MCP servers, choose authentication, and connect clients.
sidebarTitle: MCP Flows
icon: /src/contents/docs/icons/ai.svg
version: ">= 2.0.0"
editions: ["OSS", "EE", "Cloud"]
docId: mcp-servers
---

MCP Flows exposes your Kestra flows as named tools that external AI agents discover and call over MCP.

This page is for Kestra administrators and flow authors who want Claude, Cursor, or another AI agent to run their flows. Kestra has two other MCP features:

| You want an agent to… | Use |
| --- | --- |
| Run your own flows as tools | MCP Flows (this page) |
| Operate your Kestra instance: read flows and executions, restart executions | [Kestra MCP Server](../../develop-with-ai/05.kestra-mcp-server/index.md) |
| Look up plugin schemas, blueprints, and docs while it writes flows | [Docs MCP Server](../../develop-with-ai/02.kestra-mcp-resources/index.md) |

With MCP Flows, you create MCP servers in a tenant and attach flows to them. Each server uses the [Model Context Protocol](https://modelcontextprotocol.io). Any flow with an [`McpToolTrigger`](../../05.workflow-components/07.triggers/06.mcp-tool-trigger/index.md) is registered as a named tool on its target server. AI agents discover the tool list at connection time, so adding or removing triggers takes effect without restarting clients.

## Two directions: Kestra as server vs. Kestra as client

Kestra supports MCP in both directions:

| Direction | How | When to use |
|---|---|---|
| **Kestra as MCP server** | `McpToolTrigger` and an MCP server | External AI agents (Claude, Cursor) call your flows as tools |
| **Kestra as MCP client** | MCP client tasks (`SseMcpClient`, `StreamableHttpMcpClient`, `StdioMcpClient`, `DockerMcpClient`) | Your flows call external MCP servers as part of an `AIAgent` task |

This page covers Kestra as an MCP server for your flows. To call external MCP servers from a flow, see [MCP clients](../01.ai-agents/index.md#mcp-clients).

## Default server

A `default` MCP server is automatically provisioned for every tenant on startup. You can use it immediately with no setup needed. The `McpToolTrigger`'s `mcpServer` property defaults to `"default"`, so a minimal trigger requires no explicit server reference. The `default` server cannot be deleted, and you cannot create another server with the ID `default`.

## Managing MCP servers

Navigate to **Tenant → MCP Flows** in the left sidebar to view, create, edit, and manage MCP servers.

To script the same tasks, [install `kestractl`](../../kestra-cli/kestractl/index.md#installation) and use its [`mcp-servers` commands](../../kestra-cli/kestractl/index.md#mcp-servers), or call the REST API at `/api/v1/{tenant}/mcp-servers`.

Each server has the following fields:

| Field | Description |
|---|---|
| `id` | Server ID, shown as **Server ID** in the UI. Must start with a lowercase letter or digit and contain only lowercase letters, digits, hyphens, and underscores. |
| `description` | Optional description shown in the UI. |
| `instructions` | Optional instructions that the server sends to MCP clients when they connect. Use them to guide agent behavior, for example to restrict which tools to call. |
| `serverType` | `PRIVATE` (default) or `PUBLIC`. A private server requires authentication; a public server accepts unauthenticated connections. |
| `authType` | `BASIC` (default), `API_TOKEN`, or `OAUTH`. See [Authentication types](#authentication-types). |
| `oauthProvider` | Name of the OIDC provider to accept tokens from. Required when `authType` is `OAUTH`, and must not be set otherwise. |
| `oauthScopesSupported` | Scopes advertised in the server's OAuth Protected Resource Metadata document, for example `openid`, `profile`, `email`. Required when `authType` is `OAUTH`, and must not be set otherwise. |
| `disabled` | Whether the server is disabled. |

### Authentication types

| Auth type | Available in | Notes |
|---|---|---|
| `BASIC` | OSS, EE | Username and password required on connect. |
| `API_TOKEN` | EE and Cloud | API token required on connect. Rejected on OSS with a `403` error. |
| `OAUTH` | EE and Cloud | OAuth 2.0 flow. Required for browser-based MCP clients such as Claude web. Rejected on OSS with a `403` error. Requires `oauthProvider` and `oauthScopesSupported`. |

Keep servers private unless you have a specific reason to expose them publicly. A public server allows any MCP client to call any flow registered on it without authentication.

In the Enterprise Edition, when a private server refuses a call from an identified caller, for example because the server doesn't accept that authentication method, Kestra records an `ACCESS_DENIED` entry in the [audit logs](../../07.enterprise/02.governance/06.audit-logs/index.md) of the MCP server. Calls without credentials aren't recorded, because an OAuth client starts every connection with one to receive the authentication challenge.

### Configuring OAuth authentication

`OAUTH` auth requires an OIDC provider configured in your Kestra instance (the same configuration used for SSO). See [SSO configuration](../../07.enterprise/03.auth/sso/index.md) for how to set up an OIDC provider under `micronaut.security.oauth2.clients`.

Once a provider is configured, set `authType` to `OAUTH` on the MCP server and set `oauthProvider` to the provider's configured name, `my-oidc-provider` in the following example. Kestra rejects a name that doesn't match a configured provider.

```yaml
# kestra.yml
micronaut:
  security:
    oauth2:
      clients:
        my-oidc-provider:
          client-id: <client-id>
          client-secret: <client-secret>
          openid:
            issuer: https://accounts.example.com
```

When a client connects to an `OAUTH`-protected MCP server and presents no token, the server responds with a `WWW-Authenticate` header pointing to the OAuth Protected Resource Metadata endpoint (RFC 9728). MCP-compliant clients such as Claude web discover the OIDC provider from this automatically and initiate the authorization code + PKCE flow; no manual client configuration is needed beyond the MCP server URL.

Kestra identifies the user from the access token's `email` claim. For Microsoft Entra ID, it uses `preferred_username` instead when that claim holds an email address. A token without an email is rejected.

The same rules apply as for an [SSO login](../../07.enterprise/03.auth/sso/index.md#users-and-groups):

- A user who already has a Kestra account has their groups synced from the token, then connects if they still have access to a tenant. See [Group sync](../../07.enterprise/03.auth/sso/index.md#group-sync).
- A user who doesn't have an account yet is created on their first connection if one of their groups exists in Kestra, a tenant has a default role, or they have a pending invitation. Otherwise, the connection is rejected. See [First login](../../07.enterprise/03.auth/sso/index.md#first-login).

Unlike an ID token, an access token often has no groups claim at all, so Kestra doesn't read a missing claim as "no groups". When the access token has no groups claim, an existing user keeps their groups, and a new user is created only through a default role or an invitation. With [LDAP group sync](../../07.enterprise/03.auth/sso/ldap/index.md#group-sync-with-sso-group_sync_only), the user's LDAP groups are synced instead.

<!-- TODO(runtime test): verified against kestra-ee develop source only (OpenIdUserResolver.resolveFromAccessToken: email from JWTUtils.getEmailFromClaims, findByUsername, provisionNewUser via IdentityProviderUserProvisioner + InvitationService.canSignIn, group sync via syncUserWithExistingExternalGroups when the groups claim or LDAP group sync is present; McpOAuthTokenValidator caches the resolved user per token hash for 5 minutes). Missing groups claim (kestra-ee#13062 / #13302): groupsFromClaims leaves groups untouched for an access token, while an ID token with groups-claim-path set counts as no groups. Not run live: the local develop image predates kestra-ee#13249, and no OIDC provider is set up locally. -->

Kestra accepts a token only if its issuer matches the provider named in `oauthProvider`. Also set `oauthScopesSupported` to the scopes MCP clients should request, for example `openid`, `profile`, and `email`. Kestra advertises them in the Protected Resource Metadata document.

## Connect an AI agent client

Open a server in the UI and click the **Connect** tab. It shows the server URL, `<kestra-url>/api/v1/<tenant>/mcp/<server-id>`, and ready-to-paste configuration snippets for each supported client:

- **Claude Desktop**: a JSON block to add to `claude_desktop_config.json`. Claude Desktop does not support HTTP MCP servers natively, so the snippet uses `npx mcp-remote` as a bridge.
- **Claude Code**: a `claude mcp add` command that uses `--transport http`.
- **Cursor**: a JSON block to add to `~/.cursor/mcp.json`.
- **Codex (OpenAI)**: a TOML block to add to `~/.codex/config.toml`.

For Basic Auth, the snippets contain a `${KESTRA_BASIC_AUTH}` placeholder. MCP clients store this text literally and do not expand it when they connect, so replace it with the base64-encoded `username:password` value. In Claude Code, let your shell compute the value when you add the server:

```bash
claude mcp add <server-id> <server-url> \
  --transport http \
  --header "Authorization: Basic $(echo -n 'username:password' | base64)"
  # For an API_TOKEN server, use your API token instead:
  # --header "Authorization: Bearer <your-api-token>"
```

## Viewing registered tools

The **Tool Flows** tab on each server lists all flows that have an `McpToolTrigger` pointing at that server. Use this to audit which flows are exposed and to navigate directly to a flow's trigger configuration.

To list the same tools from the command line, run `kestractl mcp-servers tools <server-id>`.

## RBAC (Enterprise)

In the Enterprise Edition, `MCP_SERVER` is a first-class RBAC resource. See [RBAC](../../07.enterprise/03.auth/rbac/index.md#mcp-server-permissions) for the default role assignments.

Access to a private server is also flow-scoped: a user can connect to a private MCP server only if they have `FLOW: EXECUTE` permission on at least one namespace that has a flow with an `McpToolTrigger` pointing at that server. If no flow points at the server yet, any authenticated user can connect.

## MCP server cache configuration

By default, each webserver node caches MCP server configuration in memory and hot-reloads it when a server is created, updated, or deleted. Two optional properties control the cache behavior:

| Property | Default | Description |
|---|---|---|
| `kestra.mcp.server-cache-config.maximum-size` | `500` | Maximum number of MCP server entries to cache. |
| `kestra.mcp.server-cache-config.expire-after-access` | `PT5M` | How long a cache entry remains valid after last access. |

Example configuration:

```yaml
kestra:
  mcp:
    server-cache-config:
      maximum-size: 200
      expire-after-access: PT10M
```

Adjust these only if you have a large number of MCP servers or tight memory constraints. The defaults are sufficient for most deployments.
