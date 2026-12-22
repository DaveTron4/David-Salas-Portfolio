import data from "../data/experiences.json";
import skillData from "../data/skills.json";

export type PropName = "hardhat" | "laptop" | "phone" | "books" | "board" | "headset" | "monitor" | "cap";

export interface Job {
  /** Text on the locker's name plate. */
  plate: string;
  prop: PropName;
  company: string;
  position: string;
  date: string;
  description: string;
  technologies: string[];
}

/** Name plate and contents of each locker, by company name in experiences.json. */
const LOCKERS: Record<string, { plate: string; prop: PropName }> = {
  "Cummins Enterprises": { plate: "CUMMINS", prop: "hardhat" },
  CodePath: { plate: "CODEPATH", prop: "laptop" },
  "Georgia State University (SensEat Lab)": { plate: "SENSEAT LAB", prop: "phone" },
  "Georgia State University": { plate: "GSU TUTORING", prop: "books" },
  SHPE: { plate: "SHPE", prop: "board" },
  "Elys BMG": { plate: "ELYS BMG", prop: "headset" },
  Freelance: { plate: "FREELANCE", prop: "monitor" },
};

export const jobs: Job[] = [
  ...data.experiences.map((job) => {
    const locker = LOCKERS[job.company];
    if (!locker) throw new Error(`No locker set up for ${job.company}`);
    return { ...job, ...locker };
  }),
  {
    plate: "GEORGIA STATE",
    prop: "cap",
    company: "Georgia State University",
    position: "B.S. in Computer Science",
    date: "Graduated May 2026",
    description: "Graduated with a 3.6 GPA.",
    technologies: ["Computer Science", "GPA 3.6"],
  },
];

export const skills = Object.entries(skillData.skills).map(([group, items]) => ({ group, items }));
