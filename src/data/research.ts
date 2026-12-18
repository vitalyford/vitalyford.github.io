export interface ResearchArea {
    title: string;
    image: string;
    description?: string;
}

export interface Project {
    title: string;
    description: string;
    href?: string;
    highlights?: string[];
    presenters?: string;
}

export const researchAreas: ResearchArea[] = [
    {
        title: "Cybersecurity",
        image: "/images/cybersecurity.jpg",
        description: "Network security, penetration testing, and secure systems design",
    },
    {
        title: "Machine Learning",
        image: "/images/machineLearning.jpg",
        description: "AI-powered secure systems and predictive analytics",
    },
    {
        title: "CS Education",
        image: "/images/education.jpg",
        description: "Innovative approaches to teaching computer science",
    },
    {
        title: "Smart Grid Security",
        image: "/images/smartGrid.jpg",
        description: "Privacy and security for advanced metering infrastructure",
    },
];

export const interests = [
    "Smart Grid Security",
    "Data Privacy for Advanced Metering Infrastructure",
    "Energy Fraud Detection",
    "Machine Learning and Artificial Intelligence",
    "Cybersecurity",
    "CS Education",
];

export const projects: Project[] = [
    {
        title: "Phishing Arcadia’s Student Body Using GoPhish in a Zero Trust Framework",
        description:
            "How strong is Arcadia's student body against phishing attacks? This capstone focuses on the deployment of a Zero-Trust virtual server hosting GoPhish in Arcadia's current infrastructure. GoPhish operates as an open-source security software that allows administrators to run phishing campaigns against users. An overview of how GoPhish was used to simulate phishing attacks against the Arcadia student body will be provided. Alongside the overview of how GoPhish’s features were used, an in-depth analysis of the data is provided. With GoPhish, heavy traffic will connect to the server during campaigns, requiring the virtual machine to allow inbound and outbound traffic. With this traffic, the GoPhish server requires cyber fortification and deep security rules to keep users confined to its provisioned services. This is accomplished using Cloudflare’s tunneling and Zero-Trust services.",
        presenters: "Simona Sellecchia, Joseph Khouri",
    },
    {
        title: "Design and Implementation of a Secure, Automated Virtualized Network Infrastructure",
        description:
            "This project focuses on the design and implementation of a secure, automated, and scalable virtualized network infrastructure using enterprise networking and system administration technologies. The primary objective is to demonstrate how virtualization, infrastructure as code, and configuration management can simplify the deployment, maintenance, and security of an organization's IT environment. The infrastructure is hosted on an HPE ProLiant server running Proxmox Virtual Environment (VE), which provides centralized virtualization and network segmentation through Virtual LANs (VLANs). Terraform is used to automate virtual machine provisioning, while Ansible automates software installation, system configuration, and administrative tasks. A pfSense virtual firewall provides inter-VLAN routing, network isolation, and access control policies to regulate communication between administrative, server, user, and guest networks. The project also incorporates Windows Server with Active Directory, DNS, and DHCP for centralized identity and network services, alongside Wazuh for security monitoring, Nagios for infrastructure health monitoring, and Nextcloud for private cloud storage. These services are intended to demonstrate how multiple enterprise technologies can be integrated into a unified virtualized environment. Ultimately, this project aims to demonstrate how automation and network security practices can improve infrastructure reliability, reduce repetitive administrative tasks, and provide a manageable foundation for enterprise IT operations.",
        presenters: "Sear Sultani, Richard Lillo",
    },
    {
        title: "Multimodal Exploration via Recursive Self-Improvement Agents for Major Depression Analysis",
        description:
            "Major depressive disorder (MDD) severely impacts daily activities and quality of life. Detecting MDD involves multimodal data, such as interview recordings and sensor measurements. This is particularly challenging, as these heterogeneous modalities often demand distinct, customized prediction pipelines. Existing efforts to address this challenge have explored both manually engineered multimodal architectures and agent-assisted pipeline development. Despite their progress, it remains challenging to autonomously revise pipelines based on experimental feedback and carry verified improvements forward into subsequent designs. To this end, we propose Multimodal Exploration via Recursive Self-Improvement Agents for Major Depression Analysis (MERID). The framework develops depression pipelines through experience-based recursive self-improvement (RSI). Grounded State Construction (GSC) grounds experience by aligning multimodal records with subject-level depression targets. Coupled Pipeline Exploration (CPE) jointly modifies representations, fusion, and predictors to build successor pipelines for classification and severity estimation. Evidence-Guided Evolution (EGE) guides revisions through feedback and verifies gains under uncertainty in small depression cohorts before inheritance. Extensive experiments on depression benchmarks show that MERID achieves the best results on multiple tasks compared with multimodal and agent-based baselines. Further analysis highlights the value of acoustic and linguistic cues for depression detection.",
        presenters: "Lei Liu",
    },
    {
        title: "ProgressLM: General Reward Model for Embodied Agents",
        description:
            "Can AI look at a single photo of a task in progress and estimate how far along it is? We tested 14 vision-language models and found that most struggle with this kind of temporal reasoning—they can describe what they see, but not gauge how much work remains. Inspired by how humans intuitively judge progress, we fine-tuned a lightweight 3B-parameter multimodal LLM that learns human-like progress reasoning and matches or beats much larger models. This work pushes embodied intelligence closer to understanding “where I am” in a task—a key capability for autonomous long-horizon decision-making.",
        presenters: "Qian Chengxuan",
    },
    {
        title: "SMTest Audits: Comprehensive Cybersecurity Assessments",
        description:
            "In this project, we developed and conducted a multi-phase cybersecurity engagement, consisting of a formal Cybersecurity Audit and a targeted Penetration Test for local businesses. Following the NIST Cybersecurity Framework, we evaluated administrative and technical controls to identify critical vulnerabilities and compliance gaps within local organizations. The technical assessment involved deep reconnaissance, web application testing, and wireless network exploitation, alongside social engineering simulations via phishing. The resulting summary combines our findings into a clear, prioritized report designed to strengthen the organization's security posture.",
        presenters: "Sabrina Barrile, Thomas Tubinas, Michael Judge",
    },
    {
        title: "nerd_speak",
        description:
            "Roll for initiative! nerd_speak is a new esoteric programming language designed to look like a Dungeons and Dragons adventure. This project incorporates ideas of dice rolling and spellcasting to create a new, fun way to program. Created using Java, nerd_speak is an interpreted language meant to add some randomness and creativity into programming.",
        presenters: "Theo Osborn",
    },
    {
        title: "Global News Aggregator – Scoop",
        description:
            "A news aggregator that allows users to read global news with AI-assisted research, analysis, and fact-checking. Scoop aggregates updates from 200+ news sources using Real Simple Syndication (RSS) feeds, which are standardized XML text files released by newspapers and similar outlets. Scoop is a full-stack application with Next.JS as the frontend. With the Backend being made with FastAPI, PostgreSQL, and ChromaDB, with a custom-built RSS ingester coded in Rust.",
        presenters: "Jordan Green, Tomas Acosta",
    },
    {
        title: "An LLM-Augmented AutoML Framework for End-to-End Data Analysis",
        description:
            "We propose an AutoML-LLM Data Analysis Platform that streamlines end-to-end data analysis workflows by automating data ingestion, cleaning, feature engineering, and model selection. It uses Large Language Models for task detection and research question generation, supporting classification, regression, and clustering. The platform also features automated task type detection, imbalanced data handling, and multi-model benchmarking.",
        presenters: "Jie Xu, Xiangchen Jia",
    },
    {
        title: "Automatic Parking Control System Based on Webots Simulation",
        description:
            "This project constructs a virtual experimental environment for automatic parking control using the Webots simulation platform. It integrates manual driving, GPS/compass-based localization, and a trajectory logging module to support data-driven behavioral modeling. The system allows for both real-time manual teleoperation and trajectory-based autonomous replay in a realistic parking lot environment.",
        presenters: "Erchen Qu, TianYu Xu, Zy Kang",
    },
    {
        title: "ASTRO (Arcadia Student Transformed Remote Observatory)",
        description:
            "The ASTRO project involves designing and implementing a new control system for the observatory on the roof of Boyer Hall. This system enables users to remotely capture astronomical data from the Observatory and control the decades-old dome.",
        presenters: "Paul Broccardi, Cole Baugh, Ian Sharp",
    },
    {
        title: "Artistic Nexus",
        description:
            "Artistic Nexus is a web platform designed to foster a community within the art space by blending traditional art with AI. It allows artists to share their work, network, and utilize AI tools to generate inspiration for future compositions.",
        presenters: "Erin MacIver, David Cortez",
    },
    {
        title: "CatNip",
        description:
            "CatNip is a high-performance password-cracking tool designed to expedite the penetration testing process for Red Teams. It utilizes a High-Performance Computing cluster and a front-end GUI to efficiently process and crack password hashes using Hashcat.",
        presenters: "Philip Ryskalczyk, Tyler Kuhl, Chloe Fox",
    },
    {
        title: "Caring for Friends Delivery App",
        description:
            "This mobile application, built with Flutter and AWS, helps volunteer drivers track deliveries and find efficient routes in a non-profit organization that helps people in need. It leverages Google Maps API for route optimization and provides a user-friendly interface for managing delivery logistics.",
        presenters: "Jason Thomas, Alyssa Quisito, Dylan Alexander",
    },
    {
        title: "RoundTable Realms",
        description:
            "RoundTable Realms is a VR RPG application built in Unreal Engine 5 that combines the convenience of online sessions with the immersion of in-person campaigns. It features customizable 3D environments and an accompanying website for managing character sheets, maps, and campaign materials.",
        presenters: "Zachary Albone, Abby Bock, Jamie Conlin, Corey Klevan",
    },
    {
        title: "DevSecOps in Government Aerospace Defense",
        description:
            "This project integrates automated security vulnerability scanning into DevOps workflows by incorporating Black Duck and Coverity into GitLab CI/CD pipelines. It establishes a framework for nightly security scans in Docker environments to ensure real-time vulnerability detection and remediation.",
        presenters: "Benjamin Baron",
    },
    {
        title: "Wy-Fried",
        description:
            "This project demonstrates different vulnerabilities of WiFi networks by conducting various attacks to show how devices can be compromised. Using tools like WiFi Pineapple and custom scripts, it highlights the importance of network security and the risks of public WiFi usage.",
        presenters: "Dalton Smyrl, Jarrett Williams",
    },
    {
        title: "LangKnight",
        description:
            "LangKnight is an interactive game that challenges users to master English through audio input-based gameplay. It helps players improve their pronunciation, sentence structure, and grammar by using their voice to defeat monsters in various levels.",
        presenters: "Morlaye Yansaneh",
    },
    {
        title: "Developing a Web-Based System for Remote Collection and Analysis of Vehicle Electrical Systems Over CANBus Using Carloop",
        description:
            "This project developed a real-time vehicle monitoring system using Carloop (connected to CAN bus in the vehicle), InfluxDB, and Grafana. It collects and visualizes performance data such as speed, RPM, and coolant temperature, allowing for remote analysis and alerts based on predefined thresholds.",
        presenters: "Joshua Valle, Alex-Columna Fuentes",
    },
    {
        title: "Outsourced Worker's Pay Discrepancies in Computer Science Fields",
        description:
            "This research investigates pay discrepancies between outsourced and insourced workers in data science and cybersecurity. By analyzing wages relative to minimum wage and cost of living, it highlights significant inequities in global compensation practices.",
        presenters: "Xavier Dube",
    },
    {
        title: "Osmo: an open-source and automated plant care system",
        description:
            "Osmo is a low-cost, Raspberry Pi-powered automated plant care system that monitors and adjusts soil moisture levels. It features a web interface for real-time data monitoring and live video streaming, enabling remote plant care from any device.",
        presenters: "Thomas Hoy, Brian Torres",
    },
];
