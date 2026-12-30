import appian from "./assets/appian.svg"
import dbos from "./assets/dbos.svg"
import flowable from "./assets/flowable.svg"
import inngest from "./assets/inngest.svg"
import kestra from "./assets/kestra.svg"
import orkes from "./assets/orkes.svg"
import pega from "./assets/pega.svg"
import restate from "./assets/restate.svg"
import uipath from "./assets/uipath.svg"
import airflow from "~/components/versus/assets/airflow-monograme.svg"
import ansible from "~/components/versus/assets/ansible-automation-platform-monograme.svg"
import argo from "~/components/versus/assets/argo.svg"
import astronomer from "~/components/versus/assets/astronomer-monograme.svg"
import camunda from "~/components/versus/assets/camunda-monograme.svg"
import controlM from "~/components/versus/assets/control-m-monograme.svg"
import dagster from "~/components/versus/assets/dagster-monograme.svg"
import prefect from "~/components/versus/assets/prefect-monograme.svg"
import temporal from "~/components/versus/assets/temporal-monograme.svg"
import vmware from "~/components/versus/assets/vmware-cloud-foundation-monograme.svg"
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
    "BMC Control-M": { src: controlM },
    Camunda: { src: camunda },
    "Conductor (Orkes)": { src: orkes },
    Dagster: { src: dagster },
    DBOS: { src: dbos, fill: "#222a38" },
    Flowable: { src: flowable },
    "HCP Terraform": { src: terraform },
    Inngest: { src: inngest, fill: "#0c0c0b" },
    Kestra: { src: kestra, fill: "#2c0059" },
    Pega: { src: pega, fill: "#ffffff" },
    Prefect: { src: prefect },
    Restate: { src: restate, fill: "#ffffff" },
    Temporal: { src: temporal },
    "UiPath Maestro": { src: uipath, fill: "#fb4617" },
    "VMware Aria Automation": { src: vmware },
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

export const MAP_TITLE =
    "Core workflow orchestration platforms and the tools around them"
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

export const SCOPE_TITLE = "Which orchestration this report covers"
export const OUT_OF_SCOPE: Band[] = [
    {
        title: "Other markets called orchestration",
        note: "Coordinate one kind of resource inside their own system",
        names: [
            "Containers",
            "Payments",
            "Telecom networks",
            "Customer journeys",
            "Supply chains",
        ],
    },
    {
        title: "Neighboring categories",
        note: "Move data, build agents or ship code",
        names: [
            "Integration and iPaaS",
            "ETL and ELT",
            "Data streaming",
            "Agent frameworks",
            "CI/CD and GitOps",
        ],
    },
]
export const SINGLE_INDUSTRY = {
    title: "Tools built for a single industry",
    note: "Run workflows for one industry only",
}
