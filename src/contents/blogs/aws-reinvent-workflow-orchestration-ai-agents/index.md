---
title: "AWS re:Invent 2026: Why AI Agent Teams Keep Rebuilding the Workflow Engine"
metaTitle: "AWS re:Invent 2026: AI Agents Keep Rebuilding the Workflow Engine"
description: "The best agent sessions at AWS re:Invent 2026 were workflow orchestration sessions. Speakers added triggers, retries, checkpoints, approvals and timers around an LLM, and the same workflow cost 6x more as an agent."
metaDescription: "Kestra's Global Field CTO on AWS re:Invent 2026: the same workflow cost 6x more as an AI agent, and long-running agents need what a workflow engine provides."
date: 2026-12-07T10:00:00
category: Solutions
image: ./main.webp
author:
  name: Kai Waehner
  linkedin: https://www.linkedin.com/in/kaiwaehner/
  image: kwaehner
  role: Global Field CTO
---

I spent the week at AWS re\:Invent 2026 in Las Vegas with more than 60,000 other attendees. This year I skipped most keynotes and sat in about a dozen chalk talks and code talks on workflow orchestration, durable execution and long-running AI agents. In these small formats, architects from AWS, partners and customers write code live, draw their architectures on a whiteboard and answer hard questions from the room.

My main takeaway is simple. **The best agent sessions of the week were workflow orchestration sessions.** The speakers built triggers, retries, checkpoints, approvals and timers around an LLM, one by one, because the agent failed without them. I see this as good news for everybody who works on workflow orchestration. It is also a warning for teams that plan to let an agent run a process whose steps are already known.

## The Same Workflow Cost 6x More as an AI Agent Than in Step Functions or Lambda Durable Functions

In one code talk, the speaker built the same six-step workflow three times: as a fixed graph in AWS Step Functions, as application code with Lambda durable functions, and as an AI agent that decides the order of the steps itself. Then he showed the numbers from his test:

- Step Functions: median run of 32.0 seconds, cost of $15.88
- Lambda durable functions: 33.4 seconds, $14.83
- AI agent: 48.8 seconds, $92.68

**84 percent of the agent's cost was the orchestration itself**, mostly tokens the model spent on deciding what to do next. The work inside the steps was the small part.

The agent's prompt was the most interesting slide for me. It told the model to fetch the run state first, skip completed steps and refuse calls whose inputs do not exist yet. The prompt was a workflow engine written in English, and every run paid for it in tokens.

The speaker, an architect from a European system integrator, drew a clear conclusion: **"Start deterministic, add reasoning only where you need it."** His final architecture ran the flow as a fixed workflow and used the agent only for the steps that need language understanding. I fully agree. If the order of a process is known, it belongs in a workflow, and the agent is one step in it.

## A Long-Running Agent on Amazon Bedrock AgentCore Needs What a Workflow Engine Provides

In a chalk talk on Amazon Bedrock AgentCore, the speakers designed an agent that handles a severe production incident over three days. They added one building block per hour of the incident, and each block existed because something broke without it:

- A throttled model call ended the agent loop, and 40 minutes of work were lost. The fix was retries with backoff and idempotent writes.
- The rollback needed a human, so the speakers added an approval API and a policy check on every tool call.
- A waiting agent would hit the 8-hour session limit. Compute has to stop while waiting and resume later from checkpoints.
- The check on day 2 needed a scheduler for timed wake-ups.
- The root cause analysis on day 3 needed one trace across all resumes.

The session was excellent. It showed more clearly than any other session what an agent needs in production. The speakers' summary is worth remembering: "Durability keeps it alive. Context engineering keeps it correct." I think this split is right. Context engineering belongs inside the agent: which tools to load, what to keep in the context window, what to write into a journal. **Durability is the job of a workflow orchestration engine.**

The final whiteboard of the session showed about ten AWS services plus glue code. Trigger, approval, timer, checkpoint, resume, retry and audit trail were assembled by hand around the agent. The process itself was a known runbook: triage, hypotheses, approval, rollback, verification, root cause. Someone in the audience asked when to use the agent platform and when to use Step Functions or another workflow engine. The answer was "use case dependent". I would have liked a clearer one, because the cost comparison from the other session already provides it.

## Orchestration Means a Different Thing in Every Service

