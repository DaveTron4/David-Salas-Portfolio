import { useEffect, useRef } from "react";
import { jobs, pointsOf, skills } from "./jobs";
import Pills from "./Pills";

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
    panel.current?.scrollTo({ top: 0 });
    if (openJob !== null) heading.current?.focus({ preventScroll: true });
  }, [openJob]);

  const job = openJob === null ? null : jobs[openJob];
  return (
    <aside className={job ? "tower-panel experience-panel is-open" : "tower-panel experience-panel"} ref={panel}>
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
          <Pills key={job.plate} items={job.technologies} label="Skills used here" />
          <ul className="job-points">
            {pointsOf(job).map((point) => (
              <li key={point}>{point}</li>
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
          <h2>Experience</h2>
          <p>Open a locker, or pick a job here, to read what I did there.</p>
          <ol className="timeline">
            {jobs.map(({ plate, company, position, date }, i) => (
              <li key={plate}>
                <button type="button" onClick={() => onOpen(i)}>
                  <time>{date}</time>
                  <strong>{position}</strong>
                  <span>{company}</span>
                </button>
              </li>
            ))}
          </ol>
          <h3>Skills</h3>
          <div className="skill-rows">
            {skills.map(({ group, items }, i) => (
              <div key={group}>
                <h4>{group}</h4>
                <Pills items={items} label={group} reverse={i % 2 === 1} />
              </div>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}
