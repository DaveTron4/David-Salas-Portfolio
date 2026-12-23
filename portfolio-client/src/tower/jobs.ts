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

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Months since year 0 of the first date in the text, for sorting. */
function started(date: string) {
  const [, month, year] = date.match(/([A-Z][a-z]{2})\w* (\d{4})/) ?? [];
  if (!year) throw new Error(`Can't read the date "${date}"`);
  return Number(year) * 12 + MONTHS.indexOf(month);
}
/** False puts the oldest first. Lockers and the list beside them follow the same order. */
const NEWEST_FIRST = true;

export const jobs: Job[] = [
  ...data.experiences.map((job) => {
    const locker = LOCKERS[job.company];
    if (!locker) throw new Error(`No locker set up for ${job.company}`);
    return { ...job, ...locker };
  }),
  {
    plate: "GEORGIA STATE",
    prop: "cap" as const,
    company: "Georgia State University",
    position: "B.S. in Computer Science",
    date: "Graduated May 2026",
    description: "Graduated with a 3.6 GPA.",
    technologies: ["Computer Science", "GPA 3.6"],
  },
].sort((a, b) => (started(b.date) - started(a.date)) * (NEWEST_FIRST ? 1 : -1));

/** Splits a description into its sentences. */
export const pointsOf = ({ description }: Job) => description.split(/(?<=[.!?])\s+(?=[A-Z])/);

export const skills = Object.entries(skillData.skills).map(([group, items]) => ({ group, items }));
