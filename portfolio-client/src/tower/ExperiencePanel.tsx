import { useEffect, useRef } from "react";
import { jobs, skills } from "./jobs";

export default function ExperiencePanel({
  openJob,
  onOpen,
  onClose,
}: {
  openJob: number | null;
  onOpen: (i: number) => void;
  onClose: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (openJob === null) return;
    panel.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [openJob]);

  const job = openJob === null ? null : jobs[openJob];
  return (
    <aside className="tower-panel experience-panel" ref={panel}>
      {job ? (
        <>
          <h2 ref={heading} tabIndex={-1}>
            {job.position}
          </h2>
          <p className="tower-summary">
            {job.company}
            <br />
            {job.date}
          </p>
          <p>{job.description}</p>
          <ul className="tower-tech">
            {job.technologies.map((tech) => (
              <li key={tech}>{tech}</li>
            ))}
          </ul>
          <div className="tower-actions">
            <button type="button" className="tower-primary" onClick={() => onOpen((openJob! + 1) % jobs.length)}>
              Next locker
            </button>
            <button type="button" onClick={onClose}>
              Close locker
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>Open a locker</h2>
          <p>Each one holds a job. The stickers on the door show what I worked with there, plus some things I like.</p>
          <ol className="job-list">
            {jobs.map(({ plate, company, position, date }, i) => (
              <li key={plate}>
                <button type="button" onClick={() => onOpen(i)}>
                  <strong>{position}</strong>
                  <span>{company}</span>
                  <span>{date}</span>
                </button>
              </li>
            ))}
          </ol>
          <h3>Skills</h3>
          <dl className="skill-list">
            {skills.map(({ group, items }) => (
              <div key={group}>
                <dt>{group}</dt>
                <dd>{items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </aside>
  );
}
