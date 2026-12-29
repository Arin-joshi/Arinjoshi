import type { Metadata } from "next";
import Image from "next/image";
import PageLink from "@/components/site/PageLink";
import { SocialGlyphs } from "@/components/site/Socials";
import { CERTIFICATIONS, EDUCATION, PERSONAL_INFO, PROJECTS, SKILL_GROUPS } from "@/constants";
import { SOCIALS } from "@/lib/social";
import css from "./about.module.css";

const SITE = "https://arinjoshi.vercel.app";
const PAGE_URL = `${SITE}/about-arin-joshi`;
const PERSON = `${SITE}/#person`;
/** Change this whenever the text of the page changes. The sitemap has the same date. */
const UPDATED = "2026-12-29";

const TITLE = "Who is Arin Joshi? Software Engineer in Ahmedabad, India";
const DESCRIPTION =
  "Arin Joshi is a software engineer in Ahmedabad, India, with 3+ years in React, Next.js, TypeScript, Node.js and Laravel. Career, products, skills and contact.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "Arin Joshi",
    "Arin Kumar Joshi",
    "Arin Joshi software engineer",
    "Arin Joshi Ahmedabad",
    "software engineer Ahmedabad",
    "forward deployed engineer India",
    "full-stack engineer React Next.js TypeScript",
    "Paassly",
    "Laavo",
    "Gyani Astro",
  ],
  alternates: { canonical: PAGE_URL },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 },
  },
  openGraph: {
    type: "profile",
    firstName: "Arin",
    lastName: "Joshi",
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "Arin Joshi Portfolio",
    locale: "en_US",
    images: [{ url: "/work/share.jpg", width: 1200, height: 630, alt: "Arin Joshi in wide lettering behind a gold and silver coin" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/work/share.jpg"] },
};

const FACTS = [
  ["Lives in", PERSONAL_INFO.location],
  ["Works as", "Software engineer and forward deployed engineer"],
  ["Experience", "3+ years in production"],
  ["Mainly uses", "React, Next.js, TypeScript, Node.js, Laravel"],
  ["Studied", "B.Tech in Computer Science, Jaipur"],
  ["Open to", "Full-time roles, remote or with relocation. Can start right away"],
];

const live = (id: string) => PROJECTS.find((p) => p.id === id)?.liveUrl;
const Out = ({ href, children }: { href?: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);

const ROAD = [
  {
    years: "17–20",
    title: "School in Raniwara and Jodhpur",
    where: "2017 to 2020, Rajasthan",
    text: <>Class X at KPS School in Raniwara, then Class XII in science and maths at Vidhya Valley in Jodhpur.</>,
  },
  {
    years: "20–24",
    title: "Computer science in Jaipur",
    where: "2020 to 2024, Global Institute of Technology",
    text: <>A B.Tech in Computer Science and Engineering: algorithms, databases and object-oriented software. I also led project teams that built full-stack web apps.</>,
  },
  {
    years: "2023",
    title: "React.js intern at Celebal Technologies",
    where: "May to July 2023, Jaipur",
    text: <>I built 10+ reusable, accessible React components and took part in code reviews with senior engineers.</>,
  },
  {
    years: "23–26",
    title: "Frontend and full-stack engineer at NKB PlayTech",
    where: "September 2023 to January 2026, Jaipur",
    text: <>I worked on 8+ live multiplayer games. With 1,000+ players in a room, a round update had to reach everyone in under 150 ms at p95. I also cut unnecessary re-renders by about 40%.</>,
  },
  {
    years: "2026",
    title: "Software engineer at Aipxperts",
    where: "February to September 2026, Ahmedabad",
    text: (
      <>
        I built features for <Out href={live("proj-education-walkthrough")}>Education Walkthrough</Out>, used in 3,500+ schools, and
        for <Out href="https://legiit.com/">Legiit</Out>, a U.S. freelance marketplace. I moved 10+ legacy PHP pages to React and
        connected 12+ outside services, from payments to AI.
      </>
    ),
  },
  {
    years: "Next",
    title: "Maybe your team",
    where: "Available now",
    text: <>I&apos;m looking for a full-time role as a software engineer or forward deployed engineer, on site or remote.</>,
  },
];

const TOOLS = [
  ["proj-jsx-to-tsx", "HTML to JSX / TSX converter", "Paste HTML, get a clean React component."],
  ["proj-spine-viewer", "Spine 2D animation viewer", "Preview Spine animations without opening a game engine."],
  ["proj-qr-matrix", "QR code generator", "QR codes with no sign-up and no ads."],
  ["proj-resume-maker", "Resume maker", "Write a resume with a live PDF preview."],
  ["proj-company-website", "Kotibox company site", "A React and Node.js site for a software company."],
];

const SKILL_NAMES: Record<string, string> = {
  "Frontend & Architecture": "Screens",
  "Backend & Real-Time Protocols": "Servers and real time",
  "AI Engineering, LLMs & Tooling": "AI",
  "Databases & Cloud Infrastructure": "Data and cloud",
  "System Design & Engineering Rigor": "Ways of working",
};

const FAQS = [
  {
    q: "Who is Arin Joshi?",
    a: "Arin Joshi, also known as Arin Kumar Joshi, is a software engineer in Ahmedabad, India, with 3+ years of production experience in React, Next.js, TypeScript, Node.js and Laravel.",
  },
  {
    q: "Where has Arin Joshi worked?",
    a: "At Aipxperts in Ahmedabad (February to September 2026), on Education Walkthrough, used in 3,500+ schools, and on the Legiit marketplace. Before that at NKB PlayTech in Jaipur (September 2023 to January 2026), on 8+ live multiplayer games, and as a React.js intern at Celebal Technologies (May to July 2023).",
  },
  {
    q: "What has Arin Joshi built?",
    a: "Three products: Paassly, a live map of street vendors; Laavo, a QR loyalty card for shops and cafes; and Gyani Astro, a Vedic astrology platform. Also several smaller tools, including an HTML to JSX converter and a Spine 2D animation viewer.",
  },
  {
    q: "Which technologies does Arin Joshi use?",
    a: "React, Next.js, TypeScript and Tailwind CSS for screens. Node.js, Express, WebSockets, Python, Java and PHP with Laravel on the server. PostgreSQL, Supabase, MySQL, MongoDB and AWS for data and hosting. Claude, Cursor and the Gemini API for AI work.",
  },
  {
    q: "Is Arin Joshi available for a new role?",
    a: "Yes. Arin is looking for a full-time role as a software engineer, forward deployed engineer or full-stack engineer, in India, remote or with relocation, and can start right away.",
  },
  {
    q: "How can I contact Arin Joshi?",
    a: `By email at ${PERSONAL_INFO.email}, by phone or WhatsApp at ${PERSONAL_INFO.phone.replace(" ", "\u00a0")}, or on LinkedIn.`,
  },
];

const product = (id: string, name: string, description: string, category: string, url?: string) => ({
  "@type": "WebApplication",
  "@id": `${SITE}/#${id}`,
  name,
  description,
  applicationCategory: category,
  operatingSystem: "Any",
  creator: { "@id": PERSON },
  ...(url && { url }),
});

const SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      "@id": PAGE_URL,
      url: PAGE_URL,
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: "en",
      dateModified: UPDATED,
      isPartOf: { "@type": "WebSite", "@id": `${SITE}/#website`, name: "Arin Joshi Portfolio", url: `${SITE}/` },
      breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
      primaryImageOfPage: { "@type": "ImageObject", url: `${SITE}/work/arin-coin.webp`, caption: "Portrait of Arin Joshi on a gold coin" },
      mainEntity: { "@id": PERSON },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Arin Joshi", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Who is Arin Joshi?", item: PAGE_URL },
      ],
    },
    {
      "@type": "Person",
      "@id": PERSON,
      name: "Arin Joshi",
      alternateName: "Arin Kumar Joshi",
      givenName: "Arin",
      familyName: "Joshi",
      url: `${SITE}/`,
      mainEntityOfPage: { "@id": PAGE_URL },
      image: `${SITE}/profile.png`,
      email: PERSONAL_INFO.email,
      telephone: PERSONAL_INFO.phone,
      jobTitle: ["Software Engineer", "Forward Deployed Engineer", "Full-Stack Engineer"],
      description: DESCRIPTION,
      address: { "@type": "PostalAddress", addressLocality: "Ahmedabad", addressRegion: "Gujarat", addressCountry: "IN" },
      sameAs: SOCIALS.filter((s) => s.id !== "whatsapp").map((s) => s.href),
      alumniOf: { "@type": "CollegeOrUniversity", name: "Global Institute of Technology, Jaipur" },
      hasCredential: CERTIFICATIONS.map((c) => ({
        "@type": "EducationalOccupationalCredential",
        name: c.name,
        credentialCategory: "certificate",
        recognizedBy: { "@type": "Organization", name: c.issuer },
      })),
      knowsAbout: ["React", "Next.js", "TypeScript", "Node.js", "WebSockets", "Laravel", "PostgreSQL", "MySQL", "MongoDB", "AWS", "Real-time systems", "System design", "Data structures and algorithms", "Large language models"],
    },
    product("paassly", "Paassly", "A live map where street vendors show they are open and people nearby walk over.", "ShoppingApplication", live("proj-paassly")),
    product("laavo", "Laavo", "A loyalty card for shops and cafes behind a QR code at the counter.", "BusinessApplication"),
    product("gyaniastro", "Gyani Astro", "Vedic charts worked out from the real positions of the planets.", "LifestyleApplication", live("proj-gyaniastro")),
    {
      "@type": "FAQPage",
      "@id": `${PAGE_URL}#questions`,
      mainEntity: FAQS.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};

