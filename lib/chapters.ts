export type ChapterId =
  | "intro"
  | "face"
  | "career"
  | "paassly"
  | "laavo"
  | "gyaniastro"
  | "games"
  | "work"
  | "skills"
  | "contact";

export interface Chapter {
  id: ChapterId;
  /** Element id. Older links such as /#experience and /#projects still resolve. */
  anchor: string;
  /** Where this chapter sits inside the 100 ms coin flip. */
  ms: number;
  label: string;
  /** Base tone of the chapter. Its full lighting is `.lit-<id>` in globals.css. */
  bg: string;
  ink: string;
  /** Light sheets slide over the dark studio instead of blending into it. */
  sheet?: boolean;
}

export const CHAPTERS: Chapter[] = [
  { id: "intro", anchor: "about", ms: 0, label: "Intro", bg: "#23050A", ink: "#F6EEE8" },
  { id: "face", anchor: "face", ms: 8, label: "Face value", bg: "#CBC5DE", ink: "#1E1738", sheet: true },
  { id: "career", anchor: "experience", ms: 18, label: "Career", bg: "#0B0C0F", ink: "#F0F1F3" },
  { id: "paassly", anchor: "projects", ms: 32, label: "Paassly", bg: "#1A0E08", ink: "#FFF1DE" },
  { id: "laavo", anchor: "laavo", ms: 45, label: "Laavo", bg: "#04140F", ink: "#EAF5EF" },
  { id: "gyaniastro", anchor: "gyaniastro", ms: 58, label: "Gyani Astro", bg: "#080720", ink: "#F4ECDF" },
  { id: "games", anchor: "games", ms: 71, label: "NKB games", bg: "#050B26", ink: "#EEF2FF" },
  { id: "work", anchor: "work", ms: 81, label: "Client work and tools", bg: "#D9DDE2", ink: "#12161B", sheet: true },
  { id: "skills", anchor: "skills", ms: 91, label: "Skills and education", bg: "#101317", ink: "#EEF0F2" },
  { id: "contact", anchor: "contact", ms: 100, label: "Contact", bg: "#1C0408", ink: "#F6EEE8" },
];

export const chapter = (id: ChapterId) => CHAPTERS.find((c) => c.id === id)!;
