import type { Component } from "vue"

import Looks from "vue-material-design-icons/Looks.vue"
import Slack from "vue-material-design-icons/Slack.vue"
import Github from "vue-material-design-icons/Github.vue"
import Reddit from "vue-material-design-icons/Reddit.vue"
import CloudOutline from "vue-material-design-icons/CloudOutline.vue"
import SchoolOutline from "vue-material-design-icons/SchoolOutline.vue"
import EmailOutline from "vue-material-design-icons/EmailOutline.vue"
import CalendarOutline from "vue-material-design-icons/CalendarOutline.vue"
import TextBoxOutline from "vue-material-design-icons/TextBoxOutline.vue"
import FileCodeOutline from "vue-material-design-icons/FileCodeOutline.vue"
import BriefcaseOutline from "vue-material-design-icons/BriefcaseOutline.vue"
import HandshakeOutline from "vue-material-design-icons/HandshakeOutline.vue"
import ShapePlusOutline from "vue-material-design-icons/ShapePlusOutline.vue"
import PlayCircleOutline from "vue-material-design-icons/PlayCircleOutline.vue"
import HelpCircleOutline from "vue-material-design-icons/HelpCircleOutline.vue"
import ShieldLockOutline from "vue-material-design-icons/ShieldLockOutline.vue"
import AccountGroupOutline from "vue-material-design-icons/AccountGroupOutline.vue"
import ServerNetworkOutline from "vue-material-design-icons/ServerNetworkOutline.vue"
import OpenSourceInitiative from "vue-material-design-icons/OpenSourceInitiative.vue"
import NewspaperVariantOutline from "vue-material-design-icons/NewspaperVariantOutline.vue"
import KestraIcon from "~/components/icons/KestraIcon.vue"

export interface MenuItem {
    icon?: Component
    title: string
    description?: string
    link: string
    tag?: string
    external?: boolean
}

export interface MenuGroup {
    heading?: string
    items: MenuItem[]
}

export interface MenuCard {
    badge?: string
    title: string
    description: string
    cta: string
    link: string
    external?: boolean
}

export interface Menu {
    id: string
    label: string
    width: string
    columns: MenuGroup[][]
    rail?: MenuCard[]
}

