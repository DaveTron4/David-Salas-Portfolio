/** Skills as pills drifting past in a loop. They stop under the pointer or while focused. */
export default function Pills({ items, label, reverse = false }: { items: string[]; label: string; reverse?: boolean }) {
  // Few pills are repeated within one lap, so the row is always full
  const copies = Math.ceil(9 / items.length);
  const lap = Array.from({ length: copies }, () => items).flat();
  return (
    <div className="pills" tabIndex={0} role="group" aria-label={label}>
      <div className={reverse ? "pills-track is-reverse" : "pills-track"} style={{ animationDuration: `${lap.length * 3.4}s` }}>
        {[0, 1].map((half) => (
          <ul key={half} aria-hidden={half === 1 || undefined}>
            {lap.map((item, i) => (
              <li key={i} aria-hidden={i >= items.length || undefined} className={i >= items.length || half ? "pill is-copy" : "pill"}>
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
