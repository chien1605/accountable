// A name always gets the same colour: one of the classes tint-1 to tint-5 in app.css.
// Raspberry is left out because it means an alert.
const TINTS = 5;

function tint(name: string): string {
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return `tint-${(hash % TINTS) + 1}`;
}

function initials(name: string): string {
  const words = name.replace(/ and /, " ").split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

/** Initials in a circle for a person, in a square for an organization. */
export function Avatar({ name, size = 28, square }: { name: string; size?: number; square?: boolean }) {
  return (
    <span
      className={`avatar ${tint(name)}`}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        borderRadius: square ? Math.round(size * 0.28) : "50%",
      }}
    >
      {initials(name)}
    </span>
  );
}
