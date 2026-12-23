import { useState } from "react";
import { github, linkedin, resume } from "./links";
import { isMuted, setMuted, sfx } from "./sfx";
import { SECTIONS } from "./useScroller";

const LABELS = { work: "Work", experience: "Experience", about: "About", contact: "Contact" };

/** Turns the room's sound effects on and off. Music has its own buttons. */
function SoundSwitch() {
  const [on, setOn] = useState(!isMuted());
  return (
    <button
      type="button"
      className="sound-switch"
      aria-pressed={on}
      aria-label="Sound effects"
      title={on ? "Turn sound effects off" : "Turn sound effects on"}
      onClick={() => {
        setMuted(on);
        setOn(!on);
        if (!on) sfx.button();
      }}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
        <path d={on ? "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" : "m16 9.5 5 5m0-5-5 5"} />
      </svg>
    </button>
  );
}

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
      <SoundSwitch />
    </nav>
  );
}
