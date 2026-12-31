---
title: "Portainer Alternatives Compared: Arcane, Dockhand and Komodo in One Table, With Install Links"
metaTitle: "Portainer Alternatives: Arcane vs Dockhand vs Komodo"
description: "Portainer is no longer open source. Arcane, Dockhand and Komodo in one table: what each Docker manager does best, its license, price and install link."
date: 2026-12-31T16:00:00
category: Solutions
author:
  name: Diego Arias
  linkedin: https://www.linkedin.com/in/diegoarias-tech/
  image: "darias"
  role: Senior DevOps Engineer
image: ./main.png
---

The open source Portainer stops at version 2.45, so sooner or later you need another Docker manager. I tried three of them, Arcane, Dockhand and Komodo, and each one is the best at something different. Here they are in one table, with their official install links, and then what I like and don't like about each one.

<div style="max-width: 760px; margin: 0 auto;">

![Arcane, Dockhand and Komodo, side by side](./which-one.webp)

</div>

## Feature comparison

| | [Arcane](#arcane-centralized-management) | [Dockhand](#dockhand-container-troubleshooting) | [Komodo](#komodo-git-based-deployments) |
|---|---|---|---|
| **Best for** | Centralizing everything | Troubleshooting | Working with Git |
| **Open source** | Yes, [BSD-3-Clause](https://github.com/getarcaneapp/arcane/blob/main/LICENSE) | No, [Business Source License](https://github.com/Finsys/dockhand/blob/main/LICENSE.txt) | Yes, [GPL-3.0](https://github.com/moghtech/komodo/blob/main/LICENSE) |
| **Price** | Free, no paid version | Free at home. A company in production pays [from $499 a year](https://dockhand.pro/) for each machine that runs Dockhand | Free |
| **CPU, memory and disk on the first page** | Yes, for every server at once | CPU and memory. Disk when you make the card bigger | After you click Show Tables, then Show Server Stats |
| **Tells you about updates** | Yes, with the version you have and the new one | Yes | Yes |
| **Permissions for each user** | [Yes, free](https://getarcane.app/docs/access/roles) | [Only in the Enterprise edition](https://dockhand.pro/manual/#enterprise-rbac) | [Yes, free](https://komo.do/docs/configuration/permissioning) |
| **Shell in a container** | Yes, in the container's page | Yes, with its own page in the menu | Yes, in [Terminals](https://komo.do/docs/terminals) |
| **What can live in Git** | [Your apps](https://getarcane.app/docs/docker/git-sync) | [Your apps](https://dockhand.pro/manual/#stacks-git) | Your apps and [Komodo's own setup](https://komo.do/docs/automate/sync-resources) |
| **Database** | Built in | Built in | [Its own MongoDB](https://komo.do/docs/setup/mongo), or a compatible one |
| **Install** | [Official guide](https://getarcane.app/docs/get-started/installation) | [Official guide](https://dockhand.pro/manual/#quick-start) | [Official guide](https://komo.do/docs/setup) |

*Checked in December 2026 with Arcane 3.5.1, Dockhand 1.0.62 and Komodo 2.4.0, running the same apps on the same two servers.*

## Portainer 2.45 support timeline

<div style="max-width: 600px; margin: 0 auto;">

![Portainer's support over time: fixes and security until August 2027, then only security until February 2028](./portainer-support.webp)

</div>

The last open source version of Portainer is 2.45. [Portainer plans](https://docs.portainer.io/start/lifecycle) to fix its bugs until August 2027, and then only its security problems until February 2028. Those dates depend on the first long-term release of Portainer 3, so they can still move.

Portainer 3 can still be free [for three nodes](https://www.portainer.io/take-3), but [it has no Community Edition](https://www.portainer.io/blog/portainer-3-0-is-coming), so it is not open source anymore.

<div style="max-width: 600px; margin: 0 auto;">

![An old version of Dockge: its list goes empty while the nine apps keep running](./dockge-empty-list.webp)

</div>

A manager that gets no more updates is a problem, and Dockge is a good example. When Docker 29 came out, people with an old version of Dockge opened it and [saw an empty list](https://github.com/louislam/dockge/issues/899). Their containers were still running. Dockge was just too old to show them.

The people behind Dockge already had a newer version out, so installing it brought everything back. For the open source Portainer, those new versions are going to stop.

## Arcane: centralized management

<div style="max-width: 760px; margin: 0 auto;">

![Arcane's first page: both servers, and the unhealthy container right under them](./arcane-first-page.webp)

</div>

Arcane is open source, and there is no paid version. What I like the most about it is the first page. You open it, and you see all your servers, with the CPU, memory and disk of each one. Right under that, you see what is broken.

In my case, one app was not working because its file had the wrong port. I changed the port, clicked on Redeploy, and a few seconds later it was working again.

<div style="max-width: 760px; margin: 0 auto;">

![Arcane's Updates page: each container goes from the version it has to the new one](./arcane-updates.webp)

</div>

It also tells you when a container has an update, with the version you have now and the new one. In Portainer, that is [only in the Business Edition](https://docs.portainer.io/user/docker/host/setup).

To add another server, you install a small program on it, called [an agent](https://getarcane.app/docs/remote/agents). It has nothing to do with AI.

**Keep in mind:** a very small team is behind Arcane, and they release new versions very often. I always read the [release notes](https://github.com/getarcaneapp/arcane/releases) before updating it, just in case there are breaking changes.

**Install:** [Install Arcane](https://getarcane.app/docs/get-started/installation)

## Dockhand: container troubleshooting

<div style="max-width: 760px; margin: 0 auto;">

![Dockhand with the live logs of one container, and a shell open in another](./dockhand-shell-logs.webp)

</div>

In a 2026 survey of self-hosters, Dockhand is [the number one choice](https://selfhosted-survey-2026.deployn.de/stories/leavers/) of people who left Portainer: 39 of them named it, 22 named Arcane and 14 named Komodo.

It also has a dashboard with all your servers. I prefer the one from Arcane, because here you don't see too many details at first. You can make a card bigger to see more.

What I really like about Dockhand is the shell. It has its own page in the menu, and from there you can get inside your containers. The others can do that as well, but here it feels like a dedicated feature.

I also like the logs view. You get the raw output, just like the app writes it, and that really helps when you are troubleshooting. And when you update an app, you see each step of the download instead of just a spinner.

<div style="max-width: 760px; margin: 0 auto;">

![Dockhand's roles: everyone is an admin in the free edition, custom roles are in Enterprise](./dockhand-licence.webp)

</div>

**Keep in mind:** Dockhand is not open source. It is free for your homelab, but a company that uses it in production [has to pay for it](https://github.com/Finsys/dockhand/blob/main/LICENSE.txt). And in the free version, [every user is an admin](https://dockhand.pro/manual/#introduction). If you are leaving Portainer because of its license, this may not be the best option for you.

**Install:** [Install Dockhand](https://dockhand.pro/manual/#quick-start)

## Komodo: Git-based deployments

<div style="max-width: 760px; margin: 0 auto;">

![One port changed in Git, and Komodo deploying it to the server](./komodo-git.webp)

</div>

Komodo is for you if you really like working with Git. The idea is to have everything as code: your apps are written in files, and those files live in Git. You change one line, you commit it, and a few seconds later Komodo applies the change to your servers. For that, you set up [a webhook](https://komo.do/docs/automate/webhooks) in your Git provider once.

Arcane and Dockhand can also work with Git, but Komodo goes further, because even [its own setup](https://komo.do/docs/automate/sync-resources) can live there. The Toml button on its dashboard gives you the code of what you set up in the UI. Read it before you commit it, because [it can hold passwords](https://komo.do/docs/automate/sync-resources#secrets-in-sync-files).

<div style="max-width: 760px; margin: 0 auto;">

![Komodo's Stats page: the CPU, memory and disk in use, and the load of both servers over time](./komodo-stats.webp)

</div>

What I like the most about Komodo is the Stats page. For me, it is the best one of the three for monitoring. You have graphs over time with the CPU, memory and disk of each server, so you can see what happened before, not only what is happening now.

**Keep in mind:** the main dashboard looks a little bit empty at first, so click on Show Tables. From the UI, everything takes more steps than in the other two. Komodo is open source too, but it needs [its own database](https://komo.do/docs/setup/mongo), and that is one more thing to take care of.

**Install:** [Install Komodo](https://komo.do/docs/setup)

## Automating backups and CVE scans

<div style="max-width: 760px; margin: 0 auto;">

![Kestra running a backup test every night: dump the databases, back up the VMs, restore them in a sandbox, start the containers, test the services and send the report](./kestra-automation.webp)

</div>

These tools are great to manage your containers, update them and get an overview of your setup. A big part of managing my containers is the automation behind them: scheduled backups of my volumes, and [scheduled CVE scans](/docs/security-automation/trivy-scan-gate) of my images.

I do all that with Kestra, which is also [open source](https://github.com/kestra-io/kestra), and where I work. I like to have [all my automation in one place](/resources/infrastructure/self-hosted-workflow-orchestration), not only the one for my containers, and it has official plugins for tools like [Docker](/plugins/plugin-docker), [Terraform](/plugins/plugin-terraform) and [Proxmox](/plugins/plugin-proxmox). Some of my flows [check for Terraform drift](/blueprints/terraform-drift-detection). Others back up my VMs, and restore those backups into a sandbox environment to test that they work.

**Install:** [Install Kestra](https://kestra.io/docs/installation)

## Choosing a Portainer alternative

If Portainer works for you today, I wouldn't rush. You have until August 2027. When you are ready to switch, the right one depends on how you work:

- **You spend your day looking at logs and fixing what is broken:** go with [Dockhand](https://dockhand.pro/manual/#quick-start).
- **You want to have everything as code in Git:** go with [Komodo](https://komo.do/docs/setup).
- **You liked the free Portainer and want a better version:** go with [Arcane](https://getarcane.app/docs/get-started/installation).

Arcane is not the most popular one, but for me personally, it is the winner.
