---
title: "Ansible AWX Hasn't Shipped Since July 2024: What Are Your Options?"
metaTitle: "AWX Hasn't Shipped Since July 2024: What Are Your Options?"
description: "AWX no longer publishes releases. Compare your options: keep running AWX, move to AAP, or keep your playbooks and replace the controller with Kestra."
date: 2026-12-15T10:00:00
category: Solutions
author:
  name: Fernando Mattos
  linkedin: https://www.linkedin.com/in/fbmattos/
  image: fmattos
  role: Solutions Marketing Lead
image: ./main.png
---

On November 16, 2026, the Ansible AWX maintainers removed the project's release pipeline, stating that AWX releases are no longer published. Until then, teams running AWX could reasonably assume that the gap between releases was due to the ongoing refactor and that a new version would eventually ship. The refactor continues, but there's no release planned.

If you're running AWX today, you have three options: continue running it and take responsibility for maintaining your deployment, move to Red Hat Ansible Automation Platform (AAP), or keep your Ansible automation and move to a different orchestration platform.

## What Is Happening With Ansible AWX?

Ansible Tower was Red Hat's original product for running Ansible automation across a team. AWX is the upstream open source project behind Tower. AAP is Red Hat's broader commercial automation platform, and what used to be Tower is now one of its components, called the automation controller.

Here's where AWX stands as of December 2026:

