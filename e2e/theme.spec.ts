// Light and dark mode.
import type { Locator, Page } from "@playwright/test";
import { contrast, over, parseColour } from "../frontend/src/test/contrast";
import { expect, test } from "./app";
import { chooseDarkMode, openScreen, SCREENS } from "./ui";

const LIGHT = { page: "rgb(240, 244, 245)", surface: "rgb(255, 255, 255)", text: "rgb(7, 59, 76)" };
const DARK = { page: "rgb(4, 35, 46)", surface: "rgb(0, 0, 0)", text: "rgb(205, 216, 219)" };

const toggle = (page: Page, name: "Dark mode" | "Light mode") =>
  page.getByRole("navigation").getByRole("button", { name });

async function expectColours(page: Page, mode: typeof LIGHT) {
  await expect(page.locator("body")).toHaveCSS("background-color", mode.page);
  await expect(page.locator("body")).toHaveCSS("color", mode.text);
  await expect(page.getByRole("navigation")).toHaveCSS("background-color", mode.surface);
}

/** How light the middle of the window is, from 0 (black) to 255 (white). */
async function brightness(page: Page): Promise<number> {
  const picture = (await page.screenshot()).toString("base64");
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    canvas.drawImage(image, 0, 0);
    const [r, g, b] = canvas.getImageData(image.width / 2, image.height / 2, 1, 1).data;
    return (r + g + b) / 3;
  }, picture);
}

type Text = { words: string; colour: string; behind: string[]; opacity: number; large: boolean };

/** Every piece of text shown inside an element, with what the browser draws it in and on. */
function readTexts(inside: Element): Text[] {
  // Chart text is drawn in SVG. It and disabled buttons are left out, and what is only read aloud.
  const left = "svg, option, .hidden, :disabled";
  return [inside, ...inside.querySelectorAll("*")].flatMap((element) => {
    const input = element.matches("input:not([type=checkbox]), select, textarea")
      ? (element as HTMLInputElement)
      : null;
    const own = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
    const placeholder = input && !input.value ? input.placeholder : "";
    const words =
      placeholder ||
      input?.value ||
      own
        .map((node) => node.textContent)
        .join("")
        .trim();
    if (!words || element.closest(left) || !element.checkVisibility()) return [];

    const behind: string[] = [];
    let opacity = 1;
    for (let node: Element | null = element; node; node = node.parentElement) {
      behind.push(getComputedStyle(node).backgroundColor);
      opacity *= Number(getComputedStyle(node).opacity);
    }
    const style = getComputedStyle(element, placeholder ? "::placeholder" : undefined);
    const size = parseFloat(getComputedStyle(element).fontSize);
    const bold = Number(getComputedStyle(element).fontWeight) >= 700;
    // WCAG's large text: 18 point, or 14 point when bold.
    const large = size >= 24 || (bold && size >= 18.66);
    return [{ words, colour: style.color, behind, opacity, large }];
  });
}

function ratio({ colour, behind, opacity }: Text): number {
  const layers = behind.map(parseColour);
  const solid = layers.findIndex((layer) => layer.a === 1);
  // From the nearest solid background up to the text.
  const background = layers.slice(0, solid).reduceRight((below, layer) => over(layer, below), layers[solid]);
  const text = parseColour(colour);
  return contrast(over({ ...text, a: text.a * opacity }, background), background);
}

/** The text inside an element that is too close in colour to what is behind it. */
async function hardToRead(inside: Locator): Promise<string[]> {
  const texts = await inside.evaluate(readTexts);
  expect(texts.length).toBeGreaterThan(0);
  return texts
    .filter((text) => ratio(text) < (text.large ? 3 : 4.5))
    .map((text) => {
      const background = text.behind.find((layer) => parseColour(layer).a === 1);
      return `${text.words}: ${ratio(text).toFixed(2)}, ${text.colour} on ${background}`;
    });
}

