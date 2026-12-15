---
title: "Context Engineering Six Months Later: What Changed in the Kestra Plugins Squad"
description: "Six months after introducing Context Engineering to the Plugins & Ecosystem Squad, we measured what changed: a hub that grew from 13 to 49 files, confidence scores on every code review and QA run, 22 of 147 QA'd PRs flagged after merge, and what comes next with the AI Dark Factory."
date: 2026-12-17T09:00:00
category: Engineering
author:
  name: François Delbrayelle
  linkedin: https://www.linkedin.com/in/fdelbrayelle/
  twitter: "@fdelbrayelle"
  image: fdelbrayelle
  role: Lead Software Engineer
image: ./main.png
---

In June we published [Context Engineering in Practice](../context-engineering-plugins-squad/index.md): how the Plugins & Ecosystem Squad turned the plugin software development lifecycle (SDLC) into skills, agents and human approval gates. The claim was a medium task in about 30 minutes instead of 4 hours, with a quality floor that rises instead of falling.

Six months later we can check that claim against the repositories. This post covers what changed in our internal `kestra-plugins` hub, the confidence scores we added to code review and QA, how many merged PRs still had defects, and what is next. The numbers come from crawling GitHub, and we kept the ones that are not flattering.

## What Changed in the Hub

The hub is the private `engineering-ai-hub` repository. It holds the skills, agents, hooks and guidelines the squad uses on about 200 plugin repositories. Between the June post and mid-December:

| | June 25 | December 15 |
|--|---------|-------------|
| Files in the plugin workflow | 13 | 49 |
| Size of those files | ~170 KB | ~436 KB |
| Plugin guidelines | ~26 KB | ~62 KB |
| Skills | Issue, plan, implement, QA, weekly recap, 3 fleet helpers | `managing-issues`, `planning`, `implementing`, `implementing-multiple`, `doing-qa`, `addressing-feedback`, `reviewing-external-prs`, `auditing-security`, `fixing-security-issues`, `sending-weekly-recap` |
| Agents | `developer`, `code-reviewer` | `developer`, `code-reviewer`, `security-engineer` |
| Hooks | none for plugins | `block-main-push` |

Since June 25, 73 commits touched the `kestra-plugins` plugin, from four contributors, and 116 pull requests were merged across the whole hub. The hub also became a real [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces) with separate plugins for docs, engineering, platform and plugins, instead of a build step that generated two formats.

The growth follows what broke or what we had not yet covered. Four themes explain most of it.

### 1. Skills that work on the whole fleet, not only on one issue

The June workflow started at a GitHub issue. The squad also spends a lot of time on work that has no single issue:

- Security: a `security-engineer` agent and the `fixing-security-issues` skill handle `security-controller-tower` issues and Dependabot alerts. They reuse an existing Dependabot PR when one covers the alert, verify fix PRs with Trivy before moving the issue to **In review**, release a patch, and only then move the issue to **Done**. `auditing-security` scans the fleet.
- External contributions: `reviewing-external-prs` reviews community PRs, reuses the reviews and QA of org members, and closes PRs whose linked issue is still in **Inbox**.
- Review feedback: `addressing-feedback` fetches every review thread on a PR, fixes what it can and resolves only the conversations it actually addressed.
- Reporting: the weekly recap now also lists new plugins found from new repositories and merged feature PRs.

### 2. QA that covers more than one Kestra version

In June, QA ran on one Enterprise Edition instance. Now `doing-qa`:

- tests every released Kestra line from the plugin baseline, one instance at a time, so a plugin that works on 2.0 but hangs on 1.3 is caught
- reproduces bugs and Pylon tickets with `plugin-devtools` before any fix is written
- runs a repository's own `qa/` scenarios, sweeps leftover cloud resources and reports billing when a plugin ships a billing script
- tests `-lib` repositories through the OSS and EE plugins that depend on them
- sets the issue's **QA Status** to **Done** only when the issue is fully covered and every scenario passes on every version

### 3. Guardrails that run as code, not as prose

Long prompts make weak guardrails, so we moved the important rules into code:

- A `PreToolUse` hook blocks any agent `git push` to `main` or `master`.
- Layered defenses against prompt injection treat issue and PR text as untrusted content. They apply before any skill reads it.
- Code review is blocked on a PR with no linked issue, because without the contract the review has nothing to check.
- A review report that does not match the required format is rejected by a `jq` self-check before it is posted.

### 4. Deleting instructions

The hub grew, but individual skills stopped growing. In December we read Lance Martin's [unhobbling article](https://claude.dev/blog/unhobbling-agent-harnesses/) and applied it to our own prompts. We replaced `ALWAYS delegate` mandates with when-to-use guidance, moved detail from `SKILL.md` into `references/` files that are read on demand, and removed unused skills. A rule stays only if we can say when it applies and why. The models got better in six months, and some of our June scaffolding fixed problems they no longer had.

## The Confidence We Gained

In June, "the agent approved it" was the whole signal. Since October 22 every report also carries a number.

- Code review reports a **Confidence** score from 0 to 100%, computed over the four tracks (business requirements, guidelines, security, performance). Findings subtract points by severity.
- QA reports a **Confidence** score computed from scenario results: PASS counts 1, WARNING 0.5, FAIL and KO 0. It subtracts 10 points when no non-regression flow ran and caps at 49% when a scenario for the new behavior fails. The arithmetic is printed under the score so a human can check it.

Both are computed from results, never self-reported by the model, because a model asked "how confident are you?" tends to answer with a flattering number.

We read every score posted on the squad's merged PRs since the feature shipped:

