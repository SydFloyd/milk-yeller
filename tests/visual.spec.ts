import { mkdir } from "node:fs/promises";
import path from "node:path";
import { test } from "@playwright/test";

test.skip(!process.env.CAPTURE_VISUAL, "Run with CAPTURE_VISUAL=1 for review images.");

test("capture key pages for visual review", async ({ page }, testInfo) => {
  const outputDirectory = path.join(process.cwd(), ".artifacts");
  await mkdir(outputDirectory, { recursive: true });

  const viewport =
    testInfo.project.name === "mobile-chromium"
      ? { width: 412, height: 915 }
      : { width: 1440, height: 1000 };
  await page.setViewportSize(viewport);

  for (const [route, name] of [
    ["/", "home"],
    ["/photography/weather-held", "gallery"],
    ["/writing/on-looking-slowly", "essay"],
  ] as const) {
    await page.goto(route);
    await page.screenshot({
      path: path.join(
        outputDirectory,
        `${name}-${testInfo.project.name.startsWith("mobile") ? "mobile" : "desktop"}.png`,
      ),
      fullPage: true,
    });
  }
});
