import { cds } from "./cds";
import Pills from "./Pills";

const LISTS = [
  { label: "Speaks", items: ["English", "Spanish"] },
  { label: "Plays", items: ["League of Legends", "Hollow Knight", "Minecraft", "God of War Ragnarök"] },
  { label: "Watches", items: ["One Piece", "Berserk", "Evangelion", "Gintama", "GTO", "Dragon Ball", "JoJo's Bizarre Adventure"] },
  { label: "Listens to", items: cds.filter(({ kind }) => kind === "music").map(({ title }) => title) },
];

export default function AboutPanel() {
  return (
    <aside className="tower-panel about-panel">
      <h2>About me</h2>
      <p>
        I'm a software developer from Venezuela, living in Atlanta. I graduated from Georgia State University in May
        2026 with a bachelor's in computer science.
      </p>
      <p>
        I'm an Application Developer at Cummins Enterprises, where I build applications that solve problems for
        different departments.
      </p>
      <p>
        Before that, I mentored more than 20 students at CodePath and led software development for my university's SHPE
        chapter.
      </p>
      <p>I'm passionate about making apps that solve real-world problems and make people's jobs easier.</p>
      <div className="tower-actions">
        <a className="tower-primary" href="#contact">
          Get in touch
        </a>
      </div>
      <div className="skill-rows">
        {LISTS.map(({ label, items }) => (
          <div key={label}>
            <h3>{label}</h3>
            <Pills items={items} label={label} />
          </div>
        ))}
      </div>
    </aside>
  );
}
