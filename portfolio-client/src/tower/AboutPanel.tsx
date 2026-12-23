import { cds } from "./cds";

const bands = cds.filter(({ kind }) => kind === "music").map(({ title }) => title);

const FACTS = [
  ["Studied", "B.S. in Computer Science, Georgia State University, 2026"],
  ["Speaks", "English and Spanish"],
  ["Plays", "League of Legends, Hollow Knight, Minecraft, God of War Ragnarök"],
  ["Watches", "One Piece, Berserk, Evangelion, Gintama, GTO, Dragon Ball, JoJo's Bizarre Adventure"],
  ["Listens to", bands.join(", ")],
];

export default function AboutPanel() {
  return (
    <aside className="tower-panel about-panel">
      <h2>About me</h2>
      <p>I'm a software engineer from Venezuela, living in Atlanta. I like building the whole thing, from the database to the buttons.</p>
      <p>
        I work as an Application Developer at Cummins, where I build Power Apps used across 45 jobsites and automate
        onboarding.
      </p>
      <p>
        Before that I mentored more than 20 students as a CodePath Tech Fellow and led software development for my
        university's SHPE chapter.
      </p>
      <div className="tower-actions">
        <a className="tower-primary" href="#contact">
          Get in touch
        </a>
      </div>
      <dl className="skill-list">
        {FACTS.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}
