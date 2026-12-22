import projects from "../data/projects.json";

export type Pattern = "sun" | "burst" | "boomerang" | "stripes" | "checker" | "orbs";

interface CdBase {
  id: string;
  /** Short text printed on the spine and shown on the player's LCD. */
  spine: string;
  title: string;
  /** Background, foreground, accent. */
  colors: [string, string, string];
  pattern: Pattern;
}

export interface ProjectCd extends CdBase {
  kind: "project";
  summary: string;
  description: string;
  technologies: string[];
  image?: string;
  liveUrl?: string;
  githubUrl: string;
}

export interface MusicCd extends CdBase {
  kind: "music";
  /** Left out until a song has been picked for this artist. */
  track?: string;
}

export type Cd = ProjectCd | MusicCd;

const project = (
  id: string,
  spine: string,
  colors: CdBase["colors"],
  pattern: Pattern,
): ProjectCd => {
  const p = projects.find((item) => item.id === id);
  if (!p) throw new Error(`No project with id ${id} in projects.json`);
  return {
    kind: "project",
    id: `project-${id}`,
    spine,
    title: p.title,
    colors,
    pattern,
    summary: p.shortDesc,
    description: p.longDesc,
    technologies: p.technologies,
    image: p.image || undefined,
    liveUrl: p.liveUrl || undefined,
    githubUrl: p.githubUrl,
  };
};

const music = (
  artist: string,
  colors: CdBase["colors"],
  pattern: Pattern,
  track?: string,
): MusicCd => ({
  kind: "music",
  id: `music-${artist}`,
  spine: artist.toUpperCase(),
  title: artist,
  colors,
  pattern,
  track,
});

/** Top to bottom. Projects sit in the middle, at eye level. */
export const cds: Cd[] = [
  music("Korn", ["#1d1b1c", "#ece4d6", "#b3472f"], "burst", "Twisted Transistor"),
  music("Deftones", ["#e6dfd0", "#2a2422", "#c98a7d"], "orbs", "Be Quiet and Drive (Far Away)"),
  music("Loathe", ["#38424c", "#dbe4ea", "#7f95a3"], "stripes"),
  music("Tame Impala", ["#5b3778", "#ffd9a0", "#e5693c"], "sun"),
  project("1", "ATARLINE", ["#d6402b", "#fff6e2", "#f0b53c"], "boomerang"),
  {
    kind: "project",
    id: "project-counterstack",
    spine: "COUNTERSTACK",
    title: "Counterstack",
    colors: ["#1f8581", "#fff6e2", "#f0b53c"],
    pattern: "checker",
    summary: "Cybersecurity simulation. 1st place, Best Feature at Hacklanta 2026.",
    description:
      "Built with a 4-person team. I developed REST APIs, JWT authentication, PostgreSQL schemas, and a Gemini API endpoint that analyzes simulation results and generates feedback for the user.",
    technologies: ["React", "TypeScript", "Node.js", "Express.js", "PostgreSQL", "Gemini API"],
    githubUrl: "https://github.com/lui-gi/Counterstack",
  },
  project("2", "LAZYBONES", ["#e2a42b", "#33200f", "#d6402b"], "sun"),
  project("4", "ROOM TO GROW", ["#6d7932", "#fff6e2", "#e2a42b"], "orbs"),
  project("3", "CHECKINAPP", ["#2f5da8", "#fff6e2", "#ef8a3c"], "stripes"),
  project("5", "AR STROKE REHAB", ["#ee8237", "#33200f", "#1f8581"], "burst"),
  music("Sleep Token", ["#121216", "#c9a45a", "#5c4a27"], "boomerang"),
  music("The Smiths", ["#7c9884", "#fbf6ea", "#38493d"], "stripes"),
  music("Sports", ["#d96f8f", "#fff6e2", "#f3c14b"], "checker"),
  music("The Marías", ["#8a1f2c", "#ffe7db", "#d9683f"], "sun", "Sienna"),
];
