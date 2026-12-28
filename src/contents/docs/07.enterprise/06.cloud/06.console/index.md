---
title: "Kestra Cloud Console: Organization, Members, and Instances"
h1: Manage Kestra Cloud in Console
description: Use Kestra Cloud Console to manage your organization's members, check each instance's status, usage and concurrency, and set up single sign-on and login security.
sidebarTitle: Console
icon: /src/contents/docs/icons/admin.svg
editions: ["Cloud"]
---

[Console](https://console.kestra.io) is where you manage your Kestra Cloud instances and [billing](../05.billing/index.md). Your Kestra instance is where you and your team build and run flows.

Console members are the people who manage instances and billing. They're separate from the users of your instances: a Console member has no access to an instance, and an instance user has no access to Console. To give someone access to your flows, invite them in the instance. See [Getting started](../01.getting-started/index.md#step-5-invite-your-team).

## Sign in

Go to [console.kestra.io](https://console.kestra.io) and sign in with Google, with Microsoft or with a login code sent to your email.

A login code has 8 digits, is valid for 15 minutes, and works once. Asking again within a minute sends no new email. If it doesn't arrive, allowlist `noreply@kestra.io` in your email filter. Email addresses with a `+` and disposable email domains can't receive a login code: sign in with Google or Microsoft instead.

## Members and permissions

Each member of your organization has a level per area: **None**, **Read** or **Write**.

| Area | Read | Write |
| --- | --- | --- |
| **Cloud Instances** | See your instances, their status, usage and concurrency | Also change and apply the instance configuration, including SSO |
| **Members** | No effect | Open **Users**: add, edit and remove members |
| **Billing** | See the Billing page, usage and invoices | Also subscribe, change or cancel the plan, set the usage budget, and update payment details |

Two presets cover most needs:

- **Admin:** Write on every area. The person who creates the organization gets this preset.
- **Member:** Read on Cloud Instances, and no access to Billing or Members.

:::alert{type="warning"}
Members with **Members: Write** can give any permission to anyone, themselves included. Give it only to people you would make an admin.
:::

### Add a member

1. In Console, open **Users** and click **Add**.
2. Enter the person's email.
3. Pick **Admin** or **Member**, or set each level yourself. At least one level must be other than **None**.
4. To email them, tick **Send notification email to user upon confirmation**.
5. Click **Add user access**.

Access is live right away. If the person has no Console account yet, one is created with that email, and they see your organization when they first sign in.

To change someone's access, click the pencil icon on their row. To remove them, click the delete icon. You can't remove yourself, or take **Members: Write** off your own access.

## Your instances

Open **Instances** to see each instance and its state:

| State | Meaning |
| --- | --- |
| **Up** | Running normally |
| **Spinning up** | Starting, or applying a change |
| **Degraded** | Running with a problem. If it lasts, contact [Kestra support](mailto:support@kestra.io). |
| **Offboarding** | Stopping, for example after a trial ends without a subscription or after a pending payment. See [when your instance stops](../05.billing/index.md#when-your-instance-stops). |
| **Unknown** | Console can't read the state right now |

Expand an instance to see:

- **Usage:** task runs and compute used this period. For billing, see the [Billing](../05.billing/index.md) page.
- **Concurrency:** slots in use against your limit over the last 24 hours, 7 days or 30 days, with the peak and how long the instance spent at the limit. If it often hits the limit, click **Add slots** to upgrade your plan.
- **Details:** the display name, timezone and data retention (7 days by default; to keep data longer, contact [Kestra support](mailto:support@kestra.io)).

**Custom domain:** serve an instance on your own domain. Available on request: click **Contact sales** on the instance.

## Configure an instance

From an instance, open **Configuration** and click **Edit**. You need **Cloud Instances: Write**; with Read, you see the page but can't change it.

| Section | What you can set |
| --- | --- |
| **Authentication & SSO** | Single sign-on providers, see [below](#set-up-single-sign-on) |
| **Login Security** | Standard login (email and password), email one-time password, and brute-force protection (failed attempts and monitoring window) |
| **Advanced** | Token lifetimes (access token, refresh token, cookie max age) and invitation expiry |
| **Cloud provider access** | **Keyless cloud access (OIDC)**: flows get short-lived AWS, Google Cloud, or JFrog credentials with no key stored in Kestra. Available on request: [contact sales](https://kestra.io/demo). See [OIDC issuer](../../03.auth/oidc-issuer/index.md). |

To apply your changes:

1. Click **Save**.
2. Click **Apply changes** in the notice, then confirm.

Applying restarts the instance, which takes a few minutes. The instance shows **Changes saved, waiting to be applied** until you apply, then **All changes applied**.

Good to know:

- At least one login method must stay on: standard login, email one-time password, or an SSO provider.
- **Apply changes** is refused while another apply is running, or while Kestra support has locked the instance.
- **Reset to defaults** turns standard login and one-time password back on and removes everything else you set, SSO included. It can't be undone.

## Set up single sign-on

Kestra Cloud supports single sign-on over OpenID Connect. You can set up **Google** and **Microsoft Entra ID** (formerly Azure AD) yourself.

Okta, Keycloak, and other OpenID Connect providers are available as an add-on. To set one up, contact [Kestra support](mailto:support@kestra.io).

1. In your identity provider, create an OpenID Connect application. Follow the [Google](../../03.auth/sso/google-oidc/index.md) or [Microsoft](../../03.auth/sso/microsoft-oidc/index.md) guide, and use your instance URL wherever it says `http://localhost:8080`, for example `https://<your-instance>.kestra.cloud/oauth/callback/microsoft`.
2. In Console, open the instance's **Configuration**, click **Edit**, and set up the provider under **Authentication & SSO**: enter the **Client ID**, **Client Secret** and **Issuer URL**.
3. Click **Save**, then **Apply changes**.

Skip the configuration file steps in those guides: on Kestra Cloud, Console applies the configuration for you. Each time you edit a provider, enter the client secret again.

To make SSO the only way in, turn off **Standard login** and **Email one-time password** under **Login Security**.

## Billing

Subscriptions, usage budgets, invoices and payment details are on the **Billing** page. See [Billing in Kestra Cloud](../05.billing/index.md).
