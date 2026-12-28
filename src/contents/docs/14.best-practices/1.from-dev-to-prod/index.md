---
title: "Dev to Production in Kestra: Promote Flows Safely"
h1: Promote Kestra Flows from Development to Production with Git
sidebarTitle: Dev to Prod
icon: /src/contents/docs/icons/best-practices.svg
description: Recommended patterns for promoting Kestra flows from development to production environments using Git and CI/CD.
---

Common patterns for deploying flows from development to production environments.

## Move flows from development to production safely

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/iM4mjIEsxMY?si=zJtwEyGUmvclfXEU" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

## Development environment

A best practice with Kestra is to maintain a dedicated **development instance** where users can create and test flows safely. This environment acts as a sandbox, allowing experimentation without impacting production or critical business operations.

Deploy the development instance on infrastructure your team can reach, such as a [Kubernetes cluster](../../02.installation/03.kubernetes/index.md), and keep it isolated from production workloads. Developers work from their own machines and connect to this shared instance from the Kestra UI, an [IDE extension](../../ide-extensions/index.mdx), or [`kestractl`](../../kestra-cli/kestractl/index.md). The whole team then tests against one set of plugins and configuration instead of separate local installs. To choose how to isolate development and connect your tools, see [Develop with Kestra](../3.develop-with-kestra/index.md).

## Production environment

The production instance should be secured and tightly controlled, as it runs critical workflows that directly impact end users.

A common best practice is to **limit access** to production systems. Two areas should be considered:

- User access
- Flow deployments

### User access

In **Kestra Enterprise**, user management is streamlined through [RBAC](../../07.enterprise/03.auth/rbac/index.md) and [SSO](../../07.enterprise/03.auth/sso/index.md).
Administrators can define fine-grained access using role policies such as *Admin* or *Viewer*, ensuring proper access control across all resources. Learn more in the [Enterprise documentation](../../07.enterprise/index.mdx).

For open-source users, it’s recommended to run a **restricted production instance**, accessible only to administrators and your [CI/CD system](../../version-control-cicd/cicd/index.md).

### Flow deployments

Kestra supports several deployment strategies:
- [Via the UI](../../09.ui/01.flows/index.md)
- [Promote](../../07.enterprise/02.governance/promote/index.md) (Enterprise Edition) — move flows between environments directly from the UI with a diff review and confirmation gate, no Git or pipeline required
- [Git synchronization](../../version-control-cicd/04.git/index.md)
- [CI/CD pipelines](../../version-control-cicd/cicd/index.md)
- [Terraform](../../13.terraform/index.mdx)
- [API](../../api-reference/index.mdx)

Choose a method that aligns with your organization’s existing deployment processes.

A common approach is to move flows from development to production using a **version control system** (such as Git) combined with **CI/CD automation**.

In this pattern, developers commit flow changes to Git. Once the pull request is approved, the CI/CD system deploys the updated flows to the production instance.

Flows can be committed to Git using:
- Manual export or copy-paste from the UI
- The [`git.PushFlows` task](/plugins/plugin-git/io.kestra.plugin.git.pushflows)

CI/CD deployment to production can be automated with:
- GitHub Actions, GitLab CI/CD, Jenkins, or Azure DevOps
- Terraform
- [`kestractl`](../../kestra-cli/kestractl/index.md)

For more details on CI/CD automation, refer to the [CI/CD guide](../../version-control-cicd/cicd/index.md).

## Git example

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/02bFAu-rpxU?si=bzj_Gs_mxxocdhd2" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

You can use the [`git.SyncFlows` task](/plugins/plugin-git/io.kestra.plugin.git.syncflows) together with a [trigger](../../05.workflow-components/07.triggers/index.mdx) to automatically pull flows from the `main` branch of your Git repository.

This enables Kestra to manage the synchronization process directly, minimizing the need for external tools.

You can schedule synchronization using:
- A [Schedule trigger](../../05.workflow-components/07.triggers/01.schedule-trigger/index.md) to pull flows at regular intervals (e.g., nightly)
- A [Webhook trigger](../../05.workflow-components/07.triggers/03.webhook-trigger/index.md) to pull updates whenever new commits are pushed to `main`

See [Sync from Git](../../version-control-cicd/04.git/02.sync-from-git/index.md#sync-flows) for details.

To push flows from development to Git, use the [`git.PushFlows` task](/plugins/plugin-git/io.kestra.plugin.git.pushflows).
This ensures flows are validated before being saved — Kestra will reject invalid flows automatically.

You can also automate pull requests with the [`create.Pulls` task](/plugins/plugin-github/github-pull-requests/io.kestra.plugin.github.pulls.create), which creates a PR to `main` for review before deploying to production.

:::alert{type="info"}
While Kestra validates flow syntax, it does not detect logical or runtime errors. Always test flows thoroughly before promoting them to production.
:::

## CI/CD example

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/4MqtD9VtGVs?si=6yuJkPkq29SzKy_r" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

CI/CD pipelines can automatically deploy flows from Git to your Kestra production instance when changes are merged into the `main` branch.

For GitHub, Kestra provides an official [Deploy Action](../../version-control-cicd/cicd/01.github-action/index.md) that installs and runs [`kestractl`](../../kestra-cli/kestractl/index.md) to perform deployments.
You can pair this with the [Validate Action](../../version-control-cicd/cicd/01.github-action/index.md), which checks that flows are valid before merging.

By enforcing required status checks on pull requests, you can prevent invalid flows from being merged and deployed to production.

:::alert{type="info"}
If a flow contains invalid syntax, the **Deploy Action** will fail.
:::
