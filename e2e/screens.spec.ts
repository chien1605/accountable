// A picture of every screen at both widths, in test-results/screens, to check by eye
// against the mockup and the brand.
import { test } from "./app";
import { chooseDarkMode, openScreen, SCREENS } from "./ui";

const SIZES = [
  // 1280 less the width of a scrollbar, which a real window has and these pictures lack.
  [1263, 800],
  [1280, 800],
  [1440, 900],
];

for (const mode of ["light", "dark"]) {
  for (const [width, height] of SIZES) {
    test(`every screen at ${width} wide, ${mode}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      // So that charts are not caught half drawn.
      await page.emulateMedia({ reducedMotion: "reduce" });
      if (mode === "dark") await chooseDarkMode(page);
      const shot = (name: string) =>
        page.screenshot({
          path: `test-results/screens/${width}-${name}${mode === "dark" ? "-dark" : ""}.png`,
          fullPage: true,
        });

      for (const [name, path, link] of SCREENS) {
        await openScreen(page, path, link);
        await shot(name);
      }

      await openScreen(page, "/pipeline");
      await page.getByRole("button", { name: "Add deal to Proposal" }).click();
      await shot("deal-form");
      await openScreen(page, "/contacts", "Priya Nair");
      await page.getByRole("button", { name: "Log activity" }).click();
      await shot("activity-form");
    });
  }
}
