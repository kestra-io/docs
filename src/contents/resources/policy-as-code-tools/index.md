---
title: "Top Policy as Code Tools for Modern Cloud Governance"
description: "Compare the leading policy as code tools for DevSecOps and cloud platforms, from general-purpose engines like OPA to IaC scanners, and how to run them in pipelines."
metaTitle: "Top Policy as Code Tools for Cloud Governance & CI/CD"
metaDescription: "Compare the best policy as code tools for DevSecOps: OPA, Kyverno, Sentinel, Checkov, and Trivy, and how Kestra runs them as gates in delivery pipelines."
tag: "infrastructure"
date: 2026-12-01
slug: "policy-as-code-tools"
faq:
  - question: "What is a policy as code tool?"
    answer: "A policy as code tool evaluates rules stored in version control against infrastructure configurations, API requests, or live resources. Instead of manual security reviews, teams use these tools to automate compliance checks, catch misconfigurations in delivery pipelines, and block non-compliant resources before they are deployed."
  - question: "Can Kestra replace dedicated policy engines like Open Policy Agent?"
    answer: "No. Kestra is not a policy engine. It runs engines such as OPA, Checkov, or Trivy as steps of provisioning and deployment workflows, stops the run when a check fails, and can wait for a human approval before applying changes, with every run logged."
  - question: "What is the difference between static scanning tools and runtime policy engines?"
    answer: "Static scanners like Checkov evaluate configuration files, such as Terraform code or Dockerfiles, before deployment. Runtime policy engines like OPA Gatekeeper or Kyverno run as Kubernetes admission controllers and evaluate each API request as it reaches the cluster, blocking non-compliant resources."
  - question: "How does policy as code protect against autonomous AI coding agents?"
    answer: "AI agents can generate infrastructure code with exposed ports or overly broad permissions. Policy as code puts a deterministic check in the pipeline: agent-generated plans and manifests are evaluated against the same rules as human-written code, and the deployment stops when a rule is violated."
  - question: "What language is most common for policy as code?"
    answer: "Rego, the language of Open Policy Agent, is the most widely used for general-purpose policies across cloud services and Kubernetes. Kyverno uses Kubernetes-style YAML instead, and HashiCorp Sentinel uses its own language inside HashiCorp products."
---

> **TL;DR** — The main policy as code tools are Open Policy Agent for general-purpose rules, Kyverno for Kubernetes admission, HashiCorp Sentinel for HCP Terraform, and Checkov and Trivy for scanning IaC before deployment. Kestra runs these engines as gates inside provisioning and deployment workflows, with approvals and a log of every run.

The faster pipelines and AI coding agents produce infrastructure code, the harder it is to review every change by hand. Manual reviews either slow delivery down or miss the exposed bucket, the missing tag, or the overly broad role.

The leading policy as code tools are Open Policy Agent (OPA), Kyverno, HashiCorp Sentinel, Checkov, and Trivy. They work at different points: before commit, in CI, at Kubernetes admission, or inside a vendor platform. This guide compares them and shows how Kestra runs them as gates in a delivery workflow. For the concept itself, see [what policy as code is](/resources/infrastructure/policy-as-code).

## Why platform teams need policy as code tools

Rules written in a wiki do not stop a misconfiguration from reaching production. Three pressures make automated enforcement necessary:

1. **Drift and compliance:** open security groups, unencrypted volumes, and missing cost tags slip through pull requests. Frameworks such as SOC 2, HIPAA, and DORA expect controls that can be shown to run on every change.
2. **AI-generated infrastructure code:** coding agents write IaC quickly but know nothing about internal security boundaries. A deterministic check in the pipeline applies the same rules to generated and human-written code.
3. **Security out of the delivery loop:** reviews that happen outside the pipeline turn security into a bottleneck. Rules kept as versioned files, as part of an [everything as code](/resources/infrastructure/everything-as-code) approach, run on every commit and deployment.

### Static checks vs runtime enforcement

