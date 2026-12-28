/** Mobile upload summaries against the local test stack, as in discovery.e2e.mjs. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dropTree,
  engines,
  gate,
  jobEnds,
  member,
  playwright,
  signIn,
  until,
} from "./vault-harness.mjs";

const file = (value) => ({ file: [0, Buffer.from(value).toString("base64"), "text/plain"] });

for (const engine of engines) {
  test(`completed uploads leave the graph and taskbar clear (${engine})`, async (t) => {
    const browser = await playwright.chromium.launch(
      engine === "chrome" ? { channel: "chrome" } : {},
    );
    t.after(() => browser.close());
    const who = await member("e2euploadbar");
    const { page } = await signIn(browser, who);
    const queue = page.locator('[data-ui="upload-queue"]');
    const toggle = queue.locator('[data-ui="upload-summary-toggle"]');
    const report = queue.locator('article[data-job="done"]');
    await dropTree(page, who.dest, { "Muestra.txt": file("primera versión") });
    assert.match(await jobEnds(page), /Archivos subidos\s*1/);
    await page.keyboard.press("Control+g");
    const graph = page.locator('[data-kind="graph"] [aria-label="Grafo de documentos"]');
    await graph.waitFor();

    for (const [width, height] of [
      [390, 844],
      [320, 568],
      [667, 375],
      [767, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await toggle.waitFor();
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.equal(await report.count(), 0);
      const canvas = await graph.boundingBox();
      const bar = await queue.boundingBox();
      const tasks = await page.locator('[data-ui="taskbar"]').boundingBox();
      assert.ok(canvas.height > 0 && canvas.y + canvas.height <= bar.y, "graph above upload");
      assert.ok(bar.y + bar.height <= tasks.y, "upload above taskbar");
      assert.ok(bar.x >= 0 && bar.x + bar.width <= width && bar.height <= 48, "one row");
      await graph.click({
        trial: true,
        position: { x: canvas.width / 2, y: canvas.height - 16 },
      });
    }
    await toggle.press("Space");
    assert.match(await report.innerText(), /Archivos subidos\s*1/);
    await toggle.press("Enter");
    await page.setViewportSize({ width: 768, height: 844 });
    await report.waitFor();
    assert.equal(await toggle.count(), 0);

    // A second drop completes while already on a phone. Both summaries stay accessible.
    await page.setViewportSize({ width: 390, height: 844 });
    await toggle.waitFor();
    await dropTree(page, who.dest, { "Otro.txt": file("segunda versión") });
    await toggle.filter({ hasText: "2 cargas terminadas" }).waitFor();
    await toggle.click();
    assert.equal(await report.count(), 2);
    await report.first().getByRole("button", { name: "Cerrar", exact: true }).click();
    assert.equal(await report.count(), 1);
    await toggle.click();

    // Simulate a refusal alongside the earlier success. Dismissing the success must keep it.
    await page.route("**/api/files/uploads", (route) =>
      route.fulfill({ status: 403, json: { error: "No se pudo subir." } }),
    );
    await dropTree(page, who.dest, { "Rechazado.txt": file("prueba") });
    await report.getByText("Con error").waitFor();
    await queue.getByRole("button", { name: "Cerrar aviso de carga" }).click();
    await toggle.waitFor({ state: "detached" });
    await report.getByText("Ver detalle").click();
    await report.getByText("Rechazado.txt").waitFor();
    await report.getByRole("button", { name: "Cerrar" }).click();
    await queue.waitFor({ state: "detached" });
    await page.unroute("**/api/files/uploads");

    const held = await gate(page, "**/api/files/uploads/complete");
    await dropTree(page, who.dest, { "En curso.txt": file("en curso") });
    await until(() => held.held, "upload in progress");
    assert.equal(await toggle.count(), 0);
    await queue.getByRole("button", { name: "Pausar" }).click();
    await held.close();
    await queue.getByRole("button", { name: "Reanudar" }).waitFor();
    await queue.getByRole("button", { name: "Cancelar" }).click();
    await queue.locator('article[data-job="cancelled"]').waitFor();
    assert.equal(await toggle.count(), 0);
  });
}
