import type { Metadata } from "next";
import Image from "next/image";
import PageLink from "@/components/site/PageLink";
import {
  CERTIFICATIONS,
  EDUCATION,
  EXPERIENCE,
  PERSONAL_INFO,
  PROJECTS,
  SKILL_GROUPS,
} from "@/constants";

const PAGE_URL = "https://arinjoshi.vercel.app/about-arin-joshi";

export const metadata: Metadata = {
  title:
    "Who is Arin Joshi? — Software Engineer, Forward Deployed Engineer & Full-Stack Architect",
  description:
    "Complete engineering profile of Arin Joshi (Arin Kumar Joshi): Software Development Engineer & Forward Deployed Engineer with 3+ years of production experience across React, Next.js, TypeScript, Node.js, WebSockets, AI/LLM workflows, and SaaS used in 3,500+ schools. Creator of Paassly, Laavo, and GyaniAstro.",
  keywords: [
    "Arin Joshi",
    "Arin Kumar Joshi",
    "Who is Arin Joshi",
    "Arin Joshi portfolio",
    "Arin Joshi Software Engineer",
    "Arin Joshi Forward Deployed Engineer",
    "Arin Joshi Software Development Engineer",
    "Arin Joshi Ahmedabad",
    "Arin Joshi Aipxperts",
    "Arin Joshi NKB PlayTech",
    "Arin Joshi Paassly",
    "Arin Joshi Laavo",
    "Arin Joshi GyaniAstro",
    "Arin Joshi LeetCode",
    "Arin Joshi GitHub",
    "Forward Deployed Engineer",
    "Forward Deployed Software Engineer",
    "Forward Deployed Engineer India",
    "Software Development Engineer India",
    "Full Stack Engineer React Next.js TypeScript",
    "Frontend Systems Architect",
    "Real-Time WebSocket Engineer",
    "AI Software Engineer LLMs Claude Cursor",
    "Distributed Systems Engineer",
    "Next.js 16 React 19 Developer",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Who is Arin Joshi? — Software Engineer & Forward Deployed Engineer",
    description:
      "Arin Joshi is a Software Development Engineer and Forward Deployed Engineer with 3+ years building SaaS used in 3,500+ schools, live WebSocket games, and the products Paassly, Laavo & GyaniAstro.",
    url: PAGE_URL,
    type: "profile",
    siteName: "Arin Joshi Portfolio",
  },
};

const FAQS = [
  {
    q: "Who is Arin Joshi?",
    a: "Arin Joshi (also known as Arin Kumar Joshi) is a Software Development Engineer and Forward Deployed Engineer based in Ahmedabad, India, with 3+ years of production experience. He works across React and Next.js frontends, TypeScript, Node.js and Laravel backends, real-time WebSocket systems, and applied AI.",
  },
  {
    q: "What experience does Arin Joshi have as a Software Engineer & Forward Deployed Engineer?",
    a: "Arin served as a Software Engineer at Aipxperts (Feb 2026 – Sep 2026), building features for Education Walkthrough, used in 3,500+ schools, and for the Legiit freelance marketplace, and moving 10+ legacy PHP pages to React. Previously at NKB PlayTech (Sep 2023 – Jan 2026), he worked on 8+ live multiplayer games with 1,000+ players per room and round updates under 150 ms at p95. He started with a React.js internship at Celebal Technologies.",
  },
  {
    q: "What products and platforms has Arin Joshi built?",
    a: "Arin is the creator and lead engineer of Paassly (hyperlocal street vendor discovery PWA), Laavo (QR-driven walk-in loyalty platform), and GyaniAstro (computational Vedic astrology & 36-guna Kundali matching platform), alongside developer tools including an HTML to JSX/TSX converter, a Spine 2D animation viewer, a resume maker, and a QR code generator.",
  },
  {
    q: "What is Arin Joshi's core technical stack?",
    a: "His production stack spans React 18/19, Next.js (App Router), TypeScript, JavaScript (ES6+), Tailwind CSS, Node.js, Express, WebSockets/Socket.io, Python, Java, PHP/Laravel, PostgreSQL, Supabase, MySQL, MongoDB, AWS, and agentic AI workflows with Claude, Cursor IDE, Google Antigravity, and Gemini API.",
  },
  {
    q: "Is Arin Joshi available for Software Engineer or Forward Deployed Engineer roles?",
    a: "Yes. Arin Joshi is immediately available (Immediate Joiner) for full-time Software Development Engineer (SDE), Forward Deployed Engineer (FDE), Full-Stack Engineer, and Product Engineering roles across India, remote global teams, and relocation opportunities.",
  },
];

const profileSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      "@id": PAGE_URL,
      url: PAGE_URL,
      name: "Who is Arin Joshi? — Software Engineer & Forward Deployed Engineer",
      isPartOf: {
        "@type": "WebSite",
        name: "Arin Joshi Portfolio",
        url: "https://arinjoshi.vercel.app/",
      },
      mainEntity: {
        "@id": "https://arinjoshi.vercel.app/#person",
      },
    },
    {
      "@type": "Person",
      "@id": "https://arinjoshi.vercel.app/#person",
      name: "Arin Joshi",
      alternateName: ["Arin Kumar Joshi"],
      url: "https://arinjoshi.vercel.app/",
      image: "https://arinjoshi.vercel.app/profile.png",
      email: PERSONAL_INFO.email,
      telephone: PERSONAL_INFO.phone,
      jobTitle: [
        "Software Development Engineer",
        "Software Engineer",
        "Forward Deployed Engineer",
        "Full-Stack Engineer",
      ],
      description: PERSONAL_INFO.summary,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Ahmedabad",
        addressRegion: "Gujarat",
        addressCountry: "IN",
      },
      sameAs: [
        PERSONAL_INFO.socials.github,
        PERSONAL_INFO.socials.linkedin,
        PERSONAL_INFO.socials.leetcode,
      ],
      alumniOf: {
        "@type": "EducationalOrganization",
        name: "Global Institute of Technology, Jaipur",
      },
      knowsAbout: [
        "Software Engineering",
        "Forward Deployed Engineering",
        "Distributed Systems",
        "React.js",
        "Next.js",
        "TypeScript",
        "Node.js",
        "WebSockets",
        "Real-Time Systems",
        "AI Engineering",
        "Large Language Models",
        "PostgreSQL",
        "Supabase",
        "MySQL",
        "MongoDB",
        "AWS",
        "System Design",
        "Data Structures and Algorithms",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    },
  ],
};

export default function AboutArinJoshiPage() {
  return (
    <main className="page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }} />

      <header className="page-head">
        <nav className="page-nav" aria-label="Main">
          <PageLink href="/">Back to the portfolio</PageLink>
          <div>
            <PageLink href="/resume">Resume</PageLink>
            <PageLink href="/#contact">Contact</PageLink>
          </div>
        </nav>
        <h1 className="page-title">Who is Arin Joshi?</h1>
        <p className="lead">
          Arin Joshi (Arin Kumar Joshi) is a software engineer and forward deployed engineer in {PERSONAL_INFO.location}, with
          3+ years of production experience. Open to remote work and relocation.
        </p>
      </header>

      <article className="page-body">
        <section>
          <Image className="portrait" src="/work/arin.webp" alt="Arin Joshi in a black shirt and jacket" width={664} height={830} priority />
          <div>
            {PERSONAL_INFO.bio.map((paragraph) => (
              <p key={paragraph} className="lead">{paragraph}</p>
            ))}
            <p>
              <a href={PERSONAL_INFO.socials.github} target="_blank" rel="noopener noreferrer">GitHub</a>,{" "}
              <a href={PERSONAL_INFO.socials.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>,{" "}
              <a href={PERSONAL_INFO.socials.leetcode} target="_blank" rel="noopener noreferrer">LeetCode</a> or{" "}
              <a href={PERSONAL_INFO.socials.email}>{PERSONAL_INFO.email}</a>
            </p>
          </div>
        </section>

        <section>
          <h2 className="mid">Experience</h2>
          <div>
            {EXPERIENCE.map((exp) => (
              <div key={exp.id}>
                <h3>{exp.role}, {exp.company}</h3>
                <p className="quiet">{exp.period.replace(" - ", " to ")}, {exp.location}</p>
                <ul>
                  {exp.description.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mid">Products and projects</h2>
          <div>
            {PROJECTS.map((project) => (
              <div key={project.id}>
                <h3>{project.title}</h3>
                <p>{project.solution}</p>
                {project.liveUrl && (
                  <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">Open {project.title}</a>
                )}
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mid">Skills</h2>
          <div>
            {SKILL_GROUPS.map((group) => (
              <div key={group.category}>
                <h3>{group.category}</h3>
                <p>{group.skills.map((s) => s.name).join(", ")}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mid">Education and certificates</h2>
          <div>
            {EDUCATION.map((edu) => (
              <div key={edu.id}>
                <h3>{edu.degree}</h3>
                <p>{edu.institution}, {edu.period.replace(" - ", " to ")}, {edu.score}</p>
              </div>
            ))}
            <p>{CERTIFICATIONS.map((c) => `${c.name} (${c.issuer})`).join(", ")}</p>
          </div>
        </section>

        <section>
          <h2 className="mid">Questions</h2>
          <div>
            {FAQS.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </main>
  );
}
