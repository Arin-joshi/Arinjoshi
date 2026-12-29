"use client";

import { useState, type FormEvent } from "react";
import PageLink from "../site/PageLink";
import { AnimatePresence, motion } from "framer-motion";
import { PERSONAL_INFO } from "@/constants";
import { sendMessage } from "@/lib/send-message";
import { now, stage } from "@/lib/stage";
import { play } from "@/lib/sound";
import { SocialCoins } from "../site/Socials";
import Chapter from "./Chapter";

const TOPICS = ["Full-time role", "Contract work", "Product collaboration", "Something else"];
const { socials, email, phone } = PERSONAL_INFO;

export default function Contact() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.get("botcheck")) return;
    const text = (k: string) => String(data.get(k) ?? "").trim();
    setState("sending");
    const result = await sendMessage({
      name: text("name"),
      email: text("email"),
      subject: text("subject"),
      message: text("message"),
      botcheck: false,
    });
    if (result.ok) {
      stage.sentAt = now();
      play("done", { gain: 0.6, delay: 0.15 });
      form.reset();
      setState("sent");
    } else {
      setError(result.error ?? "");
      setState("failed");
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Chapter id="contact">
      <div className="contact">
        <div className="contact-lead">
          <h2 className="big" data-rise>Your turn</h2>
          <p className="lead">Hiring, or have something to build? Write to me and I&apos;ll reply by email.</p>
          <div className="landing" aria-hidden="true" />
        </div>
        <div className="contact-main">
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="c-name">Your name</label>
              <input id="c-name" name="name" autoComplete="name" required />
            </div>
            <div className="field">
              <label htmlFor="c-email">Your email</label>
              <input id="c-email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="field">
              <label htmlFor="c-topic">Topic</label>
              <select id="c-topic" name="subject" defaultValue={TOPICS[0]}>
                {TOPICS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="c-message">Message</label>
              <textarea id="c-message" name="message" rows={4} required />
            </div>
            <input type="checkbox" name="botcheck" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button className="btn" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send message"}</button>
            <div aria-live="polite">
              <AnimatePresence mode="wait">
                {(state === "sent" || state === "failed") && (
                  <motion.p key={state} className="form-note" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    {state === "sent" ? "Message sent. I'll reply by email." : `Your message wasn't sent. ${error} You can email ${email} instead.`}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </form>
          <ul className="reach">
            <li><button type="button" className="swap" onClick={copy}><span data-hide={copied}>{email}</span><span data-hide={!copied} aria-live="polite">{copied ? "Email copied" : ""}</span></button></li>
            <li><a href={socials.phone}>{phone}</a></li>
          </ul>
        </div>
      </div>
      <div className="follow">
        <h2 className="mid" data-rise>Find me</h2>
        <SocialCoins />
      </div>
      <footer className="foot">
        <p>© 2027 Arin Joshi</p>
        <PageLink href="/about-arin-joshi">Full profile</PageLink>
        <PageLink href="/resume">Resume</PageLink>
      </footer>
    </Chapter>
  );
}