Policy checks run at two moments. Static checks read files before anything exists: Terraform code, a JSON plan, a Kubernetes manifest in a pull request. They are cheap and give feedback early, but they only see what is in the repository. Runtime enforcement evaluates requests as they reach a live system, such as the Kubernetes API server, so it also catches changes made outside the pipeline, by a `kubectl apply` from a laptop or a controller. Most teams need both: static checks to keep pull requests clean, and an admission barrier for whatever bypasses them.

## How we evaluated these tools

- **Language:** a dedicated language (Rego, Sentinel), Kubernetes YAML, or built-in checks.
- **Where it enforces:** static files, CI, Kubernetes admission, or a vendor run.
- **Maturity:** foundation or vendor backing and community size.
- **License:** open source or commercial.
- **Fit in workflows:** how cleanly it runs as a step with approvals and remediation around it.

## 1. Kestra

Kestra is an open-source, declarative orchestration platform for data, infrastructure, and AI workflows, written in YAML. Kestra is not a policy engine: it runs the engines (OPA, Checkov, Trivy) as steps of provisioning and deployment workflows, with approvals and an audit trail around them.

A typical gate plans the change with Terraform, evaluates the plan with OPA, stops the run on a violation, waits for an approval when a rule raises a warning, and only then applies. Kestra Enterprise adds controls on the orchestrator itself: RBAC, audit logs, and policies that restrict which plugins and images can run in a namespace.

- **Advantages:** one versioned [pipeline as code](/resources/infrastructure/pipeline-as-code) definition covers provisioning, scans, and approvals; the `Pause` task holds high-risk steps until someone approves; every run keeps its logs and outputs.
- **Trade-offs:** policy checks run in containers, which adds startup time compared with an engine embedded in-process. Teams that only need to evaluate JSON inside an application should call OPA directly.

**Best for:** platform teams that want IaC runs, policy gates, approvals, and audit trails in one workflow. See [infrastructure automation with Kestra](/infra-automation).

## 2. Open Policy Agent (OPA)

