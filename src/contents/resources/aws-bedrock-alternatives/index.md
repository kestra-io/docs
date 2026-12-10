---
title: "AWS Bedrock Alternatives: Where to Run Your Models Instead"
description: "Ten AWS Bedrock alternatives, what each one changes compared with Bedrock, and how to test providers on your own prompts before you switch."
metaTitle: "AWS Bedrock Alternatives: 10 Options Compared"
metaDescription: "Compare 10 AWS Bedrock alternatives, from Vertex AI and Microsoft Foundry to OpenRouter and self-hosted vLLM, and what moving off Bedrock really changes."
tag: "ai"
date: 2026-12-10
slug: "aws-bedrock-alternatives"
faq:
  - question: "What is the equivalent of AWS Bedrock?"
    answer: "On Google Cloud, it is Gemini Enterprise Agent Platform (formerly Vertex AI). On Azure, it is Microsoft Foundry. Outside the cloud providers, OpenRouter (hosted) and LiteLLM (self-hosted) put one API in front of many model vendors."
  - question: "What is the Google equivalent of AWS Bedrock?"
    answer: "Gemini Enterprise Agent Platform, the new name of Vertex AI. Its Model Garden is the counterpart of the Bedrock model catalogue."
  - question: "Is AWS Bedrock like Azure Foundry?"
    answer: "Yes, they fill the same role on their respective clouds. The practical difference is the catalogue: Microsoft Foundry is where OpenAI models run on Azure, while Bedrock carries Amazon's own models alongside those of other vendors."
  - question: "Is there a free version of AWS Bedrock?"
    answer: "No. Amazon Bedrock has no permanent free tier. New AWS customers receive AWS Free Tier credits, and Bedrock usage, such as trying a model in the Bedrock playground, is deducted from those credits."
  - question: "Which models does AWS Bedrock support?"
    answer: "Bedrock offers models from Anthropic, Amazon, Meta, Mistral AI, OpenAI's open-weight gpt-oss family and other providers, and Custom Model Import lets you add your own fine-tuned open-weight models. Availability differs by AWS Region, so check each model in the Region you plan to use."
---

Amazon Bedrock gives AWS teams one managed API to models from Anthropic, Amazon, Meta, Mistral AI and other vendors, with AWS identity, networking and billing.

The main AWS Bedrock alternatives are Gemini Enterprise Agent Platform (formerly Vertex AI) and Microsoft Foundry on the other clouds, IBM watsonx.ai, Databricks and Snowflake for models next to your data, the model vendors' own APIs, routers such as OpenRouter and LiteLLM, open-weight inference APIs such as Together AI and Fireworks AI, and self-hosted serving with Hugging Face Inference Endpoints or vLLM. This guide covers what each one changes compared with Bedrock and how to test candidates on your own prompts before you switch.

## Why teams look beyond Bedrock

Most moves start from the rest of the stack rather than from Bedrock itself: another cloud, data that has to stay in-house, steady volume on open-weight models, or calls already split across several model providers.

One reason is specific to Bedrock: model availability differs by AWS Region. [Cross-Region inference profiles](https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html) route requests to other Regions in the same geography (US, EU, APAC) or globally, and that routing has to fit your data rules.

