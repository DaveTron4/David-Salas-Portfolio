import { email, EMAIL, github, linkedin, resume } from "./links";

export type Copied = "no" | "yes" | "failed";

export default function ContactPanel({ copied, onCopy }: { copied: Copied; onCopy: () => void }) {
  return (
    <aside className="tower-panel contact-panel">
      <h2>Say hello</h2>
      <p>Email me, or tap the phone on the desk to copy my address.</p>
      <p className="contact-email">{EMAIL}</p>
      <div className="tower-actions">
        <a className="tower-primary" href={email.href}>
          Email me
        </a>
        <button type="button" onClick={onCopy}>
          {copied === "yes" ? "Copied" : "Copy address"}
        </button>
      </div>
      {/* Always present, so screen readers announce the change */}
      <p className={copied === "failed" ? "contact-status" : "visually-hidden"} role="status">
        {copied === "yes" && "Address copied"}
        {copied === "failed" && "Your browser blocked copying. Select the address above instead."}
      </p>
      <h3>Elsewhere</h3>
      <ul className="contact-links">
        {[linkedin, github, resume].map(({ label, href }) => (
          <li key={label}>
            <a href={href} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          </li>
        ))}
      </ul>
      <p className="contact-end">
        <a href="#about">More about me</a>
        <a href="#top">Back to the start</a>
      </p>
    </aside>
  );
}
