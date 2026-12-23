/** Placeholder screen that covers the page until the room is drawn. */
export default function Loader({ done }: { done: boolean }) {
  return (
    <div className={done ? "loader is-done" : "loader"} role="status">
      <i aria-hidden="true" />
      {!done && "Loading the room"}
    </div>
  );
}