Bedrock has also closed two gaps. It serves [OpenAI-compatible Chat Completions and Responses APIs](https://docs.aws.amazon.com/bedrock/latest/userguide/endpoints.html), and it accepts your own fine-tuned open-weight models through [Custom Model Import](https://docs.aws.amazon.com/bedrock/latest/userguide/model-customization-import-model.html), available in four Regions and without batch inference.

## The 10 AWS Bedrock alternatives

### 1. Gemini Enterprise Agent Platform (formerly Vertex AI)

Google [renamed Vertex AI to Gemini Enterprise Agent Platform](https://cloud.google.com/blog/products/ai-machine-learning/introducing-gemini-enterprise-agent-platform). It is the closest equivalent to Bedrock on Google Cloud. Model Garden kept its name and lists more than 200 models: Gemini, open Gemma models, and partner models from Anthropic, OpenAI, Meta, Mistral AI, xAI and AI21. The SDKs still use the Vertex AI name.

Limit: the OpenAI-compatible Chat Completions API covers Gemini and some self-deployed models, not every partner model, so code written against Bedrock's OpenAI-compatible endpoint may need more than a new base URL.

To call these models from a workflow, see the [Vertex AI integration](/orchestration/vertex-ai).

### 2. Microsoft Foundry

Azure AI Foundry is now [Microsoft Foundry](https://learn.microsoft.com/en-us/azure/foundry/what-is-foundry). It is where Azure OpenAI models run, and it offers Anthropic's Claude in two forms: hosted on Azure, or hosted on Anthropic's infrastructure.

Limit: where your data is processed depends on the hosting option of each model, so check it per model rather than per platform.

### 3. IBM watsonx.ai

watsonx.ai offers IBM's Granite models alongside third-party models from Meta, Mistral AI, OpenAI, NVIDIA, DeepSeek and others. It runs as a service on IBM Cloud, or as self-managed software through IBM Software Hub on Red Hat OpenShift, where you can also deploy your own foundation models.

Limit: the native API is IBM's own, so client code written for Bedrock or for an OpenAI-compatible endpoint has to be rewritten or routed through a gateway.

### 4. Databricks Model Serving and Snowflake Cortex AI

Both put models next to the data you already govern. Databricks Foundation Model APIs serve Claude, GPT, Gemini and Llama models through an OpenAI-compatible API, and some of those models are served by Amazon Bedrock or Google behind the scenes. Snowflake Cortex AI Functions let you call models from SQL with `AI_COMPLETE`, with the models deployed within the Snowflake service perimeter.

Limit: the models are tied to the platform's compute and governance, which suits analytics workloads more than an application backend.

### 5. The model vendors' own APIs

If one model is the reason for using Bedrock, the shortest move is often the same model on another endpoint. Claude, for example, is offered through Anthropic's Claude API, Amazon Bedrock, Claude Platform on AWS, Claude Models on Google Cloud and Microsoft Foundry, so your prompts carry over.

Limit: each vendor is a separate contract, API key and data agreement, and you lose consolidated AWS billing and IAM.

### 6. OpenRouter

OpenRouter puts hundreds of models behind a single endpoint that works with the OpenAI SDK. It picks a provider for each model and falls back to another one when a provider fails. You can steer that routing, or turn fallbacks off, per request.

Limit: it adds a third company to the data path, on top of the model provider, so review the data policy of each provider you allow.

### 7. LiteLLM

LiteLLM is a self-hosted gateway that exposes one OpenAI-compatible endpoint for more than 100 providers, Bedrock, Google and Azure included. It handles retries, fallbacks, budgets and rate limits per virtual key, and tracks spend by key, team and user. The code is MIT-licensed, except an enterprise directory under a commercial license that holds features such as SSO and audit logs.

Limit: you deploy, scale and secure the gateway. For routing, caching and access control patterns, see [AI gateways](/resources/ai/ai-gateway).

### 8. Together AI and Fireworks AI

Both host open-weight models behind APIs compatible with the OpenAI SDK, and both offer fine-tuning through their own APIs. GroqCloud belongs to the same category.

Limit: the catalogue is open-weight models, so a workload that depends on Claude or Gemini needs a second provider.

### 9. Hugging Face Inference Endpoints

Inference Endpoints deploy a model on dedicated, managed instances on AWS, Azure or Google Cloud, in the region you choose. The serving engine can be vLLM, TGI, SGLang or llama.cpp.

Limit: you pay for the instances while they run, not per token.

### 10. vLLM on your own GPUs

vLLM is an Apache-2.0 inference engine with an [OpenAI-compatible server](https://docs.vllm.ai/en/latest/serving/online_serving/openai_compatible_server/) that covers Chat Completions, Responses and Embeddings. Ollama fills the same role on a laptop or a single server.

Limit: GPU capacity and model upgrades are yours to manage.

## AWS Bedrock alternatives compared

| Option | Type | Where models run | API you code against |
|---|---|---|---|
| Gemini Enterprise Agent Platform | Managed cloud | Google Cloud | Google Gen AI SDK, OpenAI-compatible for Gemini |
| Microsoft Foundry | Managed cloud | Azure, or Anthropic for some Claude options | OpenAI API for OpenAI models, Messages API for Claude |
| IBM watsonx.ai | Managed cloud or software | IBM Cloud, or your OpenShift cluster | IBM API |
| Databricks / Snowflake | Data platform | Inside the platform | OpenAI-compatible (Databricks), SQL and REST (Snowflake) |
| Vendor APIs | Direct API | The vendor's infrastructure | Each vendor's SDK |
| OpenRouter | Hosted router | The routed provider | OpenAI-compatible |
| LiteLLM | Self-hosted gateway | Whatever backends you configure | OpenAI-compatible |
| Together AI / Fireworks AI | Open-weight inference API | The provider's cloud | OpenAI-compatible |
| Hugging Face Inference Endpoints | Dedicated managed inference | AWS, Azure or Google Cloud, your region | Depends on the serving engine |
| vLLM | Self-hosted engine | Your GPUs | OpenAI-compatible |

## What switching away from Bedrock changes

| Area | What changes | What can stay on AWS |
|---|---|---|
| API calls | Converse or InvokeModel calls, tool-calling and structured-output formats | Code already on Bedrock's OpenAI-compatible endpoint, if the target is OpenAI-compatible too |
| Identity | IAM roles become API keys or the target cloud's identity | IAM for everything else |
| Embeddings | A new embedding model means re-embedding the corpus and rebuilding the index | Source documents in S3 |
| Bedrock features | Knowledge Bases and model-call guardrails need a replacement | Bedrock Guardrails through the `ApplyGuardrail` API, which checks text without calling a Bedrock model, and agents on AgentCore, which works with any framework and model |

Agents are a separate decision from where the models run: see [AI agent orchestration frameworks](/resources/ai/ai-agent-orchestration-frameworks).

## Compare providers on your own prompts before you switch

A typical Bedrock workload in a pipeline is structured extraction: the text of an invoice or a contract goes in, JSON fields come out. Before switching, you want metrics on that workload. The flow below sends the same extraction prompt to Claude on Bedrock, Gemini on Google Cloud and an open model through OpenRouter in parallel, then logs which model answered, how long it took, how many tokens it used and what it returned. A failing provider doesn't stop the comparison, and the document text can come from an OCR step earlier in the flow.

```yaml
id: llm_provider_bakeoff
namespace: company.ai

inputs:
  - id: document_text
    type: STRING
    description: Text of the document, for example the output of an OCR step.
    defaults: "INVOICE INV-20931. Supplier: Acme Supplies Ltd. Issue date: 2026-11-14. Due date: 2026-12-14. Total due: 4,280.00 EUR."

variables:
  instructions: >-
    Extract invoice_number, supplier, due_date (YYYY-MM-DD), total and currency
    from the document. Answer with a JSON object only, null for a missing field.

tasks:
  - id: candidates
    type: io.kestra.plugin.core.flow.Parallel
    tasks:
      # Replace each modelName with a model your accounts can call.
      # The Bedrock provider uses the worker's default AWS Region, so a us. profile needs a US Region.
      - id: bedrock
        type: io.kestra.plugin.ai.completion.ChatCompletion
        allowFailure: true
        provider:
          type: io.kestra.plugin.ai.provider.AmazonBedrock
          accessKeyId: "{{ secret('AWS_ACCESS_KEY_ID') }}"
          secretAccessKey: "{{ secret('AWS_SECRET_ACCESS_KEY') }}"
          modelName: us.anthropic.claude-sonnet-5-5
        messages:
          - type: SYSTEM
            content: "{{ vars.instructions }}"
          - type: USER
            content: "{{ inputs.document_text }}"

      - id: google
        type: io.kestra.plugin.ai.completion.ChatCompletion
        allowFailure: true
        provider:
          type: io.kestra.plugin.ai.provider.GoogleVertexAI
          projectId: "{{ secret('GCP_PROJECT_ID') }}"
          serviceAccount: "{{ secret('GCP_SERVICE_ACCOUNT_JSON') }}"
          location: us-central1
          modelName: gemini-3.8-flash
        messages:
          - type: SYSTEM
            content: "{{ vars.instructions }}"
          - type: USER
            content: "{{ inputs.document_text }}"

      - id: openrouter
        type: io.kestra.plugin.ai.completion.ChatCompletion
        allowFailure: true
        provider:
          type: io.kestra.plugin.ai.provider.OpenRouter
          apiKey: "{{ secret('OPENROUTER_API_KEY') }}"
          modelName: meta-llama/llama-3.3-70b-instruct
        messages:
          - type: SYSTEM
            content: "{{ vars.instructions }}"
          - type: USER
            content: "{{ inputs.document_text }}"

  - id: compare
    type: io.kestra.plugin.core.log.Log
    message: |
      {% for c in ['bedrock', 'google', 'openrouter'] %}
      {{ c }} | {{ outputs[c].modelName ?? 'failed' }} | {{ outputs[c].requestDuration ?? '-' }} ms | {{ outputs[c].tokenUsage.totalTokenCount ?? '-' }} tokens
      {{ outputs[c].textOutput ?? '' }}
      {% endfor %}
```

The three tasks differ only in their `provider` block, so adding a fourth candidate is a copy of one task with another provider. Run it on a sample of real documents, compare each JSON field with the expected value, and use the methods in [LLM evaluation](/resources/ai/llm-evaluation) for anything harder to score. The [Ollama model bake-off blueprint](/blueprints/ai-ollama-model-bakeoff) does the same for local models.

The cutover can also be gradual. Kestra's `Fallback` provider tries a list of providers in order, so Bedrock can stay first while the new provider answers when Bedrock fails, or the other way round:

```yaml
id: llm_provider_fallback
namespace: company.ai

inputs:
  - id: document_text
    type: STRING

tasks:
  - id: extract
    type: io.kestra.plugin.ai.completion.ChatCompletion
    provider:
      type: io.kestra.plugin.ai.provider.Fallback
      providers:
        - type: io.kestra.plugin.ai.provider.AmazonBedrock
          accessKeyId: "{{ secret('AWS_ACCESS_KEY_ID') }}"
          secretAccessKey: "{{ secret('AWS_SECRET_ACCESS_KEY') }}"
          modelName: us.anthropic.claude-sonnet-5-5
        - type: io.kestra.plugin.ai.provider.GoogleVertexAI
          projectId: "{{ secret('GCP_PROJECT_ID') }}"
          serviceAccount: "{{ secret('GCP_SERVICE_ACCOUNT_JSON') }}"
          location: us-central1
          modelName: gemini-3.8-flash
    messages:
      - type: SYSTEM
        content: Extract invoice_number, supplier, due_date (YYYY-MM-DD), total and currency from the document. Answer with a JSON object only, null for a missing field.
      - type: USER
        content: "{{ inputs.document_text }}"

  - id: log_model
    type: io.kestra.plugin.core.log.Log
    message: "Extracted by {{ outputs.extract.modelName }}: {{ outputs.extract.textOutput }}"
```

`Fallback` moves to the next provider on connection errors, timeouts, HTTP 5xx responses and 429 rate limits. It doesn't fail over on authentication errors, invalid requests or guardrail violations, since a second provider wouldn't fix them, and it doesn't support embeddings or images. Each attempt has its own timeout, so a request that fails everywhere can take up to the sum of those timeouts. The `modelName` output records which model answered, which shows how often the fallback is used. Bedrock connection settings are in the [Amazon Bedrock provider reference](/plugins/plugin-ai/provider/io.kestra.plugin.ai.provider.amazonbedrock).

## How to choose an AWS Bedrock alternative

Kestra works with the model provider you bring: each situation below names the option that fits and the provider block that calls it, and switching between providers leaves the rest of the workflow unchanged.

- Your company runs on Google Cloud or Azure: Gemini Enterprise Agent Platform through the `GoogleVertexAI` provider, or Microsoft Foundry through the `AzureOpenAI` provider for OpenAI models and the `Anthropic` provider with `baseUrl` for Claude.
- You rely on one model family: the vendor's own API (`Anthropic`, `OpenAI`, `MistralAI` or `GoogleGemini` provider), or the same model on the cloud you already use.
- You want one API for many model providers: OpenRouter if a hosted service is acceptable (`OpenRouter` provider), LiteLLM if the gateway has to run in your network (`OpenAI` provider with `baseUrl` set to the gateway).
- Data can't leave your network: vLLM on your GPUs or watsonx.ai on OpenShift, through the `OpenAI` or `WatsonxAI` provider, with `baseUrl` and the mTLS certificate settings pointing at the internal endpoint.
- High volume on open-weight models: Together AI or Fireworks AI through their OpenAI-compatible endpoints, then dedicated Hugging Face endpoints or vLLM once the load is steady.
- The data already sits in Databricks or Snowflake: call `AI_COMPLETE` or Model Serving from the Snowflake and Databricks tasks of the same flow.

The model call is one task in a flow that also loads the data, retries on failure and writes the results. See how Kestra runs those workflows with any provider in [AI automation](/ai-automation).
