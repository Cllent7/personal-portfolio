// Run against the local dist/ preview. Playwright is only needed for this check.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
const { projects, baseUrl } = require("../portfolio.json");

const origin = "http://127.0.0.1:" + (process.env.PORT || 4173);
const pages = ["index", "hire", "profile", "technical-lab", ...projects.map(p => p.id)];
const manifest = new Set(fs.readFileSync("release-files.txt", "utf8").trim().split(/\r?\n/));

async function checkSite(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: width < 600 ? 740 : 900 }, isMobile: width < 600 });
  const errors = [];
  const fragments = [];
  const targets = new Set();
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", res => {
    if (res.status() >= 400) errors.push(res.status() + " " + res.url());
  });

  for (const name of pages) {
    const path = name === "index" ? "/" : "/" + name + ".html";
    const response = await page.goto(origin + path);
    assert.equal(response.status(), 200, path);
    const state = await page.evaluate(async () => {
      const images = [...document.images];
      for (const img of images) img.loading = "eager";
      await Promise.all(images.map(img => img.decode()));
      const meta = key => document.querySelector('meta[property="og:' + key + '"]')?.content;
      return {
        width: document.documentElement.scrollWidth,
        h1: document.querySelectorAll("h1").length,
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content,
        canonical: document.querySelector('link[rel="canonical"]')?.href,
        card: [meta("title"), meta("description"), meta("url")],
        ids: [...document.querySelectorAll("[id]")].map(e => e.id),
        assets: [meta("image"), ...images.map(img => img.src)],
        badAlt: images.filter(img => !img.alt.trim()).map(img => img.src),
        links: [...document.links].map(a => a.href),
        resources: performance.getEntriesByType("resource").map(e => e.name)
      };
    });
    assert.equal(state.width, width, path + " overflows");
    assert.equal(state.h1, 1);
    assert.ok(state.title && state.description);
    assert.equal(state.canonical, new URL(path, baseUrl).href);
    assert.deepEqual(state.card, [state.title, state.description, state.canonical]);
    assert.equal(new Set(state.ids).size, state.ids.length);
    assert.deepEqual(state.badAlt, []);
    assert.ok(state.resources.every(url => !url.endsWith(".mp4")), "Premature video load");
    for (const id of state.ids) targets.add("/" + name + ".html#" + id);
    for (const href of [...state.assets, ...state.links]) {
      const url = new URL(href);
      if (url.origin === origin || url.origin === new URL(baseUrl).origin) {
        const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
        assert.ok(manifest.has(file), href);
        if (url.hash) fragments.push("/" + file + url.hash);
      } else assert.match(href, /^(https:|mailto:|tel:)/);
    }

    if (name === "index") {
      const titles = await page.locator("#work h3").allTextContents();
      assert.deepEqual(titles.map(t => t.replace(/^→/, "")), [
        "万象回廊：元素", "一枪就搞定", "棱镜 Unity Rendering 实践", "万绿湖虚拟仿真", "VR 心理疗愈"
      ]);
    }
    if (name === "hire") {
      assert.equal(await page.locator(".feature").count(), 3);
      const bounds = await page.locator(".hire-head").boundingBox();
      assert.ok(bounds.y + bounds.height <= page.viewportSize().height);
      assert.equal(await page.locator(".hire-head a[href^='tel:'], .hire-head a[href^='mailto:']").count(), 2);
    }
    if (name === "profile") {
      await page.evaluate(() => { window.print = () => { window.calledPrint = true; }; });
      await page.locator("[data-print]").click();
      assert.ok(await page.evaluate(() => window.calledPrint));
      const [download] = await Promise.all([page.waitForEvent("download"), page.locator("a[download]").click()]);
      assert.deepEqual(fs.readFileSync(await download.path()), fs.readFileSync("dist/resume.pdf"));
    }
    if (await page.locator(".gallery").count()) {
      await page.locator(".gallery-grid a").first().click();
      await page.locator("dialog[open] img").evaluate(img => img.decode());
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({ state: "hidden" });
    }
  }
  for (const fragment of fragments) assert.ok(targets.has(fragment), fragment);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`${width}px · ${pages.length} pages · ${fragments.length} anchors · no errors`);
}

async function run() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    const api = await browser.newContext();
    for (const file of manifest) {
      const res = await api.request.head(origin + "/" + file);
      assert.equal(res.status(), 200, file);
      if (file === "resume.pdf") assert.equal(res.headers()["content-type"], "application/pdf");
    }
    assert.equal((await api.request.head(origin + "/missing.html")).status(), 404);
    await api.close();
    for (const width of [320, 390, 768, 1024, 1440]) await checkSite(browser, width);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
