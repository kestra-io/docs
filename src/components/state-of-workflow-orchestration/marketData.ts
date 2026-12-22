import appian from "./assets/appian.svg"
import azureLogicApps from "./assets/azure-logic-apps.svg"
import copilot from "./assets/copilot.svg"
import dbos from "./assets/dbos.svg"
import flowable from "./assets/flowable.svg"
import inngest from "./assets/inngest.svg"
import kestra from "./assets/kestra.svg"
import oracle from "./assets/oracle.svg"
import orkes from "./assets/orkes.svg"
import pega from "./assets/pega.svg"
import powerAutomate from "./assets/power-automate.svg"
import restate from "./assets/restate.svg"
import salesforce from "./assets/salesforce.svg"
import sap from "./assets/sap.svg"
import uipath from "./assets/uipath.svg"
import airflow from "~/components/versus/assets/airflow-monograme.svg"
import ansible from "~/components/versus/assets/ansible-automation-platform-monograme.svg"
import argo from "~/components/versus/assets/argo.svg"
import astronomer from "~/components/versus/assets/astronomer-monograme.svg"
import awsStepFunctions from "~/components/versus/assets/aws-step-functions-monograme.svg"
import broadcom from "~/components/versus/assets/broadcom-monograme.svg"
import camunda from "~/components/versus/assets/camunda-monograme.svg"
import controlM from "~/components/versus/assets/control-m-monograme.svg"
import dagster from "~/components/versus/assets/dagster-monograme.svg"
import databricks from "~/components/versus/assets/databricks-workflows-monograme.svg"
import googleWorkflows from "~/components/versus/assets/google-workflows-monograme.svg"
import ibm from "~/components/versus/assets/ibm-workload-automation-monograme.svg"
import make from "~/components/versus/assets/make-monograme.svg"
import fabric from "~/components/versus/assets/microsoft-fabric-monograme.svg"
import n8n from "~/components/versus/assets/n8n-monograme.svg"
import prefect from "~/components/versus/assets/prefect-monograme.svg"
import redwood from "~/components/versus/assets/redwood-monograme.svg"
import snowflake from "~/components/versus/assets/snowflake-tasks-monograme.svg"
import stonebranch from "~/components/versus/assets/stonebranch-monograme.svg"
import temporal from "~/components/versus/assets/temporal-monograme.svg"
import vmware from "~/components/versus/assets/vmware-cloud-foundation-monograme.svg"
import workato from "~/components/versus/assets/workato-monograme.svg"
import zapier from "~/components/versus/assets/zapier-monograme.svg"
import servicenow from "~/contents/docs/icons/servicenow.svg"
import terraform from "~/contents/docs/icons/terraform.svg"

export interface Logo {
    src: ImageMetadata
    fill?: string
}

export interface Band {
    title: string
    note: string
    names: string[]
}

export const LOGOS: Record<string, Logo> = {
    "Ansible Automation Platform": { src: ansible },
    "Apache Airflow": { src: airflow },
    Appian: { src: appian, fill: "#2421f0" },
    "Argo Workflows": { src: argo },
    Astronomer: { src: astronomer },
    "AWS Step Functions": { src: awsStepFunctions },
    "Azure Logic Apps": { src: azureLogicApps },
    "BMC Control-M": { src: controlM },
    "Broadcom Automic": { src: broadcom },
    Camunda: { src: camunda },
    "Conductor (Orkes)": { src: orkes },
    "Copilot Studio": { src: copilot },
    Dagster: { src: dagster },
    Databricks: { src: databricks },
    DBOS: { src: dbos, fill: "#222a38" },
    Flowable: { src: flowable },
    "Google Workflows": { src: googleWorkflows },
    "HCP Terraform": { src: terraform },
    "IBM Workload Scheduler": { src: ibm },
    Inngest: { src: inngest, fill: "#0c0c0b" },
    Kestra: { src: kestra, fill: "#2c0059" },
    Make: { src: make },
    "Microsoft Fabric": { src: fabric },
    n8n: { src: n8n },
    "Oracle AI Agent Studio": { src: oracle },
    Pega: { src: pega, fill: "#ffffff" },
    "Power Automate": { src: powerAutomate },
    Prefect: { src: prefect },
    Redwood: { src: redwood },
    Restate: { src: restate, fill: "#ffffff" },
    "Salesforce Agentforce": { src: salesforce },
    "SAP Joule Studio": { src: sap },
    ServiceNow: { src: servicenow },
    Snowflake: { src: snowflake },
    Stonebranch: { src: stonebranch },
    Temporal: { src: temporal },
    "UiPath Maestro": { src: uipath, fill: "#fb4617" },
    "VMware Aria Automation": { src: vmware },
    Workato: { src: workato },
    Zapier: { src: zapier },
}

