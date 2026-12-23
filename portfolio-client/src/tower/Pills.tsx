/** Skills as a wrapping row of pills. */
export default function Pills({ items, label }: { items: string[]; label: string }) {
  return (
    <ul className="pills" aria-label={label}>
      {items.map((item) => (
        <li key={item} className="pill">
          {item}
        </li>
      ))}
    </ul>
  );
}
