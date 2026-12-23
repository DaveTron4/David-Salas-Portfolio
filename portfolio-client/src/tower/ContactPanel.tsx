import { useEffect, useState } from "react";
import { email, EMAIL, github, linkedin, resume } from "./links";

/** How long the button says that the address was copied. */
const COPIED_MS = 5000;

export default function ContactPanel() {
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");
  useEffect(() => {
    if (copied === "no") return;
    const timer = window.setTimeout(() => setCopied("no"), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const copy = () =>
    Promise.resolve(navigator.clipboard?.writeText(EMAIL) ?? Promise.reject()).then(
      () => setCopied("yes"),
      () => setCopied("failed"),
    );
  return (
    <aside className="tower-panel contact-panel">
      <h2>Say hello</h2>
      <p>Have a problem an app could solve, or an album I should hear? Send me an email.</p>
      <p className="contact-email">{EMAIL}</p>
      <div className="tower-actions">
        <a className="tower-primary" href={email.href}>
          Email me
        </a>
        <button type="button" onClick={copy}>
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
