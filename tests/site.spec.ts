import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = [
  ["/", "Notes on place, attention, and the ordinary."],
  ["/photography", "Photography"],
  ["/photography/weather-held", "Weather, Held"],
  ["/writing", "Writing"],
  ["/writing/on-looking-slowly", "On Looking Slowly"],
  ["/about", "A place to keep looking."],
  ["/archive", "Archive"],
] as const;

for (const [route, heading] of routes) {
  test(`${route} renders and has no serious accessibility violations`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((violation) =>
      ["serious", "critical"].includes(violation.impact ?? ""),
    );

    expect(serious).toEqual([]);
  });
}

test("primary journeys are linked without a hidden menu", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("navigation", { name: "Primary navigation" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Writing", exact: true }).click();
  await expect(page).toHaveURL(/\/writing\/?$/);
  await page.getByRole("link", { name: "On Looking Slowly" }).click();
  await expect(page).toHaveURL(/\/writing\/on-looking-slowly\/?$/);
});

test("gallery images retain meaningful alternative text", async ({ page }) => {
  await page.goto("/photography/weather-held");
  const contentImages = page.locator("main img");

  await expect(contentImages).toHaveCount(3);
  for (let index = 0; index < (await contentImages.count()); index += 1) {
    const image = contentImages.nth(index);
    await expect(image).toHaveAttribute("alt", /.+/);
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }
});

test("admin redirects visitors to sign-in and keeps all records private", async ({
  page,
  request,
}) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
  for (const section of ["articles", "collections", "media"]) {
    const response = await request.get("/api/admin/" + section);
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
  }
});