| | First report on a PR | Last report on a PR |
|--|----------------------|---------------------|
| **Code review** (186 PRs) | mean 69%, median 75% | mean 82%, median 90% |
| Share at 90% or more | 28% | 51% |
| **QA** (166 PRs) | mean 86%, median 100% | mean 94%, median 100% |
| Share at 90% or more | 70% | 83% |

The first code review is the useful column. On the first pass, the median PR scores 75%. By the time a human sees it, the median is 90%. The review loop is doing what it was built for: the reviewer finds the gap, the developer agent closes it, and the human receives the corrected version. The same loop is why QA's first run already scores a median of 100%: by then the code has been through review.

## What Reaches Users: the Defect Count

A score is a prediction, so we also looked at what happened after the merge.

We crawled the squad's own PRs, the ones written by [@jymaire](https://github.com/jymaire), [@Malaydewangan09](https://github.com/Malaydewangan09) and me, merged in the `plugin-*`, `storage-*` and `secret-*` repositories between June 25 and December 15. For each PR that closes a linked issue, we read the history of the issue's **QA Status** field and the comments of our QA engineers (Pradumna and Ziggy).

We counted a merged PR as **defective** when either of these happened:

1. QA moved the linked issue to "Waiting for clarification".
2. A QA engineer commented that the change does not work, or that a task or trigger was broken.

| | PRs |
|--|-----|
| Merged by the three squad members | 2,223 |
| Closed a linked issue | 471 |
| Marked **No QA needed** | 61 |
| Went through QA | 147 |
| **Defective** (either rule) | **22** |

That gives:

- 15% of QA'd PRs (22 of 147), so 85% passed QA without a clarification request or a reported failure
- 4.7% of PRs that closed an issue (22 of 471)
- 1% of all merged PRs (22 of 2,223), the rest being mostly CI, dependency and maintenance changes

Rule 1 caught 13 PRs. Rule 2 caught 14. Five PRs hit both.

Caveats on these numbers:

- We have no pre-agent baseline. The `QA Status` field and the discipline of using it are recent, so we cannot say how many defects the old process let through. This is a measurement of today, not a comparison.
- Most defects are partial failures on new plugins. A typical entry reads "16 of 17 tasks work, one is broken". QA ran against real or mocked services, and found what a unit test could not. That is the job. It is still a defect in a merged PR, so we count it.
- The sample thins out. September holds 11 of the 22 defects, with 71 QA'd PRs that month, largely a batch of new plugins. October to December have 14 QA'd PRs in total, so a monthly rate there means little.

Roughly one QA'd PR in seven needs a follow-up, usually for one task out of many, and QA found it before a user did. We want that number lower, and now we can watch it move.

## What Is Coming

Everything above is L4a: agents execute, humans approve at every gate. The June post ended with L4b and L5a. Both are now open pull requests in the hub.

### L4b: an autonomous path with two judges

[PR #89](https://github.com/kestra-io/engineering-ai-hub/pull/89) adds an autonomous path for issues labeled `kind/agent`. The label, applied last by a `kestra-io` org member, replaces the `/plan-approved` comment. Two LLM judges replace the two human approvals: one scores the plan against written plan guidelines, one scores the finished PR and submits a GitHub approval as a bot account. On any failed or unknown criterion, the judge escalates to a human.

Merge and release stay human. The June post said the release gate would be the last to go, and we kept that order.

### L5a: telemetry and a self-optimizing loop

[PR #90](https://github.com/kestra-io/engineering-ai-hub/pull/90) adds one structured record per run: path taken, review and QA cycle counts, blocker categories, judge verdicts. It contains no free text, so issue content and secrets cannot reach the shared branch. A `self-optimizing` skill reads those records, finds patterns that repeat, and opens a PR with minimal edits to the skill most likely responsible. It never edits the judges or the guardrails.

The telemetry is also the evidence to decide which gates to widen. The rule from the epic: instrument a gate before removing it.

### The Plugins AI Dark Factory

The epic [#186](https://github.com/kestra-io/engineering-ai-hub/issues/186) runs the `kestra-plugins` workflow unattended from a Kestra flow, in a sandbox, using the `ClaudeCodeCLI` task of `plugin-anthropic`. We use our own product to run our own factory. The plan is phased:

| Phase | What | Human gate that stays |
|-------|------|----------------------|
| 0 | Run `reviewing-external-prs` as a flow, review only | The user decides on each PR |
| 1 | Red-team canary in a sandbox repository, plus judge evaluations | A human reads the result |
| 2 | Dependency bumps and CVE fixes, one repository | Human merge |
| 3 | Small `kind/agent` issues, up to 3 repositories | Human merge |
| 4 | After about 2 weeks, review escalation rate, cost per PR, revert rate and judge agreement | The squad decides what to widen |

A judge is one layer, not the safety boundary. The checks that matter run in code before and after the model: a risk policy script, a scan for hidden content in issue text, a snapshot of the issue at claim time, a post-run check that rejects a PR touching build files or `.github/`, a network allowlist, a kill switch, and a red-team canary that must pass before the first real PR.

For cost, the plan is 8 to 15 issues per night, at a measured median of about 3 USD per issue on Sonnet 5.5, under per-run and daily budget caps.

None of this runs yet. These are open issues and PRs.

## What We Learned

- First-pass confidence and post-merge defects told us more than counts of skills or runs.
- A formula the reader can recompute is easier to trust than a declared score.
- The hub stayed usable because guardrails moved into hooks and scripts, and we cut prose that only asked the model to be careful.
- Part of this period was deleting instructions the models no longer needed.

If you copy one thing, add a field that says "this needed a human to fix it" and read it every month.