export const TOP_BANDS: Band[] = [
    {
        title: "Agent studios in application suites",
        note: "Come with an application suite",
        names: [
            "Copilot Studio",
            "Oracle AI Agent Studio",
            "Salesforce Agentforce",
            "SAP Joule Studio",
            "ServiceNow",
        ],
    },
    {
        title: "Team workflow automation",
        note: "Serves one team at a time",
        names: ["Make", "n8n", "Power Automate", "Workato", "Zapier"],
    },
]

export type DomainUse = "primary" | "regular" | "emerging" | null

export const DOMAIN_LEVELS: {
    level: Exclude<DomainUse, null>
    label: string
}[] = [
    { level: "primary", label: "Primary use" },
    { level: "regular", label: "Regular use" },
    { level: "emerging", label: "Emerging use" },
]

export const domainUseLabel = (level: DomainUse) =>
    DOMAIN_LEVELS.find((entry) => entry.level === level)?.label

export const MATRIX_CAPTION =
    "Where each core workflow orchestration platform is used"

export const MAP_TITLE = "Core and bands of the workflow orchestration market"
export const MAP_CAPTION =
    "A core of nineteen platforms with bands of tools around it. A dashed outline marks an open source core under Apache 2.0 or MIT."
export const CORE_TITLE = "Core workflow orchestration platforms"
export const CRITERIA = [
    "The main product is a workflow engine",
    "Workflows defined as code, model or declarative file",
    "Main use in a domain, confirmed in production",
]
export const ENGINES_LABEL =
    "The orchestration layer calls the execution engines below it:"
export const ENGINES = "Terraform, Ansible, dbt, Spark, APIs, AI agents"

export const DOMAINS = [
    "Data pipelines",
    "Infrastructure",
    "Applications",
    "Business processes",
]

export const CORE: { name: string; openSource?: boolean; use: DomainUse[] }[] =
    [
        {
            name: "Ansible Automation Platform",
            use: [null, "primary", null, null],
        },
        {
            name: "Apache Airflow",
            openSource: true,
            use: ["primary", "emerging", null, null],
        },
        { name: "Appian", use: [null, null, null, "primary"] },
        {
            name: "Argo Workflows",
            openSource: true,
            use: ["regular", "primary", null, null],
        },
        { name: "Astronomer", use: ["primary", null, null, null] },
        { name: "Camunda", use: [null, null, "regular", "primary"] },
        {
            name: "Conductor (Orkes)",
            openSource: true,
            use: [null, null, "primary", "emerging"],
        },
        {
            name: "Dagster",
            openSource: true,
            use: ["primary", null, null, null],
        },
        {
            name: "DBOS",
            openSource: true,
            use: ["emerging", null, "primary", null],
        },
        {
            name: "Flowable",
            openSource: true,
            use: [null, null, null, "primary"],
        },
        { name: "HCP Terraform", use: [null, "primary", null, null] },
        { name: "Inngest", use: [null, null, "primary", null] },
        {
            name: "Kestra",
            openSource: true,
            use: ["primary", "primary", "emerging", "emerging"],
        },
        { name: "Pega", use: [null, null, null, "primary"] },
        {
            name: "Prefect",
            openSource: true,
            use: ["primary", null, "emerging", null],
        },
        { name: "Restate", use: [null, null, "primary", null] },
        {
            name: "Temporal",
            openSource: true,
            use: ["regular", "regular", "primary", "regular"],
        },
        { name: "UiPath Maestro", use: [null, null, "emerging", "primary"] },
        { name: "VMware Aria Automation", use: [null, "primary", null, null] },
    ]

export const BOTTOM_BANDS: Band[] = [
    {
        title: "Cloud services",
        note: "Come with one cloud",
        names: ["AWS Step Functions", "Azure Logic Apps", "Google Workflows"],
    },
    {
        title: "Platform-native orchestrators",
        note: "Come with one data platform",
        names: ["Databricks", "Microsoft Fabric", "Snowflake"],
    },
]

export const WORKLOAD_BAND: Band = {
    title: "Workload automation",
    note: "Built for batch jobs by calendar",
    names: [
        "BMC Control-M",
        "Broadcom Automic",
        "IBM Workload Scheduler",
        "Redwood",
        "Stonebranch",
    ],
}
