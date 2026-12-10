

export interface MenuItem {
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

export interface NavLink {
    id: string
    label: string
    link: string
}

export const menus: Menu[] = [
    {
        id: "product",
        label: "Product",
        width: "1080px",
        columns: [
            [
                {
                    heading: "Platform",
                    items: [
                        {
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
                            title: "Open Source",
                            description: "Self-host, contribute, free forever",
                            link: "/features",
                            tag: "New",
                        },
                        {
                            title: "Enterprise",
                            description:
                                "SSO, RBAC, audit logs, multi-tenancy and SLA-backed support",
                            link: "/enterprise",
                        },
                        {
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
                title: "Kestra 2.1",
                description: "See what’s new in the latest release",
                link: "/blogs/release-2-1",
            },
            {
                title: "VMware price increase a challenge?",
                description: "Replace vRA and vRO easily and save",
                link: "/blogs/leaving-vra-without-the-big-rewrite",
            },
            {
                title: "Kestra and your tech?",
                description: "Seamless integration",
                link: "/orchestration",
            },
            {
                title: "Compare with our competitors",
                description: "How does Kestra stack up against others",
                link: "/vs",
            },
        ],
    },
    {
        id: "customers",
        label: "Customers",
        width: "800px",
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
                link: "/stories",
            },
            {
                title: "Resources",
                description: "Comprehensive in-depth guides and whitepapers",
                link: "/resources",
            },
            {
                title: "Book a Demo",
                description: "Pressure-free discussion with our team",
                link: "/demo",
            },
        ],
    },
    {
        id: "learn",
        label: "Learn",
        width: "680px",
        columns: [
            [
                {
                    items: [
                        {
                            title: "Documentation",
                            description: "Learn how to build and deploy Kestra",
                            link: "/docs",
                        },
                        {
                            title: "Blueprints",
                            description: "Learn from thousands of examples",
                            link: "/blueprints",
                        },
                        {
                            title: "Blog",
                            description: "Read articles and announcements",
                            link: "/blogs",
                        },
                        {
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
                            title: "Courses",
                            description: "Work your way to certification!",
                            link: "https://academy.kestra.io",
                            external: true,
                        },
                        {
                            title: "Events",
                            description: "Upcoming webinars and events",
                            link: "https://luma.com/kestra",
                            external: true,
                        },
                        {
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
        id: "company",
        label: "Company",
        width: "660px",
        columns: [
            [
                {
                    items: [
                        {
                            title: "About Us",
                            description: "Learn more about who we are",
                            link: "/about-us",
                        },
                        {
                            title: "Newsroom",
                            description: "Read press releases and news stories",
                            link: "/newsroom",
                        },
                        {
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
                            title: "Partners",
                            description: "Learn about our partner ecosystem",
                            link: "/partners",
                        },
                        {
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

const [product, customers, learn, company] = menus

export const nav: (Menu | NavLink)[] = [
    { id: "why-kestra", label: "Why Kestra", link: "/why-kestra" },
    product,
    customers,
    learn,
    { id: "plugins", label: "Plugins", link: "/plugins" },
    company,
    { id: "pricing", label: "Pricing", link: "/pricing" },
]
