import CoinWait from "../site/CoinWait";
import PageLink from "../site/PageLink";
import { SocialGlyphs } from "../site/Socials";
import Chapter from "./Chapter";

export default function Intro() {
  return (
    <Chapter
      id="intro"
      length={2.1}
      wall={
        <h1 className="name" aria-label="Arin Joshi, software engineer">
          <span data-letters>Arin</span>
          <span data-letters>Joshi</span>
        </h1>
      }
    >
      <div className="intro-copy" data-leave>
        <CoinWait />
        <p className="lead">
          A tenth of a second. That&apos;s how long software has before you notice the wait. I&apos;m a software engineer in
          Ahmedabad, and I build for that limit. I&apos;m open to full-time roles and can start right away.
        </p>
        <div className="intro-side">
          <div className="actions">
            <PageLink className="btn" href="/resume">See my resume</PageLink>
            <a className="btn btn-quiet" href="#contact" data-goto="contact">Get in touch</a>
          </div>
          <SocialGlyphs className="glyphs-large" />
        </div>
      </div>
      <p className="hint" aria-hidden="true">Grab the coin and throw it</p>
    </Chapter>
  );
}
