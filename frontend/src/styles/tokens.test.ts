// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrast, parseColour } from "../test/contrast";

const SOURCE = fileURLToPath(new URL("..", import.meta.url));
const TOKENS = resolve(SOURCE, "styles/tokens.css");

/** The custom properties set in the block of one selector. */
function block(selector: string): Record<string, string> {
  const css = readFileSync(TOKENS, "utf8");
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("\n}", start));
  const found = [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)];
  return Object.fromEntries(found.map(([, name, value]) => [name, value.trim()]));
}

const LIGHT = block(":root");
const DARK_CHANGES = block(':root[data-theme="dark"]');
const DARK = { ...LIGHT, ...DARK_CHANGES };

const NOT_COLOURS = /^--(sans|serif|mono|lift|hover-brightness)$/;

const SAME_IN_BOTH = [
  "--sea-green",
  "--marigold",
  "--coral",
  "--cerulean",
  "--raspberry",
  "--sea-green-mid",
  "--midnight",
  "--won",
  "--lost",
  "--danger",
  "--on-danger",
];

// Each text colour with everything it is written on. Chart text is among them: the axes
// are muted and the figures are ink, on a surface, and tooltips are tip-text on tip.
const PAIRS: [text: string, ...backgrounds: string[]][] = [
  ["--ink", "--surface", "--page", "--wash", "--well", "--mint", "--late", "--lifted"],
  ["--muted", "--surface", "--page", "--wash", "--well", "--late", "--lifted"],
  ["--sea-green-ink", "--surface", "--wash", "--mint"],
  ["--marigold-ink", "--surface", "--gold-tint"],
  ["--coral-ink", "--surface", "--coral-tint"],
  ["--cerulean-ink", "--surface", "--wash", "--cerulean-tint"],
  ["--raspberry-ink", "--surface", "--page", "--wash", "--late", "--alert-tint"],
  ["--placeholder", "--page"],
  ["--midnight", "--sea-green"],
  ["--on-danger", "--danger"],
  ["--tip-text", "--tip"],
  ["--avatar-1-ink", "--avatar-1"],
  ["--avatar-2-ink", "--avatar-2"],
  ["--avatar-3-ink", "--avatar-3"],
  ["--avatar-4-ink", "--avatar-4"],
  ["--avatar-5-ink", "--avatar-5"],
];

describe("dark mode", () => {
  it.each(PAIRS.flatMap(([text, ...backgrounds]) => backgrounds.map((below) => [text, below])))(
    "can be read: %s on %s",
    (text, below) => {
      expect(contrast(parseColour(DARK[text]), parseColour(DARK[below]))).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("can be read: a delete button being hovered over, which brightens it", () => {
    const { r, g, b } = parseColour(DARK["--danger"]);
    const brighten = (value: number) => Math.min(255, value * Number(DARK["--hover-brightness"]));
    const hovered = { r: brighten(r), g: brighten(g), b: brighten(b), a: 1 };

    expect(contrast(parseColour(DARK["--on-danger"]), hovered)).toBeGreaterThanOrEqual(4.5);
  });

  it("has a value for every colour, unless it is the same in both modes", () => {
    const colours = Object.keys(LIGHT).filter((name) => !NOT_COLOURS.test(name));

    expect(colours.filter((name) => !(name in DARK_CHANGES))).toEqual(SAME_IN_BOTH);
  });

  it("changes only colours that light mode has", () => {
    expect(Object.keys(DARK_CHANGES).filter((name) => !(name in LIGHT))).toEqual([]);
  });
});

// A hex colour, or a colour function.
const CODED = /#(?:[0-9a-f]{3,4}){1,2}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i;
// A colour by name, given to something that takes a colour.
const NAMED =
  /\b(?:fill|stroke|stop-?color|color|background(?:-color)?|border(?:-color)?|outline(?:-color)?|box-shadow)\s*[:=][^;\n]*(?<![-\w])(?:white|black|gr[ae]y|silver|red|green|blue|yellow|orange|purple|pink|gold|coral|navy|teal)(?![-\w])/i;

function linesWithColours(file: string): string[] {
  return readFileSync(file, "utf8")
    .split("\n")
    .flatMap((line, i) => (CODED.test(line) || NAMED.test(line) ? [`${file}:${i + 1} ${line.trim()}`] : []));
}

describe("colours", () => {
  it("are written in tokens.css and nowhere else", () => {
    const files = readdirSync(SOURCE, { recursive: true, encoding: "utf8" })
      .filter((name) => /\.(tsx?|css)$/.test(name) && !/\.test\.|^test[\\/]/.test(name))
      .map((name) => join(SOURCE, name))
      .filter((file) => resolve(file) !== TOKENS);

    expect(files.length).toBeGreaterThan(40);
    expect(files.flatMap(linesWithColours)).toEqual([]);
  });
});
