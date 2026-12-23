---
title: "Service Accounts in Kestra Enterprise: CI/CD Auth"
h1: Create Service Accounts for Programmatic and CI/CD Access
description: Create and manage Service Accounts in Kestra. Securely authenticate external applications and CI/CD pipelines with programmatic access tokens.
sidebarTitle: Service Accounts
icon: /src/contents/docs/icons/admin.svg
editions: ["EE", "Cloud"]
version: ">= 0.15.0"
docId: service-accounts
---

Service accounts represent applications or CI/CD systems that access Kestra programmatically. Each service account has a name, an optional description, an optional group assignment, and a list of roles that grant it permissions to specific resources.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/5_rVseynye4?si=LdgbY4LOwYLgIat2" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

## Service accounts vs. users

A service account authenticates with an API token. It has no personal information, and it has no password unless an Instance Owner sets one. Users interact with both the UI and the API, using a password or an API token.

## Creating a service account

Service accounts are created under **IAM → Service Accounts**. Each has a name, optional description, optional group assignment, and roles that grant access to specific resources. API tokens are generated from the service account's details view and are shown only at creation.

## Users, service accounts, and API tokens

You can create an API token for a regular user as well. While service accounts are recommended for programmatic access from CI/CD or external applications, user API tokens are useful when you want programmatic actions to be tracked and audited against a specific person.

## Basic authentication for a service account

Some tools can only send a username and a password. To use one with a service account, give the service account a username when you create it. The username accepts lowercase letters, digits, and hyphens, and you can't change it after creation. If you leave it empty, Kestra generates a UUID.

An Instance Owner then sets the password with **Set password** on the service account's page, or with `PATCH /api/v1/users/{id}/password`, where `{id}` is the service account's ID. The service account can then authenticate with its username and password, the same way a user does with [basic authentication](../04.authentication/index.md#basic-authentication). The password doesn't [expire](../rbac/index.md#password-expiration-and-reuse) with `password-max-age`.

## Allocating service accounts to groups

Each service account can be attached to one or more groups, such as a “Bots” group that centrally governs programmatic access for CI/CD across multiple projects with a single role.

## CLI token usage

[`kestractl`](../../../kestra-cli/kestractl/index.md) authenticates with a service account's API token through the `--token` flag or the `KESTRACTL_TOKEN` environment variable. This uploads the contents of the local `scripts` folder to the `scripts` folder of the `prod` namespace's files:

```bash
export KESTRACTL_HOST=https://kestra.example.com
export KESTRACTL_TOKEN=<service-account-api-token>
kestractl nsfiles upload prod ./scripts scripts --no-root --override
```

In CI pipelines, store the token as a masked secret instead of writing it in the pipeline file.

## Service account name convention

Follow the DNS naming convention when naming service accounts. The `name` property must:
- contain at most 63 characters
- contain only lowercase alphanumeric characters or hyphens (`-`)
- start with an alphanumeric character
- end with an alphanumeric character.

Examples:
- ✅ `my-service-account` is a valid name
- ✅ `my-service-account-1` is a valid name
- ❌ `MY_SERVICE_ACCOUNT` is not a valid name because it contains uppercase characters and underscores
- ❌ `myServiceAccount` is not a valid name because it contains uppercase characters and camel case
- ❌ `my-service-account-` is not a valid name because it ends with a hyphen.

Kestra uses the DNS-style naming convention so that service account names remain valid across contexts where they may be forwarded, such as Kubernetes pod labels.
