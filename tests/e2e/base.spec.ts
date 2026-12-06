import { test, expect } from "@playwright/test";

for (const width of [320, 360, 390, 768, 1024, 1366, 1440]) {
  test("inicio y navegación a " + width + " px", async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Lo bueno empieza");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    if (width === 390 || width === 1440) {
      await page.screenshot({ path: info.outputPath("inicio.png"), fullPage: true });
    }
    await page.getByRole("link", { name: "Explorar productos" }).click();
    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(page.getByRole("heading", { name: "Encuentra tu favorito." })).toBeVisible();
    await expect(page.getByRole("alert").first()).toContainText(/configur|disponible|conectar/i);
    await page.getByRole("link", { name: "Estado del sistema", exact: true }).click();
    await expect(page.getByText("Disponible", { exact: true })).toBeVisible();
    await expect(page.getByText(/configur|pendiente|disponible/i).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}
test("ruta directa, foco y API inexistente", async ({ page, request }) => {
  await page.goto("/estado");
  await page.getByRole("link", { name: "Saltar al contenido" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const response = await request.get("/api/no-existe");
  expect(response.status()).toBe(404);
  expect((await response.json()).code).toBe("NOT_FOUND");
});