[Open Policy Agent](https://www.openpolicyagent.org/docs) is an open-source, general-purpose policy engine and a graduated CNCF project. It decouples policy decisions from enforcement: a caller sends a JSON input, OPA evaluates it against Rego rules, and returns a decision such as allow, deny, or a list of violations. The caller enforces it.

- **Advantages:** the same rules apply to Terraform plans, Kubernetes (through OPA Gatekeeper), Envoy, and internal APIs; OPA is a small Go binary that can also compile policies to WebAssembly; `conftest` and the `regal` linter cover testing and style.
- **Trade-offs:** Rego takes time to learn for engineers used to imperative languages, and teams must distribute policy bundles to every agent. OPA's bundle API and a central bundle server, or the built-in decision logs shipped to a collector, are the usual answers once more than a few services query it.

**Best for:** one set of rules across infrastructure code, APIs, and Kubernetes. See [orchestrating OPA](/orchestration/opa) for pipeline patterns.

## 3. Kyverno

[Kyverno](https://kyverno.io/docs/) is a Kubernetes-native policy engine and a CNCF incubating project. Policies are Kubernetes resources written in YAML. As an admission controller, Kyverno can validate, mutate (for example, add default labels), generate (for example, a default NetworkPolicy for each new namespace), and clean up resources.

- **Advantages:** no new language to learn; mutation and generation go beyond blocking; built-in verification of image signatures and attestations with Sigstore; an `Audit` mode reports violations on existing resources before a policy is switched to `Enforce`, which makes rollouts safer.
- **Trade-offs:** admission control is Kubernetes-only. The separate [kyverno-json](https://kyverno.github.io/kyverno-json/) project applies the same policy style to other JSON, such as Terraform plans, but there is no admission hook outside Kubernetes.

**Best for:** Kubernetes-centric teams enforcing pod security and image signatures. See the [Kyverno audit-to-enforce blueprint](/blueprints/kyverno-audit-to-enforce-admission-proof).

## 4. HashiCorp Sentinel

[HashiCorp Sentinel](https://developer.hashicorp.com/sentinel) is a policy framework embedded in HashiCorp's commercial products: HCP Terraform, Terraform Enterprise, Vault, and Nomad. In HCP Terraform, Sentinel runs between `plan` and `apply` and inspects the planned changes.

- **Advantages:** three enforcement levels (advisory, soft-mandatory with administrator override, hard-mandatory); direct access to Terraform run data without extra parsing.
- **Trade-offs:** proprietary and only available inside HashiCorp products; policies do not carry over to Kubernetes admission or other platforms. See [HCP Terraform alternatives](/resources/infrastructure/terraform-cloud-alternative) for other options.

**Best for:** organizations already standardized on HCP Terraform and Vault.

## 5. Checkov

[Checkov](https://github.com/bridgecrewio/checkov) is an open-source static analysis tool for IaC, developed by Bridgecrew (Palo Alto Networks). It scans Terraform, CloudFormation, ARM templates, Kubernetes manifests, and Dockerfiles against built-in checks mapped to benchmarks such as CIS, and runs from the CLI, a pre-commit hook, or CI.

- **Advantages:** useful immediately, with no policies to write; graph-based checks catch risks across connected resources, such as a public security group attached to an unencrypted database; findings point to the exact line. Custom checks can be added in Python or YAML when the built-in ones do not cover an internal rule, and individual checks can be skipped with an inline comment that documents why.
- **Trade-offs:** it only sees files as written; it cannot check live resources or block anything at runtime.

**Best for:** catching misconfigurations in pull requests before anything is provisioned.

## 6. Trivy

[Trivy](https://trivy.dev/) is an open-source scanner from Aqua Security. It covers container vulnerabilities, language dependencies, secrets, licenses, and IaC misconfigurations, with built-in checks and custom Rego rules. It ships as a single binary and can run in Kubernetes through the Trivy Operator.

- **Advantages:** one tool for images and infrastructure code; custom IaC rules in the same Rego as OPA, so a team that already writes OPA policies can reuse them; quick to add to CI, with output formats such as SARIF that code-scanning dashboards can read.
- **Trade-offs:** it reports findings and fails builds, but does not block admission, mutate resources, or manage approvals.

**Best for:** CI pipelines that scan both images and IaC.

## Comparison of policy as code tools

| Tool | Category | License | Scope | Language | Kubernetes admission | Pricing model |
|---|---|---|---|---|---|---|
| **Kestra** | Orchestration (runs the engines) | Apache 2.0 (Core), commercial (Enterprise) | Pipelines, IaC, APIs, Kubernetes | YAML | No, orchestrates gates | Free open source; usage-based Cloud; instance-based Enterprise |
| **OPA** | General-purpose engine | Apache 2.0 | Kubernetes, APIs, Envoy, IaC | Rego | Yes, via Gatekeeper | Free open source |
| **Kyverno** | Kubernetes engine | Apache 2.0 | Kubernetes resources, image signatures | Kubernetes YAML | Yes, native | Free open source |
| **Sentinel** | Embedded framework | Proprietary | HCP Terraform, Vault, Nomad | Sentinel language | No | Part of HashiCorp commercial tiers |
| **Checkov** | Static IaC scanner | Apache 2.0 | Terraform, CloudFormation, Kubernetes, Dockerfiles | Built-in checks, Python or YAML custom | No | Free open source; commercial platform |
| **Trivy** | Security scanner | Apache 2.0 | Images, IaC, secrets, SBOM | Built-in checks, Rego custom | No (operator scans clusters, does not block) | Free open source |

## How to choose the right policy as code tool

The right tool depends on where a rule must be enforced. In every case, Kestra is how the checks run inside the delivery workflow, with approvals and a log of each decision.

- **Data engineering teams:** rules on encryption, data residency, and access settings. Run OPA checks on Terraform plans from the same Kestra flows that provision warehouses and run migrations. See [data orchestration](/data).
- **Infrastructure and platform teams:** layer the tools. Checkov or Trivy in pull requests, Kestra running plan, OPA check, approval, and apply for every environment, and Kyverno or OPA Gatekeeper as the last barrier at Kubernetes admission.
- **Teams adopting AI coding agents:** when an agent opens a change, a Kestra flow evaluates the generated plan with OPA and holds changes to critical resources, such as production firewalls, for a human approval. See [AI automation](/ai-automation).
- **Small teams getting started:** Checkov in pre-commit and CI gives fast feedback with no policies to write; open-source Kestra adds scheduled audit scans and the approval step when deployments grow.

## Orchestrating policy as code gates with Kestra

The flow below plans a Terraform change, evaluates the JSON plan with OPA, and fails the run if a `deny` rule matches. If a `warn` rule matches, it waits up to four hours for an approval; without one, the execution is cancelled and nothing is applied.

```yaml
id: terraform-opa-governance-gate
namespace: company.platform

description: Plan with Terraform, check the plan with OPA, apply only after approval when a rule warns.

tasks:
  - id: terraform_plan
    type: io.kestra.plugin.scripts.shell.Commands
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
    containerImage: hashicorp/terraform:1.9
    inputFiles:
      main.tf: |
        resource "local_file" "environment_config" {
          content  = "environment=production"
          filename = "env_config.txt"
        }
    commands:
      - terraform init -input=false
      - terraform plan -input=false -out=tfplan
      - terraform show -json tfplan > plan.json
    outputFiles:
      - plan.json
      - tfplan

  - id: opa_check
    type: io.kestra.plugin.scripts.shell.Commands
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
    containerImage: openpolicyagent/opa:1.4.2-debug
    inputFiles:
      plan.json: "{{ outputs.terraform_plan.outputFiles['plan.json'] }}"
      policy.rego: |
        package terraform.analysis

        deny contains msg if {
          some rc in input.resource_changes
          "delete" in rc.change.actions
          msg := sprintf("%v would be deleted", [rc.address])
        }

        warn contains msg if {
          some rc in input.resource_changes
          "create" in rc.change.actions
          msg := sprintf("%v will be created", [rc.address])
        }
    commands:
      - |
        if ! opa eval --fail-defined --format pretty -d policy.rego -i plan.json "data.terraform.analysis.deny[x]"; then
          echo "Policy violation: the plan is denied"
          exit 1
        fi
      - echo "::{\"outputs\":{\"warnings\":$(opa eval --format raw -d policy.rego -i plan.json 'count(data.terraform.analysis.warn)')}}::"

  - id: approval_if_warnings
    type: io.kestra.plugin.core.flow.If
    condition: "{{ outputs.opa_check.vars.warnings > 0 }}"
    then:
      - id: approve_apply
        type: io.kestra.plugin.core.flow.Pause
        pauseDuration: PT4H
        behavior: CANCEL

  - id: terraform_apply
    type: io.kestra.plugin.scripts.shell.Commands
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
    containerImage: hashicorp/terraform:1.9
    inputFiles:
      main.tf: |
        resource "local_file" "environment_config" {
          content  = "environment=production"
          filename = "env_config.txt"
        }
      tfplan: "{{ outputs.terraform_plan.outputFiles['tfplan'] }}"
    commands:
      - terraform init -input=false
      - terraform apply -input=false tfplan
```

What the flow shows: the policy lives next to the infrastructure code, a `deny` stops the run before anything changes, a `warn` turns into an approval with a deadline, and each decision stays in the execution logs. For a CI-oriented variant, see the [OPA policy gate blueprint](/blueprints/opa-policy-gate-ci).

## Establishing continuous compliance across your pipelines

Match each tool to its layer: Checkov and Trivy to catch issues during development, Kyverno or OPA Gatekeeper at Kubernetes admission, Sentinel if you run HCP Terraform, and OPA for rules shared across all of them. Kestra runs those checks inside every provisioning workflow, with approvals and an audit trail. Browse more [infrastructure resources](/resources/infrastructure) for related guides.
