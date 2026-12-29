import { CERTIFICATIONS, EDUCATION } from "@/constants";
import Chapter from "./Chapter";

/** Grouped the way the resume groups them. */
const STACK: [string, string][] = [
  ["Interfaces", "React, Next.js, TypeScript, Tailwind CSS, Redux Toolkit, Framer Motion"],
  ["Servers", "Node.js, Express, Laravel, PHP, Python, Java, REST, GraphQL"],
  ["Real time", "WebSockets, Socket.io, webhooks, event-driven state"],
  ["Data", "PostgreSQL, PostGIS, MySQL, MongoDB, Redis, Supabase, Firebase"],
  ["Cloud", "AWS, Docker, Vercel, CI/CD"],
  ["AI", "Claude, Gemini and Groq APIs, prompt design, agentic coding with Cursor"],
];

export default function Skills() {
  return (
    <Chapter id="skills">
      <div className="macro" aria-hidden="true" />
      <h2 className="big" data-rise>What I work with</h2>
      <dl className="stack">
        {STACK.map(([group, names]) => (
          <div key={group}>
            <dt>{group}</dt>
            <dd>{names}</dd>
          </div>
        ))}
      </dl>
      <p className="lead dsa">
        I&apos;ve also solved 300+ data structures and algorithms problems on LeetCode, GeeksforGeeks and HackerRank.
      </p>
      <div id="education" className="learning">
        <div>
          <h2 className="mid">Education</h2>
          <h3>{EDUCATION[0].degree.replace("Bachelor of Technology in", "B.Tech,")}</h3>
          <p>{EDUCATION[0].institution}</p>
          <p>{EDUCATION[0].period.replace(" - ", " to ")}, {EDUCATION[0].score}</p>
        </div>
        <div>
          <h2 className="mid">Certificates</h2>
          <ul>
            {CERTIFICATIONS.map((c) => (
              <li key={c.id}>{c.name}<span>{c.issuer}, {c.year}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </Chapter>
  );
}