export const menus: Menu[] = [
    {
        id: "product",
        label: "Product",
        width: "940px",
        columns: [
            [
                {
                    heading: "Platform",
                    items: [
                        {
                            icon: Looks,
                            title: "Kestra Platform",
                            description:
                                "Open-source orchestration: core components and how it all works",
                            link: "/overview",
                        },
                    ],
                },
                {
                    heading: "Solutions",
                    items: [
                        {
                            icon: ServerNetworkOutline,
                            title: "Kestra for Infrastructure",
                            description:
                                "Governed infrastructure, Day 1 and Day 2 action on your existing environment",
                            link: "/infra-automation",
                            tag: "New",
                        },
                    ],
                },
            ],
            [
                {
                    heading: "Editions",
                    items: [
                        {
                            icon: OpenSourceInitiative,
                            title: "Open Source",
                            description: "Self-host, contribute, free forever",
                            link: "/features",
                            tag: "New",
                        },
                        {
                            icon: ShieldLockOutline,
                            title: "Enterprise",
                            description:
                                "SSO, RBAC, audit logs, multi-tenancy and SLA-backed support",
                            link: "/enterprise",
                        },
                        {
                            icon: CloudOutline,
                            title: "Cloud",
                            description:
                                "Managed Kestra, production-ready from day one",
                            link: "/cloud",
                            tag: "Request Access",
                        },
                    ],
                },
            ],
        ],
        rail: [
            {
                badge: "New release",
                title: "Kestra 2.1",
                description: "See what’s new in the latest release",
                cta: "Read more",
                link: "/blogs/release-2-1",
            },
            {
                title: "VMware price increase a challenge?",
                description: "Replace vRA and vRO easily and save",
                cta: "Learn more",
                link: "/blogs/leaving-vra-without-the-big-rewrite",
            },
            {
                title: "Kestra and your tech?",
                description: "Seamless integration",
                cta: "See integrations",
                link: "/orchestration",
            },
            {
                title: "Compare with our competitors",
                description: "How does Kestra stack up against others",
                cta: "See comparisons",
                link: "/vs",
            },
        ],
    },
    {
        id: "customers",
        label: "Customers",
        width: "700px",
        columns: [
            [
                {
                    heading: "Use Cases",
                    items: [
                        { title: "Infrastructure", link: "/infra-automation" },
                        { title: "Data Pipelines", link: "/data" },
                        { title: "AI Automation", link: "/ai-automation" },
                    ],
                },
            ],
            [
                {
                    heading: "Industries",
                    items: [
                        {
                            title: "Finance",
                            link: "/use-cases/financial-services",
                        },
                        { title: "Automotive", link: "/use-cases/automotive" },
                        { title: "Retail", link: "/use-cases/retail" },
                        { title: "Healthcare", link: "/use-cases/healthcare" },
                        {
                            title: "Public Services",
                            link: "/use-cases/public-services",
                        },
                        {
                            title: "Software & Services",
                            link: "/use-cases/software-providers",
                        },
                    ],
                },
            ],
        ],
        rail: [
            {
                title: "Customer Stories",
                description: "How teams run Kestra in production",
                cta: "See stories",
                link: "/stories",
            },
            {
                title: "Resources",
                description: "Comprehensive in-depth guides and whitepapers",
                cta: "Explore",
                link: "/resources",
            },
            {
                title: "Book a Demo",
                description: "Pressure-free discussion with our team",
                cta: "Book now",
                link: "/demo",
            },
        ],
    },
    {
        id: "learn",
        label: "Learn",
        width: "600px",
        columns: [
            [
                {
                    items: [
                        {
                            icon: FileCodeOutline,
                            title: "Documentation",
                            description: "Learn how to build and deploy Kestra",
                            link: "/docs",
                        },
                        {
                            icon: ShapePlusOutline,
                            title: "Blueprints",
                            description: "Learn from thousands of examples",
                            link: "/blueprints",
                        },
                        {
                            icon: TextBoxOutline,
                            title: "Blog",
                            description: "Read articles and announcements",
                            link: "/blogs",
                        },
                        {
                            icon: PlayCircleOutline,
                            title: "Videos",
                            description: "Watch orchestration topics",
                            link: "/videos",
                        },
                    ],
                },
            ],
            [
                {
                    items: [
                        {
                            icon: SchoolOutline,
                            title: "Courses",
                            description: "Work your way to certification!",
                            link: "https://academy.kestra.io",
                            external: true,
                        },
                        {
                            icon: CalendarOutline,
                            title: "Events",
                            description: "Upcoming webinars and events",
                            link: "https://luma.com/kestra",
                            external: true,
                        },
                        {
                            icon: HelpCircleOutline,
                            title: "FAQ",
                            description: "Discover answers to common questions",
                            link: "/faq",
                        },
                    ],
                },
            ],
        ],
    },
    {
        id: "community",
        label: "Community",
        width: "580px",
        columns: [
            [
                {
                    items: [
                        {
                            icon: AccountGroupOutline,
                            title: "Kestra Community Overview",
                            link: "/community",
                        },
                        {
                            icon: Slack,
                            title: "Join our Slack",
                            link: "https://kestra.io/slack",
                            external: true,
                        },
                        {
                            icon: Reddit,
                            title: "Join our Reddit",
                            link: "https://www.reddit.com/r/kestra_io/",
                            external: true,
                        },
                        {
                            icon: Github,
                            title: "Our GitHub",
                            link: "https://github.com/kestra-io/kestra",
                            external: true,
                        },
                    ],
                },
            ],
        ],
        rail: [
            {
                title: "Know your way around Kestra?",
                description: "Join our Ambassadors program!",
                cta: "Learn more",
                link: "https://docs.google.com/forms/d/e/1FAIpQLScYlEnt0B7eGf90rdFpR7azkhgEhqGhlELpGOpb87ZOzfORIg/viewform",
                external: true,
            },
        ],
    },
    {
        id: "company",
        label: "Company",
        width: "580px",
        columns: [
            [
                {
                    items: [
                        {
                            icon: KestraIcon,
                            title: "About Us",
                            description: "Learn more about who we are",
                            link: "/about-us",
                        },
                        {
                            icon: NewspaperVariantOutline,
                            title: "Newsroom",
                            description: "Read press releases and news stories",
                            link: "/newsroom",
                        },
                        {
                            icon: BriefcaseOutline,
                            title: "Careers",
                            description: "Start your next adventure",
                            link: "/careers",
                            tag: "Hiring!",
                        },
                    ],
                },
            ],
            [
                {
                    items: [
                        {
                            icon: HandshakeOutline,
                            title: "Partners",
                            description: "Learn about our partner ecosystem",
                            link: "/partners",
                        },
                        {
                            icon: EmailOutline,
                            title: "Contact us",
                            description: "Reach out to Kestra",
                            link: "/contact-us",
                        },
                    ],
                },
            ],
        ],
    },
]
