import projects from "../data/projects.json";

export type Pattern = "halftone" | "rings" | "bars" | "grid" | "letter" | "scan";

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
  track: string;
  /** The number after "?i=" in the song's Apple Music link. */
  appleId: number;
  /** Cover on Apple's server, for songs without one in public/tower/covers. */
  artwork?: string;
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
  track: string,
  appleId: number,
  artwork?: string,
): MusicCd => ({
  kind: "music",
  id: `music-${artist}`,
  spine: artist.toUpperCase(),
  title: artist,
  colors,
  pattern,
  track,
  appleId,
  artwork,
});

/** Top to bottom in the tower, and in the lists beside it: projects, which carry the color, then music. */
export const cds: Cd[] = [
  project("1", "ATARLINE", ["#d9481c", "#fff7ef", "#17171a"], "letter"),
  {
    kind: "project",
    id: "project-counterstack",
    spine: "COUNTERSTACK",
    title: "Counterstack",
    colors: ["#1c46c2", "#f4f6ff", "#0e1f57"],
    pattern: "grid",
    summary: "Cybersecurity simulation. 1st place, Best Feature at Hacklanta 2026.",
    description:
      "Built with a 4-person team. I developed REST APIs, JWT authentication, PostgreSQL schemas, and a Gemini API endpoint that analyzes simulation results and generates feedback for the user.",
    technologies: ["React", "TypeScript", "Node.js", "Express.js", "PostgreSQL", "Gemini API"],
    githubUrl: "https://github.com/lui-gi/Counterstack",
  },
  project("2", "LAZYBONES", ["#efb310", "#17171a", "#17171a"], "bars"),
  project("4", "ROOM TO GROW", ["#256b45", "#f3f7f2", "#9ed0a9"], "rings"),
  project("3", "CHECKINAPP", ["#f1efea", "#17171a", "#d9481c"], "grid"),
  project("5", "AR STROKE REHAB", ["#b3122a", "#fff3f1", "#3d0710"], "halftone"),
  music("Korn", ["#17171a", "#e9e7e2", "#8a8a8c"], "scan", "Twisted Transistor", 1594715385),
  music("Deftones", ["#d8d5ce", "#1b1b1d", "#8f8b84"], "rings", "Entombed", 567302382,
    "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/0f/b0/5a/0fb05adc-3847-4e07-3fe7-3cf9eb898e4d/093624946793.jpg/600x600bb.jpg"),
  music("Loathe", ["#3a3e43", "#e4e6e8", "#7d848b"], "halftone", "Is It Really You?", 1487438791),
  music("Tame Impala", ["#ebe9e4", "#1b1b1d", "#a9a59d"], "rings", "The Less I Know the Better", 1440838488),
  music("Sleep Token", ["#0f0f11", "#d6d2c8", "#55524b"], "letter", "The Summoning", 1669568232),
  music("The Smiths", ["#8a918d", "#121414", "#3f4542"], "halftone", "There Is a Light That Never Goes Out", 800157892),
  music("Sports", ["#efede8", "#1b1b1d", "#9a968e"], "bars", "You Are the Right One", 1530670132),
  music("The Marías", ["#2b2022", "#efe5e1", "#7a5c5c"], "scan", "Sienna", 1733731168),
];