- **Last release:** 24.6.1, published on July 2, 2024. As of December 9, 2026, there are no newer release tags in the repository.
- **Release pipeline:** On November 16, 2026, the maintainers [removed the release pipeline](https://github.com/ansible/awx/pull/16803) and confirmed that AWX releases are no longer published.
- **Development:** The repository still receives commits, and the refactor continues on the `devel` branch, with no release planned.

We track changes to the repository and statements from the maintainers on our [AWX release status page](/resources/infrastructure/awx-release-status).

## Option 1: Continue Running AWX

If your AWX deployment is stable, your automation meets your requirements, and your team has the expertise to maintain the platform, continuing to run AWX is a reasonable decision. The lack of new releases doesn't change what your existing installation can do. Your team will, however, need to take responsibility for maintaining it over time.

That includes patching container images and managing Python dependencies. If you deploy AWX with the AWX Operator, you'll also need to test compatibility with newer versions of Kubernetes. The operator's last release (2.19.1) was also published on July 2, 2024. Depending on how your organization handles security and infrastructure upgrades, the amount of work involved tends to grow over time.

Here are some reasons to revisit that decision:

- **Security:** Your security team finds vulnerabilities in the controller or its dependencies that your team can't easily remediate.
- **Infrastructure upgrades:** A Kubernetes or dependency upgrade breaks AWX or the AWX Operator.
- **Maintenance effort:** Maintaining AWX starts taking significant engineering time away from developing and maintaining your automation.
- **New requirements:** Your team needs orchestration capabilities beyond what your AWX deployment provides.
- **Self-service:** People outside your automation team need to run jobs, and the AWX UI exposes more than they should touch, so you end up building and maintaining your own front end in front of AWX.

If you're happy with AWX and primarily want ongoing releases and commercial support, consider [Ascender](https://ciq.com/products/ascender-pro), CIQ's downstream rebuild of AWX. Ascender has its own release cycle, with version 25.6.3 released in October 2026. CIQ also offers paid support.

## Option 2: Move to Red Hat Ansible Automation Platform

AAP makes sense for teams whose infrastructure automation is built primarily around Ansible and who want commercial support from Red Hat. Your engineers are already familiar with most of the controller concepts, and both AWX and the AAP automation controller can be managed as code using the controller collection. Red Hat also continues to release new versions of AAP, with 2.6 followed by 2.7 in June 2026.

When evaluating AAP, consider the following:

- **Pricing:** [AAP](/vs/ansible-automation-platform) is priced per managed node. Red Hat's [AWS Marketplace listing](https://aws.amazon.com/marketplace/pp/prodview-sa5doyy5jsvkm) shows an annual subscription of $19,250 per 100 managed nodes. Factor in how many nodes you manage today and how much you expect that number to grow.
- **Logic between steps:** AAP workflow templates let you chain job templates based on success, failure or regardless of the outcome, and include approval nodes. Branching based on data returned by a job and implementing loops at the orchestration level require the automation orchestrator, a paid add-on on AAP 2.7. You can also implement logic and call other tools from within your Ansible playbooks.
- **AI agents:** AAP's MCP server, which lets AI agents interact with the platform, has been in technology preview since 2.6.4, so Red Hat doesn't support it for production use. Running AI agent steps within a workflow requires the automation orchestrator, the same paid add-on.

If you're already running AAP, you may be evaluating your options ahead of a renewal or upgrade. AAP 2.4 reached [end of maintenance support](https://www.redhat.com/en/blog/end-of-maintenance-support-for-ansible-automation-platform-2.4) on June 30, 2026. Getting current requires moving to RHEL 9 first, and there's no direct upgrade path from 2.4 to 2.7. Include the engineering effort involved in that upgrade when comparing your options.

## Option 3: Keep Ansible and Replace the Controller

The third path keeps your playbooks, roles and inventories and replaces only the controller around them. Our [AWX alternatives page](/resources/infrastructure/awx-alternatives) compares the options in detail, but teams usually pick one of these:

- **An Ansible-focused UI** such as Semaphore UI, closest to AWX in scope.
- **A runbook automation tool** such as Rundeck, built around giving operators self-service jobs.
- **CI/CD pipelines** such as Jenkins or GitLab CI, running `ansible-playbook` as a pipeline step.
- **A general-purpose orchestrator** such as Kestra, which runs Ansible alongside Terraform, scripts and APIs in the same workflows.

Kestra is an open-source orchestration platform where you define workflows as YAML flows, and its [Ansible plugin](/plugins/plugin-ansible) runs your playbooks as steps in those flows, with schedules, event triggers, approvals and a UI on top. Your playbooks, roles and inventories stay unchanged and run with `ansible-core` in containers, and you can keep using your existing execution environment images.

What changes is how you define, schedule, run and govern your automation. The main AWX objects map to Kestra as follows:

| AWX or AAP | Kestra |
| --- | --- |
| Job template | A flow with an AnsibleCLI task that runs your playbook |
| Survey | Flow inputs or a Kestra App for self-service |
| Credential | A secret referenced by the flow |
| Schedule | A Schedule trigger |
| Workflow template | One flow with conditions, branching, retries and a Pause for approvals |
| Execution environment | The task's container image, which can be your existing EE image |

Here's what those mappings look like in a real flow, converted from an AWX job template that patches Linux hosts:

![The linux_patching Kestra flow with each AWX object labelled: the job template becomes the flow, the survey becomes inputs, the project becomes a git.Clone task, the playbook run becomes an AnsibleCLI task, the execution environment becomes containerImage, the credential becomes secret(), the schedule becomes a Schedule trigger, and AI agents connect through an MCP trigger](./01-awx-to-kestra-flow.png)

Our [AWX and AAP migration guide](/resources/migration/awx) covers each mapping in more detail, and the full flow is in our [examples repository](https://github.com/kestra-io/examples/tree/main/infra/awx-aap-migration-guide).

One of the reasons to consider Kestra is how you orchestrate the work that happens before and after your Ansible playbooks run. If you provision infrastructure with Terraform, configure it with Ansible and deploy applications with Helm, you can define that entire process in a single Kestra flow. Each tool runs in its own container with its own dependencies, and all steps share one execution history. You can branch based on the output of any step, retry individual tasks and add approvals where needed.

![Diagram: requests from ITSM forms, Kestra Apps and AI agents go to Kestra, which runs your existing Ansible content plus Terraform, Helm and scripts in the same flow, with one execution history, audit log and set of permissions](./02-with-kestra.png)

Conditions, loops, retries and webhook triggers are available in every edition of Kestra. If you're running a shared automation platform across multiple teams, RBAC, SSO and audit logs are available in Kestra Enterprise.

## What Does Migrating From AWX to Kestra Involve?

AWX and Kestra can run side by side during the migration. You can build Kestra flows that call existing AWX job templates through the controller's API. As you convert each job template, you replace those API calls with direct Ansible execution. This allows your team to start building automation in Kestra while your existing jobs continue to run in AWX.

We recommend approaching the migration in four steps:

1. **List what your controller holds.** Inventory your job templates, workflow templates, surveys, credentials, inventories, schedules and execution environments. If you already manage your controller configuration as code, start with what's in Git. Otherwise, use `awx export` to extract the configuration. Credentials come across as names only, without their secret values, so plan to configure those secrets separately in Kestra.
2. **Convert one job template and prove it works.** Choose a representative job template, convert it into a Kestra flow and validate its behavior against the original AWX job. We've published a [working example on GitHub](https://github.com/kestra-io/examples/tree/main/infra/awx-aap-migration-guide) that converts a job template for patching Linux hosts into a Kestra flow. The example uses the existing AWX execution environment image (`quay.io/ansible/awx-ee:24.6.1`).
3. **Migrate the rest in waves.** Group job templates that follow similar patterns and reuse the flows you've already validated. Move their schedules and update the systems that trigger them as each group is ready. Make sure the same job isn't scheduled to run on both platforms.
4. **Switch off AWX.** Once you've validated the migrated automation, check that no external systems or Kestra flows still call AWX. Retain any execution history you need for audit purposes, then decommission your AWX deployment.

Here's the converted patching job from step 2 running in Kestra, with the same Ansible output your team reads in AWX today.

![Kestra execution logs showing the Patch Linux hosts playbook run, with the PLAY RECAP for linux-prod-01 and linux-prod-02](./03-execution-logs.png)

## Plan Your Move Off AWX

Whichever option you choose, start by listing what your controller actually runs today, since that list drives the effort for all three. If Kestra is on your shortlist, the migration guide shows what your own move would involve, keeping your playbooks and replacing the controller around them.

- **[Read the AWX and AAP migration guide](/resources/migration/awx)** for the full plan, from listing what the controller holds to switching AWX off.
- **[Book a migration call](/demo)** to walk through your environment with our team.
- **[Try Kestra](/get-started)** and run the example flow yourself.
