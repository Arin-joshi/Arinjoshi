import PageLink from "../site/PageLink";
import { SocialGlyphs } from "../site/Socials";
import Chapter from "./Chapter";

/** The coin turns over and its other side is the portrait, first engraved, then the photograph. */
export default function Face() {
  return (
    <Chapter
      id="face"
      length={2.25}
      ready={0.56}
      wall={
        <>
          <div className="guilloche" aria-hidden="true" />
          <h2 className="word word-two" data-letters><span>Face</span> <span>value</span></h2>
        </>
      }
    >
      <div className="copy copy-low">
        <p className="lead">
          I&apos;m Arin Joshi. For 3+ years I&apos;ve built both sides of the product: the screens people touch in React and
          TypeScript, and the services behind them in Node.js and Laravel.
        </p>
        <div className="actions">
          <PageLink className="btn" href="/about-arin-joshi">Full profile</PageLink>
          <SocialGlyphs ids={["linkedin", "instagram", "youtube"]} className="glyphs-large" />
        </div>
      </div>
      {/* Shown only when the 3D coin cannot be. */}
      <img className="face-still" src="/work/portrait.webp" alt="Portrait of Arin Joshi" width={900} height={900} loading="lazy" />
    </Chapter>
  );
}
