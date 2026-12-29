import { SOCIALS } from "@/lib/social";

/** Plain glyphs, for tight spaces such as the header. */
export function SocialGlyphs({ ids, className = "" }: { ids?: string[]; className?: string }) {
  return (
    <ul className={`glyphs ${className}`}>
      {SOCIALS.filter((s) => !ids || ids.includes(s.id)).map((s) => (
        <li key={s.id}>
          <a href={s.href} target="_blank" rel="noopener noreferrer me" aria-label={s.name} title={s.name}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.path} /></svg>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Struck enamel coins that turn over when you point at them. */
export function SocialCoins() {
  return (
    <ul className="medals">
      {SOCIALS.map((s) => (
        <li key={s.id}>
          <a href={s.href} target="_blank" rel="noopener noreferrer me">
            <span className="medal" aria-hidden="true">
              <span className="medal-turn">
                <img src={`/work/social/${s.id}.webp`} alt="" width={320} height={320} loading="lazy" />
                <img src="/work/social/back.webp" alt="" width={320} height={320} loading="lazy" />
              </span>
            </span>
            <strong>{s.name}</strong>
            <span className="medal-handle">{s.handle}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