const DIALOGS: [path: string, button: string, link?: string][] = [
  ["/organizations", "Add organization"],
  ["/contacts", "Add contact"],
  ["/pipeline", "Add deal to Proposal"],
  ["/contacts", "Log activity", "Priya Nair"],
  ["/organizations", "Delete Fern Creative"],
  ["/deals", "Delete Send revised quote", "Route planning"],
];

test("in dark mode, text can be read on every screen and dialog", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await chooseDarkMode(page);

  for (const [, path, link] of [...SCREENS, ["nowhere", "/nowhere"]]) {
    await openScreen(page, path!, link);
    expect.soft(await hardToRead(page.locator("body")), link ?? path).toEqual([]);
  }

  for (const [path, button, link] of DIALOGS) {
    await openScreen(page, path, link);
    await page.getByRole("button", { name: button, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect.soft(await hardToRead(dialog), button).toEqual([]);
  }
});

test("in dark mode, empty screens and messages can be read", async ({ page, problems }) => {
  await chooseDarkMode(page);
  for (const resource of ["organizations", "contacts"]) {
    const records: { id: number }[] = await (await page.request.get(`/api/${resource}`)).json();
    for (const { id } of records) await page.request.delete(`/api/${resource}/${id}`);
  }

  for (const [name, path] of SCREENS.filter(([, , link]) => !link)) {
    await openScreen(page, path);
    expect.soft(await hardToRead(page.locator("body")), `empty ${name}`).toEqual([]);
  }

  await page.goto("/deals/999999");
  await expect(page.getByRole("alert")).toBeVisible();
  expect(await hardToRead(page.locator("body")), "not found").toEqual([]);
  // The browser logs the refused request itself.
  expect(problems.splice(0)).toEqual([expect.stringContaining("404")]);

  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  // Only the save fails. The list behind is read again, as it should be.
  await page.route("**/api/organizations", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 422, json: { detail: "That name cannot be saved." } })
      : route.continue(),
  );
  await page.getByLabel("Name", { exact: true }).fill("Zenith Supplies");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  expect(await hardToRead(page.getByRole("dialog")), "failed save").toEqual([]);
  expect(problems.splice(0)).toEqual([expect.stringContaining("422")]);
});

test("the app opens light, even when the computer is set to dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });

  await page.goto("/");

  await expect(toggle(page, "Dark mode")).toBeVisible();
  await expectColours(page, LIGHT);
});

test("the toggle changes the colours, and each choice is remembered after a reload", async ({ page }) => {
  await page.goto("/");

  await toggle(page, "Dark mode").click();
  await expectColours(page, DARK);

  await page.reload();
  await expect(toggle(page, "Light mode")).toBeVisible();
  await expectColours(page, DARK);

  await toggle(page, "Light mode").click();
  await expectColours(page, LIGHT);
  await expect(page.locator("html")).toHaveCSS("color-scheme", "normal");

  await page.reload();
  await expect(toggle(page, "Dark mode")).toBeVisible();
  await expectColours(page, LIGHT);
});

test("the toggle is on every page", async ({ page }) => {
  for (const [, path, link] of [...SCREENS, ["nowhere", "/nowhere"]]) {
    await openScreen(page, path!, link);
    await expect(toggle(page, "Dark mode"), link ?? path).toBeVisible();
  }
});

test("a dark reload is already dark while the app's script is still on its way", async ({ page }) => {
  await chooseDarkMode(page);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  // The styles come with this script, so without them only index.html is on the page.
  await page.route("**/src/main.tsx", async (route) => {
    await held;
    await route.continue();
  });

  await page.reload({ waitUntil: "commit" });
  await page.locator("#root").waitFor({ state: "attached" });

  await expect(page.getByRole("navigation")).toHaveCount(0);
  expect(await brightness(page)).toBeLessThan(64);

  release();
  await expect(toggle(page, "Light mode")).toBeVisible();
});
