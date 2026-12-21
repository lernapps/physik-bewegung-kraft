// Bilder jeder Komponente einer Seite bei 360 px: node .vibe/werkzeug/teile.mjs <dist> <pfad> <ordner> [query]
import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";
const [distArg, pfad, outArg, query = ""] = process.argv.slice(2);
const dist = resolve(distArg);
const out = resolve(outArg);
await mkdir(out, { recursive: true });
const TYP = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = createServer(async (req, res) => {
  let p = join(dist, decodeURIComponent(new URL(req.url, "http://x").pathname));
  try {
    if ((await stat(p)).isDirectory()) p = join(p, "index.html");
    res.writeHead(200, { "content-type": TYP[extname(p)] ?? "application/octet-stream" });
    res.end(await readFile(p));
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({
  viewport: { width: Number(process.env.BREITE ?? 360), height: 900 },
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
});
await page.goto(`http://127.0.0.1:${server.address().port}/${pfad}${query ? `?${query}` : ""}`);
await page.waitForLoadState("networkidle");
await page.waitForTimeout(400);
const els = await page.$$("[data-component]");
for (const [i, el] of els.entries()) {
  const id = (await el.getAttribute("id")) ?? `k${i}`;
  await el.screenshot({ path: join(out, `${String(i + 1).padStart(2, "0")}-${id}.png`) });
}
await browser.close();
server.close();
