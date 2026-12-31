---
title: Quadis Puts the Whole Company's Processes Under One Orchestrator, With Kestra Apps for Staff Outside IT
rank: 3
description: Quadis, Spain's largest car retailer, moved the company's orchestration onto Kestra. Flows start when files arrive, and staff outside IT run them from a link.
metaTitle: "Quadis & Kestra: One Orchestrator for the Company, Open to Staff Outside IT"
metaDescription: Quadis, Spain's largest car retailer, moved the company's orchestration onto Kestra. Flows start when files arrive, and staff outside IT run them from a link.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.svg
logoDark: ./logo-dark.svg
logoIcon: ./icon.svg
tasks: 
  - io.kestra.plugin.fs.smb.Trigger
  - io.kestra.plugin.aws.s3.Upload
  - io.kestra.plugin.jdbc.sqlserver.Query
  - io.kestra.plugin.git.SyncNamespaceFiles
  - io.kestra.plugin.scripts.python.Commands
kpi1: |
  750 flows
  in production, across 88 namespaces
  one orchestrator for the whole company
kpi2: |
  Apps for staff outside IT
  a flow behind a link
  upload a file or download a report
kpi3: |
  Files start the flows
  from shares, SharePoint and FTP
  no fixed schedule to wait for
quote: The platform is fluid on the web, and it's easy for non-technical people to understand.
quotePerson: Rubén Bonil Martínez
quotePersonTitle: ""
industry: Automotive
headquarter: Madrid, Spain
region: Europe
companySize: "501–5,000"
solution: One orchestrator for the whole company, with flows started by arriving files and by staff outside IT through Kestra Apps
tagline: Spain's largest car retailer
companyName: Quadis
useCase: Company-wide orchestration, file-driven ingestion and self-service Apps for staff outside IT
useCaseShort: Business Automation
cta: "What would your colleagues outside IT run themselves if a flow was a link?"
intro: Quadis is Spain's largest car retailer. Its data team moved the company's orchestration onto Kestra, where flows start when files arrive and staff outside IT run them from a link.
deployment: Self-hosted · Kestra Enterprise
---

## Spain's largest car retailer, on an in-house scheduler

Quadis is the largest car retailer in Spain, with dealerships and official workshops for more than 30 brands. It ranks among the top 50 European dealership groups in the International Car Distribution Programme.

Its processes ran on an in-house tool combined with [Pentaho](/resources/data/pentaho-alternatives). The stack had no infrastructure monitoring, its graphical interface made pipelines hard to test and debug, and it gave no lineage across teams. When it went down, departments from sales to customer service felt it.

## Everything as code, and still usable from the interface

Quadis chose Kestra to apply software practices to its orchestration: flows and scripts versioned in Git, and business logic kept apart from orchestration. The interface stayed, so people who don't write code can still follow and run a flow.

Among the first workflows were a daily finance report built from ERP transactions and a customer notification sent when a parts order ships.

## One orchestrator for the company

Quadis runs Kestra Enterprise, self-hosted on AWS, in three environments: development, QA and production.

![How Quadis uses Kestra: files arriving on shares, SharePoint and FTP, and staff outside IT using Kestra Apps, start flows on self-hosted Kestra Enterprise across development, QA and production](./architecture.webp)

**Flows start when a file arrives.** Triggers watch file shares, SharePoint and OneDrive, FTP and SFTP. A flow picks up the file, loads it to S3 or a database, then moves or deletes the original. Queries run against SQL Server, MySQL, PostgreSQL and Oracle.

**Apps for staff outside IT.** The data team publishes [Kestra Apps](/docs/enterprise/scalability/apps) for colleagues with no IT background. They receive a link, upload or download a file, or download the result of a database query as an Excel file.

**Deployed from Git.** Flows and their scripts are synced from Git.

## From five developers to the whole company

- **The company's orchestration runs on Kestra**, in one place.
- **750 flows run in production**, across 88 namespaces.
- **About 95,000 executions ran in production** over the last 30 days.
- **More than 160 people have an account**, up from the five developers who started.
- **Staff outside IT run flows themselves**, from a link.

Quadis plans to move to Kestra 2 next and is exploring its first AI use cases.

## Kestra in the Quadis stack

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">AWS</span>
<span class="stack-pill">Amazon S3</span>
<span class="stack-pill">SQL Server</span>
<span class="stack-pill">Oracle</span>
<span class="stack-pill">SharePoint</span>
<span class="stack-pill">SFTP</span>
<span class="stack-pill">Git</span>
</div>
