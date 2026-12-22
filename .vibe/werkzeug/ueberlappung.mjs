// Prüft bei 360 px Breite für jede Aufgabennummer, ob sich Beschriftungen in den Zeichnungen der Komponenten
// überlappen oder über den Rand der Zeichnung ragen. Aufruf nach `npx vp build`:
//   node .vibe/werkzeug/ueberlappung.mjs [dist] [seiten-filter] [breite]
// Es lädt jede Seite einmal je Aufgabennummer 1 bis 67 (alle Aufgaben der Seite zugleich über `?<id>=<n>`).
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";

const dist = resolve(process.argv[2] ?? "dist");
const filter = process.argv[3] ?? "";
const breite = Number(process.argv[4] ?? 360);
const TYP = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

const server = createServer(async (req, res) => {
  let pfad = join(dist, decodeURIComponent(new URL(req.url, "http://x").pathname));
  try {
    if ((await stat(pfad)).isDirectory()) pfad = join(pfad, "index.html");
    res.writeHead(200, { "content-type": TYP[extname(pfad)] ?? "application/octet-stream" });
    res.end(await readFile(pfad));
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, r));
const basis = `http://127.0.0.1:${server.address().port}`;

const seiten = JSON.parse(await readFile(join(dist, "lernapps-pages.json"), "utf8"));
const pfade = (Array.isArray(seiten) ? seiten : (seiten.pages ?? []))
  .map((s) => (typeof s === "string" ? s : (s.path ?? s.url ?? s.key)))
  .filter((p) => typeof p === "string" && p.includes(filter));

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: breite, height: 800 } });
const funde = [];

async function pruefe() {
  return page.evaluate(() => {
    const out = [];
    for (const k of document.querySelectorAll("[data-component]")) {
      for (const svg of k.querySelectorAll("svg")) {
        const rs = svg.getBoundingClientRect();
        if (rs.width === 0) continue;
        const texte = [...svg.querySelectorAll("text")]
          .filter(
            (t) =>
              t.textContent.trim() !== "" &&
              getComputedStyle(t).visibility !== "hidden" &&
              getComputedStyle(t).display !== "none",
          )
          .map((t) => ({ t: t.textContent.trim(), r: t.getBoundingClientRect() }))
          .filter((x) => x.r.width > 0);
        for (const a of texte)
          if (a.r.left < rs.left - 1 || a.r.right > rs.right + 1 || a.r.top < rs.top - 1 || a.r.bottom > rs.bottom + 1)
            out.push({ id: k.id || k.dataset.component, art: "Rand", text: a.t });
        for (let i = 0; i < texte.length; i++)
          for (let j = i + 1; j < texte.length; j++) {
            const a = texte[i].r,
              b = texte[j].r;
            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (w > 1.5 && h > 1.5)
              out.push({ id: k.id || k.dataset.component, art: "Überlappung", text: `${texte[i].t} | ${texte[j].t}` });
          }
      }
    }
    return out;
  });
}

for (const pfad of pfade) {
  const url = `${basis}/${pfad.replace(/^\//, "").replace(/\/?$/, "/")}`;
  await page.goto(url);
  const ids = await page.$$eval("[data-exercise][data-seeds]", (els) =>
    els.map((e) => ({ id: e.id, n: JSON.parse(e.dataset.seeds).length })),
  );
  const max = Math.max(1, ...ids.map((x) => x.n));
  for (let n = 1; n <= max; n++) {
    const q = ids
      .filter((x) => x.n >= n)
      .map((x) => `${x.id}=${n}`)
      .join("&");
    await page.goto(`${url}?${q}`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(150);
    for (const f of await pruefe()) {
      if (n > 1 && !ids.some((x) => x.id === f.id)) continue;
      funde.push({ seite: pfad, nr: n, ...f });
    }
  }
  process.stderr.write(`${pfad}: ${max} Nummern\n`);
}
await browser.close();
server.close();
const eindeutig = [...new Map(funde.map((f) => [`${f.seite}|${f.id}|${f.nr}|${f.text}`, f])).values()];
for (const f of eindeutig) console.log(`${f.seite} ${f.id} Nr. ${f.nr}: ${f.art}: ${f.text}`);
console.log(`${eindeutig.length} Funde`);
process.exit(eindeutig.length > 0 ? 1 : 0);