/** Everything about Arin on one page, for people and for search engines. It stands still on purpose. */
export default function AboutArinJoshiPage() {
  return (
    <main className={`page ${css.about}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA) }} />

      <header className={css.hero}>
        <nav className="page-nav" aria-label="Main">
          <PageLink href="/">Back to the portfolio</PageLink>
          <div>
            <PageLink href="/resume">Resume</PageLink>
            <PageLink href="/#contact">Contact</PageLink>
          </div>
        </nav>
        <div className={css.intro}>
          <div>
            <h1 className={css.title}>Who is Arin Joshi?</h1>
            <p className="lead">
              I&apos;m Arin Joshi, a software engineer in Ahmedabad, India. For 3+ years I&apos;ve built both sides of web
              products: the screens people touch in React and TypeScript, and the services behind them in Node.js and Laravel.
            </p>
            <div className={`actions ${css.actions}`}>
              <PageLink className="btn" href="/resume">See my resume</PageLink>
              <PageLink className="btn btn-quiet" href="/#contact">Get in touch</PageLink>
            </div>
          </div>
          <Image className={css.coin} src="/work/arin-coin.webp" alt="Portrait of Arin Joshi, software engineer, on a gold coin" width={952} height={960} preload />
        </div>
      </header>

      <section className={css.facts} aria-label="Arin Joshi at a glance">
        <dl>
          {FACTS.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={css.part} aria-labelledby="road">
        <div className={css.opening}>
          <h2 id="road">The road so far</h2>
          <p className="lead">From a school in Raniwara to software used in 3,500+ schools.</p>
        </div>
        <ol className={css.road}>
          {ROAD.map((stop) => (
            <li key={stop.title}>
              <span className={css.years} aria-hidden="true">{stop.years}</span>
              <div>
                <h3>{stop.title}</h3>
                <p className="quiet">{stop.where}</p>
              </div>
              <p>{stop.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={css.part} aria-labelledby="products">
        <div className={css.opening}>
          <h2 id="products">Three products of my own</h2>
          <p className="lead">I designed, built and launched each of them.</p>
        </div>
        <div className={css.products}>
          <article className={`${css.product} ${css.wide} lit-paassly`}>
            <div>
              <h3>Paassly</h3>
              <p>Street vendors are missing from most maps. With Paassly, a chai stall goes live, and people nearby can see it&apos;s open and walk over.</p>
              <p className={css.made}>Next.js, PostgreSQL with PostGIS, Redis, Razorpay</p>
              <a className="btn" href={live("proj-paassly")} target="_blank" rel="noopener noreferrer">Open Paassly</a>
            </div>
            <Image src="/work/paassly.webp" alt="Paassly home page: a street market at dusk with the words Whatever you need, just nearby" width={1600} height={1000} />
          </article>
          <article className={`${css.product} lit-laavo`}>
            <div className={css.card} aria-hidden="true">
              <b>Laavo</b>
              <span>Ten stamps, one free chai</span>
              <ul>
                {Array.from({ length: 10 }, (_, i) => (
                  <li key={i}>{i < 7 ? "AJ" : i + 1}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Laavo</h3>
              <p>Paper loyalty cards get lost. Laavo puts the card behind a QR code at the counter: scan it, collect stamps in the browser, skip the app.</p>
              <p className={css.made}>Next.js, TypeScript, Tailwind CSS</p>
            </div>
          </article>
          <article className={`${css.product} lit-gyaniastro`}>
            <Image src="/work/gyani.webp" alt="Gyani Astro home page with horoscope, panchang, kundali and numerology" width={1600} height={1000} />
            <div>
              <h3>Gyani Astro</h3>
              <p>It works out where the planets really were, in code, then draws your Vedic chart. AI only explains the result.</p>
              <p className={css.made}>Next.js, Supabase, astronomy-engine, Gemini</p>
              <a className="btn" href={live("proj-gyaniastro")} target="_blank" rel="noopener noreferrer">Open Gyani Astro</a>
            </div>
          </article>
        </div>
        <h3 className={css.sub}>And some smaller things</h3>
        <ul className={css.tools}>
          {TOOLS.map(([id, name, line]) => (
            <li key={id}>
              <strong>{live(id) ? <Out href={live(id)}>{name}</Out> : name}</strong>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${css.skills} lit-career`} aria-labelledby="skills">
        <h2 id="skills">What I work with</h2>
        <dl>
          {SKILL_GROUPS.map((group) => (
            <div key={group.category}>
              <dt>{SKILL_NAMES[group.category] ?? group.category}</dt>
              <dd>{group.skills.map((s) => s.name).join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`${css.part} ${css.study}`} aria-labelledby="education">
        <h2 id="education">Education and certificates</h2>
        <div className={css.halves}>
          <ul>
            {EDUCATION.map((edu) => (
              <li key={edu.id}>
                <h3>{edu.degree}</h3>
                <p className="quiet">{edu.institution}, {edu.period.replace(" - ", " to ")}, {edu.score}</p>
              </li>
            ))}
          </ul>
          <ul>
            {CERTIFICATIONS.map((c) => (
              <li key={c.id}>
                <h3>{c.name}</h3>
                <p className="quiet">{c.issuer}, {c.year}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={css.part} aria-labelledby="questions">
        <h2 id="questions">Common questions</h2>
        <div className={css.questions}>
          {FAQS.map(({ q, a }) => (
            <div key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className={css.end}>
        <div>
          <h2>Hiring, or have something to build?</h2>
          <p className="lead">
            Write to <a href={PERSONAL_INFO.socials.email}>{PERSONAL_INFO.email}</a> or
            call <a href={PERSONAL_INFO.socials.phone}>{PERSONAL_INFO.phone}</a>.
          </p>
          <SocialGlyphs className="glyphs-large" />
          <p className={css.updated}>
            <PageLink href="/">Portfolio</PageLink> <PageLink href="/resume">Resume</PageLink>{" "}
            <span>Updated <time dateTime={UPDATED}>29 December 2026</time></span>
          </p>
        </div>
        <Image src="/work/coin.webp" alt="" width={800} height={972} />
      </footer>
    </main>
  );
}