Workflow orchestration is the coordination of a process with many steps: the order, retries after failures, waits, human approvals and a record of what ran. Across the sessions I attended, the word orchestration described five different things:

- graphical state machines across cloud services, usually owned by platform and operations teams (AWS Step Functions)
- durable execution in application code that protects the steps inside one function and is owned by developers (Lambda durable functions)
- scheduling and monitoring of data pipelines for data engineering teams (Amazon MWAA, the managed Apache Airflow)
- a runtime that keeps an AI agent with memory, tools and policies alive for hours or days (Amazon Bedrock AgentCore)
- workflow logic inside stream processing that reacts to patterns across many events (Apache Flink Agents)

Each one solves its own problem well. Durable execution is the concept that work survives a crash and continues at the last saved step. Vendors implement it at different levels: as checkpoint and replay in application code (Lambda durable functions), as a dedicated platform, self-hosted or as a cloud service (Temporal) and as checkpoints inside a stream processor (Apache Flink). Having it as a built-in feature of Lambda is a real step forward for a developer team that runs its application only on AWS.

Orchestration sprawl is what happens where these pieces meet. Every team brings its own tool and its own view of what ran, and the handovers between them are custom code and manual steps. The sprawl exists even inside a single domain. When one speaker asked the room what they run their data pipelines on, hands went up for four different AWS services. The gaps between the tools are then filled by people. A representative of a global consumer goods company said it openly in another session: until now, the company expected the employee to orchestrate all the systems.

## Amazon MWAA Serverless Adds a Declarative YAML Layer on Top of Airflow

A quieter signal came from the data side. For Amazon MWAA Serverless, AWS added a declarative YAML layer for workflow definitions. Underneath it is still standard Apache Airflow with DAGs, operators and Python. AWS separates the description of the workflow from the code that does the work. Declarative definitions are easier to review, version and approve. They are also a safer target when an AI assistant generates the workflow.

## When a Separate Workflow Orchestration Platform Like Kestra Makes Sense

A dedicated workflow orchestration platform sits one level above the building blocks from these sessions. This section describes where Kestra, an open source platform under Apache 2.0, fits and where it does not.

Many teams start with Kestra in a single domain. They replace a scheduler such as Control-M, they move infrastructure workflows off VMware vRA, or they bring a set of cron jobs under control, and that alone solves their problem. Others want [unified orchestration](/resources/whitepapers/unified-orchestration): one control plane across data, infrastructure, applications and business processes. [AI agents are governed across all four](/blogs/unified-orchestration-governed-agents) as steps in a flow. Both approaches are valid.

Take the three-day incident agent from the AgentCore session above. In Kestra it would be one declarative flow: an alert trigger, AI agent tasks for triage and for each hypothesis, a pause for the human approval, a timed wait for the check on day 2 and a final task for the root cause. Kestra stores the state of every task run, retries failed tasks, pauses and resumes executions and can replay an execution from any task after a fix. This is durable execution at the level of the workflow. A newer feature adds checkpoints inside a script task, so that a long-running script continues where it stopped after a failure (in beta at the time of writing). The context engineering inside each agent step stays the team's job. No workflow orchestration platform solves that part.

There are cases where the built-in AWS services are enough and I would not add a workflow orchestration platform on top:

- The application logic of a single developer team that runs only on AWS. Lambda durable functions or Step Functions are good enough.
- Decisions within milliseconds on data streams. Apache Kafka with a stream processor such as Apache Flink is the right tool for that. Workflow orchestration starts after the decision, often triggered by a Kafka event, and runs the process that takes minutes, hours or days.

AWS solves orchestration inside each service and inside its own cloud. Processes that also touch a data center, SaaS applications and people are left to the customer. Amazon Ergo, the open-weight model AWS announced at re\:Invent 2026, makes agent steps in a private data center easier. The question of who coordinates the process arrives there as well.

## Questions to Ask About Your Own Workflow Orchestration After re\:Invent

These three questions helped me sort what I saw:

1. Who owns a process that crosses several systems, teams and environments?
2. For which processes is the order of steps known, so that an agent only needs to do single steps?
3. Where can one person see what ran, what failed and who approved it?

If the answer to all three is a list of tools, the sprawl is already there. Agents will add to it until somebody owns the process end to end. Workflow orchestration is the layer where this ownership belongs, whether a team starts in a single domain or across all of them.
