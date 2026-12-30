---
title: HTCH Turns Every 3D Model Upload Into a Web-Ready Model, With Kestra Reacting to Each Kafka Event
rank: 3
lastUpdated: 2026-12-30
description: HTCH turns native 3D architectural files into models architects can open in the browser. Each upload publishes a Kafka event, and a Kestra flow picks the right optimization for the file format.
metaTitle: "HTCH & Kestra: 3D Architecture Files Processed on Every Upload"
metaDescription: HTCH turns native 3D architectural files into models architects can open in the browser. Each upload publishes a Kafka event, and a Kestra flow picks the right optimization for the file format.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.webp
tasks: 
  - io.kestra.plugin.kafka.Trigger
  - io.kestra.plugin.core.flow.Switch
  - io.kestra.plugin.scripts.node.Script
  - io.kestra.plugin.scripts.python.Script
  - io.kestra.plugin.kafka.Produce
  - io.kestra.plugin.notifications.discord.DiscordExecution
kpi1: |
  Event-driven
  from upload to web model
  a Kafka message starts each flow
kpi2: |
  One flow per format
  picked by the file extension
  a switch routes each file to its optimization
kpi3: |
  Commit to deploy
  for every flow
  CI ships to dev and prod Kestra
quote: The flows are pretty epic, I'm quite proud of what I've created.
quotePerson: Michele Memoli
quotePersonTitle: ""
industry: SaaS
headquarter: London, United Kingdom
region: Europe
companySize: "1–50"
solution: An event-driven pipeline that turns uploaded 3D architectural files into models for the browser
tagline: Collaborative architectural modeling and design tool
companyName: HTCH
useCase: Kafka events, S3 uploads and 3D file optimization for a collaborative architectural design platform
useCaseShort: Business Automation
cta: "What would your product do on its own if every upload started a flow?"
intro: HTCH is building a collaboration tool for architects that brings native 3D files to the browser. Each upload publishes a Kafka event, and a Kestra flow picks the right optimization for the file format.
---

## Huge 3D files, many formats, and architects who need them in a browser

HTCH is building an architectural design collaboration tool centred on architects. Architects and designers work with huge files, several versions of each, and many file formats, which costs them time and storage.

HTCH takes native three-dimensional architectural files and makes them usable on a collaborative web platform. That means uploading large files to cloud storage, processing them, and exposing the resulting models to users through an API.

## An upload is an event, and the event starts a flow

![How HTCH uses Kestra: the web app uploads a file to S3 and the API publishes a Kafka event, a Kestra flow switches on the file extension and runs Node and Python optimization, then publishes the result to Kafka and notifies Discord](./architecture.webp)

**The upload publishes a Kafka event.** The web application uploads the file to S3, then calls the API. The API publishes a Kafka message with everything needed to process the file, and Kestra's Kafka trigger starts the flow.

**The flow picks the optimization from the file itself.** It parses the file's URI for the extension, folder and path, then a switch on the extension starts the optimization flow for that format.

> "I'm quite proud of what we've created. It includes parsing input file URIs to determine file extension, folder, path, etc., and a switch statement on file extension to trigger different optimization flows."
>
> **Michele Memoli**, HTCH

**Node and Python do the processing.** The flows run the gltf-transform library and custom scripts to prepare each model for the web.

**The result goes back as an event.** On success the flow publishes a message to a second Kafka topic and posts to a Discord channel. On failure it posts to Discord straight away, so the team can act on it.

**Services stay decoupled.** The web API and the file processing run as separate services, and the integrations between them are managed in Kestra.

## Flows that ship on every commit

- **Every upload is processed without a manual step**, from the browser to the optimized model.
- **Terabytes of files have been uploaded to S3.**
- **Flows deploy to dev and prod Kestra on commit**, through CI.
- **The team hears about every result in Discord**, success or failure.

> "Things are good here: we're operational! I've got CI set up to deploy flows to dev and prod Kestra on commit. Feels really powerful."
>
> **Michele Memoli**, HTCH

## Kestra in the HTCH stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Kafka</span>
<span class="stack-pill">Amazon S3</span>
<span class="stack-pill">Node.js</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">gltf-transform</span>
<span class="stack-pill">Discord</span>
</div>
