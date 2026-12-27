// A name always gets the same colour. Raspberry is left out because it means an alert.
const TINTS = [
  ["#cff5e9", "#036b50"],
  ["#ffedc2", "#7a4f00"],
  ["#fdddd3", "#9a3a18"],
  ["#d2ebf3", "#0a5a76"],
  ["#dde5e8", "#073b4c"],
];

function tint(name: string): string[] {
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return TINTS[hash % TINTS.length];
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
  const [background, color] = tint(name);
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background,
        color,
        borderRadius: square ? Math.round(size * 0.28) : "50%",
      }}
    >
      {initials(name)}
    </span>
  );
}
