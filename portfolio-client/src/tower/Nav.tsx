import { github, linkedin, resume } from "./links";
import { SECTIONS } from "./useScroller";

const LABELS = { work: "Work", experience: "Experience", about: "About", contact: "Contact" };

/** Links to the sections, always at the top. */
export default function Nav({ section }: { section: number }) {
  return (
    <nav className={section ? "site-nav is-solid" : "site-nav"} aria-label="Main">
      <a className="brand" href="#top" aria-label="David Salas, back to the start">
        David Salas
      </a>
      <ul>
        {Object.entries(LABELS).map(([id, label]) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={SECTIONS[section] === id ? "true" : undefined}>
              {label}
            </a>
          </li>
        ))}
      </ul>
      <ul className="elsewhere">
        {[github, linkedin, resume].map(({ label, href }) => (
          <li key={label}>
            <a href={href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
