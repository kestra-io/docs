---
title: "The Full Homelab Tier List: 21 Apps, With Install Links"
metaTitle: "Homelab Tier List: 21 Best Self-Hosted Apps, Ranked"
description: "21 self-hosted homelab apps ranked from S to D, from Proxmox and Docker to Immich: what each one does, why it earned its tier, and where to install it."
date: 2026-12-23T16:00:00
category: Solutions
author:
  name: Diego Arias
  linkedin: https://www.linkedin.com/in/diegoarias-tech/
  image: "darias"
  role: Senior DevOps Engineer
image: ./main.png
---

There are more homelab apps than anyone needs. These are the 21 worth installing, ranked from the essentials to the nice-to-haves, with what each one does, why it earned its tier, and the official page to install it.

<div style="max-width: 760px; margin: 0 auto;">

![The full board, with the 21 apps in their tiers](./board.webp)

</div>

## The tier list

| Tier | App | What it is | Install |
|---|---|---|---|
| **S** | [Proxmox](#proxmox) | Hypervisor | [Official guide](https://pve.proxmox.com/wiki/Installation) |
| **S** | [Docker](#docker) | Runs the apps in containers | [Official guide](https://docs.docker.com/engine/install/) |
| **S** | [TrueNAS](#truenas) | Storage server | [Official guide](https://www.truenas.com/docs/scale/25.10/gettingstarted/install/installingscale/) |
| **A** | [Pi-hole](#pi-hole) | Local names and ad blocking | [Official guide](https://docs.pi-hole.net/main/basic-install/) |
| **A** | [Traefik](#traefik) | Reverse proxy | [Official guide](https://doc.traefik.io/traefik/getting-started/docker/) |
| **A** | [Kubernetes (k3s)](#kubernetes-k3s) | Container orchestrator | [Official guide](https://docs.k3s.io/quick-start) |
| **A** | [Proxmox Backup Server](#proxmox-backup-server) | Virtual machine backups | [Official guide](https://pbs.proxmox.com/docs/installation.html) |
| **A** | [Kestra](#kestra) | Automation of the lab | [Official guide](https://kestra.io/docs/installation) |
| **A** | [Prometheus](#prometheus) | Monitoring and alerts | [Official guide](https://prometheus.io/docs/prometheus/latest/installation/) |
| **A** | [Tailscale](#tailscale) | VPN | [Official guide](https://tailscale.com/docs/how-to/quickstart) |
| **A** | [Authentik](#authentik) | Single sign-on | [Official guide](https://docs.goauthentik.io/install-config/install/docker-compose/) |
| **B** | [Forgejo](#forgejo) | Git hosting and pipelines | [Official guide](https://forgejo.org/docs/latest/admin/installation/) |
| **B** | [Grafana](#grafana) | Graphs | [Official guide](https://grafana.com/docs/grafana/latest/setup-grafana/installation/) |
| **B** | [Argo CD](#argo-cd) | Deploys to Kubernetes from Git | [Official guide](https://argo-cd.readthedocs.io/en/stable/getting_started/) |
| **C** | [Uptime Kuma](#uptime-kuma) | Uptime checks | [Official guide](https://github.com/louislam/uptime-kuma/wiki/%F0%9F%94%A7-How-to-Install) |
| **C** | [Vaultwarden](#vaultwarden) | Password manager | [Official guide](https://github.com/dani-garcia/vaultwarden#usage) |
| **C** | [Loki](#loki) | Logs | [Official guide](https://grafana.com/docs/loki/latest/setup/install/) |
| **D** | [Homepage](#homepage) | Dashboard of links | [Official guide](https://gethomepage.dev/installation/) |
| **D** | [Portainer](#portainer) | Web UI for Docker | [Official guide](https://docs.portainer.io/start/install-ce) |
| **D** | [Home Assistant](#home-assistant) | Smart home | [Official guide](https://www.home-assistant.io/installation/) |
| **D** | [Immich](#immich) | Photos | [Official guide](https://docs.immich.app/install/docker-compose/) |

## S tier: the essentials

### Proxmox

<div style="max-width: 600px; margin: 0 auto;">

![Proxmox running a virtual machine and a container on one server](./proxmox.webp)

</div>

Proxmox is our hypervisor. We install it on a bare metal server, and it runs KVM virtual machines and LXC containers side by side.

**Why S:** Everything else in the homelab runs on top of it. If Proxmox goes down, the whole lab goes down.

**Install:** [Install Proxmox VE](https://pve.proxmox.com/wiki/Installation)

### Docker

<div style="max-width: 600px; margin: 0 auto;">

![A whole stack of apps running as containers on one Docker host](./docker.webp)

</div>

Docker is how we run almost every app in this homelab. With Docker Compose, a whole stack of apps fits in one file, and a single command starts or updates it.

**Why S:** Most of the other apps run on it, and it is easy. For most homelabs, one Docker host is all you need.

**Install:** [Install Docker Engine](https://docs.docker.com/engine/install/)

### TrueNAS

<div style="max-width: 600px; margin: 0 auto;">

![Four disks becoming one storage pool](./truenas.webp)

</div>

TrueNAS is a storage server, a NAS. All our disks become one big and safe drive for the lab's data. It uses ZFS, so if something gets deleted or corrupted, we roll back to a snapshot.

**Why S:** It holds the most valuable thing in the homelab: our data.

**Install:** [Install TrueNAS](https://www.truenas.com/docs/scale/25.10/gettingstarted/install/installingscale/)

## A tier

### Pi-hole

<div style="max-width: 600px; margin: 0 auto;">

![Pi-hole answering with the address of a service from its name](./pi-hole.webp)

</div>

Pi-hole lets us give every service a name on the local network, so we stop typing IP addresses. It also blocks ads for the whole network.

**Why A:** When DNS breaks, every app looks broken, even the healthy ones.

**Install:** [Install Pi-hole](https://docs.pi-hole.net/main/basic-install/)

### Traefik

<div style="max-width: 600px; margin: 0 auto;">

![Requests entering through one door and reaching the right container](./traefik.webp)

</div>

Traefik is a reverse proxy: one front door for all our apps. We type the name of an app, like photos or git, and it sends us to the right container. Give it a domain and it also turns on HTTPS for each app, with free certificates from Let's Encrypt.

**Why A:** Every URL in the lab goes through it.

**Install:** [Install Traefik](https://doc.traefik.io/traefik/getting-started/docker/)

### Kubernetes (k3s)

<div style="max-width: 600px; margin: 0 auto;">

![Containers moving to the other servers when one of them dies](./kubernetes.webp)

</div>

Kubernetes is a container orchestrator. We give it several machines, and if one dies, it moves the containers to the others. In a homelab we can run it with k3s, a lightweight Kubernetes that installs with a single command.

**Why A:** It is great for practicing Kubernetes: move your own apps onto it. To keep things simple in a small homelab, stay on Docker. At company scale, Kubernetes is far better.

**Install:** [Install k3s](https://docs.k3s.io/quick-start)

### Proxmox Backup Server

<div style="max-width: 600px; margin: 0 auto;">

![The nightly backup jobs, then a virtual machine restored from its backup](./proxmox-backup-server.webp)

</div>

Proxmox Backup Server backs up all our virtual machines, so we can restore any of them. In this lab, the backups are stored on TrueNAS.

**Why A:** It is the insurance of the homelab. Most days we never touch it, but the day a virtual machine breaks, it is how we get it back.

**Install:** [Install Proxmox Backup Server](https://pbs.proxmox.com/docs/installation.html)

### Kestra

<div style="max-width: 600px; margin: 0 auto;">

![Kestra running the jobs of the lab across its other tools](./kestra.webp)

</div>

Kestra is an open-source orchestrator, and where I work. It is where we put all the automation of the homelab: [self-hosted workflow orchestration](/resources/infrastructure/self-hosted-workflow-orchestration), with official plugins for tools like [Proxmox](/plugins/plugin-proxmox), [Docker](/plugins/plugin-docker), [Kubernetes](/plugins/plugin-kubernetes) and [Prometheus](/plugins/plugin-prometheus). For example, restarting a service when Uptime Kuma reports it down, or running the backups every night and alerting us if one fails.

**Why A:** Every automated job in the lab lives in one place, with its logs and its history.

**Install:** [Install Kestra](https://kestra.io/docs/installation)

### Prometheus

<div style="max-width: 600px; margin: 0 auto;">

![A disk filling up and the alert raised before it is full](./prometheus.webp)

</div>

Prometheus is a monitoring system. Every few seconds it records numbers like CPU, memory and disk space, and raises an alert when one crosses a threshold.

**Why A:** Uptime Kuma tells us when an app is already down. Prometheus warns us while the disk is still filling up.

**Install:** [Install Prometheus](https://prometheus.io/docs/prometheus/latest/installation/)

### Tailscale

<div style="max-width: 600px; margin: 0 auto;">

![Laptops and phones in four cities reaching the homelab over Tailscale](./tailscale.webp)

</div>

Tailscale is a VPN. Our laptop, phone and servers join one private network, wherever we are.

**Why A:** It is what lets us reach the homelab from anywhere.

**Install:** [Install Tailscale](https://tailscale.com/docs/how-to/quickstart)

### Authentik

<div style="max-width: 600px; margin: 0 auto;">

![One login opening every app of the lab that supports it](./authentik.webp)

</div>

Authentik is an identity provider. Instead of a separate username and password for every app, we log in once, and it signs us into the apps that support it. That is single sign-on.

**Why A:** It is the one place that decides who can sign in to what.

**Install:** [Install Authentik](https://docs.goauthentik.io/install-config/install/docker-compose/)

## B tier

### Forgejo

<div style="max-width: 600px; margin: 0 auto;">

![A pull request whose checks pass, then its merge](./forgejo.webp)

</div>

Forgejo is the equivalent of GitHub or GitLab, hosted in our own lab. We can open pull requests and write pipelines like GitHub Actions, and a Forgejo Runner runs them for us.

**Why B:** Everything we deploy starts from a repo.

**Install:** [Install Forgejo](https://forgejo.org/docs/latest/admin/installation/)

### Grafana

<div style="max-width: 600px; margin: 0 auto;">

![The lab's CPU, memory and disk in a Grafana dashboard](./grafana.webp)

</div>

Grafana turns the metrics from Prometheus into graphs, so we can see how the lab is doing without reading raw numbers.

**Why B:** Without it, Prometheus still raises every alert. We just lose the graphs.

**Install:** [Install Grafana](https://grafana.com/docs/grafana/latest/setup-grafana/installation/)

### Argo CD

<div style="max-width: 600px; margin: 0 auto;">

![A change in the repo reaching the Kubernetes cluster](./argo-cd.webp)

</div>

Argo CD deploys to Kubernetes from Git. With automatic sync turned on, whenever our repo changes, it updates the cluster to match it.

**Why B:** It makes shipping faster, but it is a nice-to-have.

**Install:** [Install Argo CD](https://argo-cd.readthedocs.io/en/stable/getting_started/)

## C tier

### Uptime Kuma

<div style="max-width: 600px; margin: 0 auto;">

![A service going from healthy to down in Uptime Kuma](./uptime-kuma.webp)

</div>

Uptime Kuma checks that every service we add actually responds. When one stops responding, we get an alert.

**Why C:** Without it, our apps still run. We just don't notice when one is down.

**Install:** [Install Uptime Kuma](https://github.com/louislam/uptime-kuma/wiki/%F0%9F%94%A7-How-to-Install)

### Vaultwarden

<div style="max-width: 600px; margin: 0 auto;">

![A saved password filled in on a phone and a laptop](./vaultwarden.webp)

</div>

Vaultwarden is a password manager. One safe place that remembers every password and fills it for us, on the phone and in the browser. It works with the regular Bitwarden apps, and it runs in our homelab.

**Why C:** We depend on it every day, but our services don't.

**Install:** [Install Vaultwarden](https://github.com/dani-garcia/vaultwarden#usage)

### Loki

<div style="max-width: 600px; margin: 0 auto;">

![The lab's logs searched for errors in Grafana](./loki.webp)

</div>

Loki stores the logs from all our containers in one place, and we search them inside Grafana.

**Why C:** We can still check those logs without Loki. It just makes it practical and easy.

**Install:** [Install Loki](https://grafana.com/docs/loki/latest/setup/install/)

## D tier: the nice-to-haves

### Homepage

<div style="max-width: 600px; margin: 0 auto;">

![One page with a link to every app of the lab](./homepage.webp)

</div>

Homepage is a dashboard for the whole lab. One page with a link to every app, so we never have to remember an address. We set it up in a few YAML files.

**Why D:** It is a very nice bookmark page, but it is not critical for the homelab.

**Install:** [Install Homepage](https://gethomepage.dev/installation/)

### Portainer

<div style="max-width: 600px; margin: 0 auto;">

![A container stopped and started with a click](./portainer.webp)

</div>

Portainer is a web UI for Docker. We see every container, its logs and its stacks, and we can start, stop or update them with a click instead of the command line.

**Why D:** If you know the Docker commands, it is not that important. It is a nice-to-have.

**Install:** [Install Portainer](https://docs.portainer.io/start/install-ce)

### Home Assistant

<div style="max-width: 600px; margin: 0 auto;">

![Lights, a plug and a sensor controlled from one phone](./home-assistant.webp)

</div>

Home Assistant is the brain of our smart home. It connects lights, plugs and sensors from different brands in one place.

**Why D:** It is a great project, but it runs our home, not our lab. Nothing else in the lab depends on it.

**Install:** [Install Home Assistant](https://www.home-assistant.io/installation/)

### Immich

<div style="max-width: 600px; margin: 0 auto;">

![Scrolling through a photo library in Immich](./immich.webp)

</div>

Immich is our own Google Photos, hosted locally, with cool features like automatic phone backup and face recognition.

**Why D:** It is a nice-to-have, and nothing in the lab depends on it.

**Install:** [Install Immich](https://docs.immich.app/install/docker-compose/)

There is a full video on this ranking, with the reason for every tier:

<div class="video-container">
    <iframe src="https://www.youtube.com/embed/vwP9b0bZo98" title="The Only Homelab Apps You Actually Need in 2027" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>
