# Portfolio: how it is built (local notes, never commit)
Concept: the page is one coin flip in slow motion, scroll = 0 to 100 ms. 10 chapters in `lib/chapters.ts`.
- Layers back to front: `.studio` (Backdrop) → `.wall` lettering → WebGL `.stage` → `.pin`/`.flow` → HUD. Chapters must not create a stacking context.
- `components/scene/`: engine.ts (three.js loop, coin first, rest compiled in the background), coin, card (Laavo), city (Paassly), orrery (Gyani Astro), Stage.tsx.
- `components/chapters/`: one file per section. `components/site/`: Site (GSAP scroll), Hud, WarmUp, PageLink (page transitions), Backdrop, CaseStudy.
- WarmUp paints near-invisible samples while loading so Chrome compiles its shaders early. New CSS effects can cause a one-off freeze: add a sample there. It holds a clone of the header, so tests must not click `.warm` nodes.
- Sound: `lib/sound.ts`, off by default, `public/work/sounds.mp3` (CC0: BigSoundBank, Kenney).
- `public/work/studio.bin` = pre-baked reflections. `resume-1/2.webp` = pictures of the PDF, export again when the PDF changes.
- `next.config.mjs`: pages always revalidate, `_next/static` left to Next (kept for good).
- ResumePaperSheet.tsx is unused since the resume page became PDF only.
- No lint script, no tests.
