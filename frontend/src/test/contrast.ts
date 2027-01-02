// WCAG contrast, shared by the test of the tokens and the end-to-end test of the screens.

export type Colour = { r: number; g: number; b: number; a: number };

/** Reads `#rrggbb`, as tokens.css writes a colour, or `rgb()`, as the browser reports one. */
export function parseColour(text: string): Colour {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text);
  if (hex) {
    const [r, g, b] = hex.slice(1).map((pair) => parseInt(pair, 16));
    return { r, g, b, a: 1 };
  }
  const rgb = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(text);
  if (rgb) {
    const [, r, g, b, a = "1"] = rgb;
    return { r: Number(r), g: Number(g), b: Number(b), a: Number(a) };
  }
  throw new Error(`Cannot read the colour ${text}`);
}

/** What is seen when a colour, which may be see-through, is laid over a solid one. */
export function over(top: Colour, below: Colour): Colour {
  const mix = (above: number, under: number) => above * top.a + under * (1 - top.a);
  return { r: mix(top.r, below.r), g: mix(top.g, below.g), b: mix(top.b, below.b), a: 1 };
}

function luminance({ r, g, b }: Colour): number {
  const [red, green, blue] = [r, g, b].map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** From 1, the same colour, to 21, black on white. */
export function contrast(one: Colour, other: Colour): number {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
