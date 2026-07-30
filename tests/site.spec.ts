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

test("admin opens the first-user setup without exposing user records", async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome" })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText("To begin, create your first user.")).toBeVisible();

  const usersResponse = await request.get("/api/users");
  expect(usersResponse.status()).toBe(403);

  const mediaResponse = await request.get("/api/media");
  expect(mediaResponse.status()).toBe(403);
});

test("public API only returns published content", async ({ request }) => {
  const response = await request.get("/api/articles?limit=100");
  expect(response.ok()).toBe(true);

  const body = (await response.json()) as {
    docs: Array<{ _status?: string; slug?: string }>;
  };

  expect(body.docs.length).toBeGreaterThan(0);
  expect(body.docs.every((document) => document._status === "published")).toBe(true);
});
