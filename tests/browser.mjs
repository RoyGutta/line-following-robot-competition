/**
 * Uses the built website in Chrome like a visitor would. Run `npm run build` first.
 * Screenshots go to test-results/.
 */
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";
import { serve } from "./static-server.mjs";
import { INTEREST_FORM, QUESTIONS } from "../content/event.ts";

/** A time this many seconds after the interest form closes. */
const closing = (seconds) => new Date(Date.parse(INTEREST_FORM.closes) + seconds * 1000).toISOString();

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
mkdirSync("test-results", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const server = await serve(4430);
let failed = 0, passed = 0;

/** Each check gets its own browser window, so they can run side by side. */
async function check(name, run, { context = {}, clock = null, allowConsole = null } = {}) {
  const problems = [], requests = [];
  const window = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...context });
  const page = await window.newPage();
  if (clock) await page.clock.setFixedTime(new Date(clock));
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !allowConsole?.test(m.text())) problems.push(`${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("request", (r) => requests.push(r));
  // A page that is left while it loads stops its own downloads, and with scripts off Chrome refuses them.
  page.on("requestfailed", (r) => { if (r.failure()?.errorText !== "net::ERR_ABORTED" && context.javaScriptEnabled !== false) problems.push(`failed request: ${r.url()} ${r.failure()?.errorText}`); });
  try {
    await page.goto(server.url, { waitUntil: "networkidle" });
    await run({ page, server, requests, window, shot: (n) => page.screenshot({ path: `test-results/${n}.png` }) });
    assert.deepEqual(problems, []);
    passed++;
    console.log(`✔ ${name}`);
  } catch (error) {
    failed++;
    console.log(`✖ ${name}\n  ${String(error.message).slice(0, 900).replaceAll("\n", "\n  ")}`);
    await page.screenshot({ path: `test-results/FAILED-${name.slice(0, 30).replace(/\W+/g, "-")}.png` }).catch(() => {});
  } finally {
    await window.close();
  }
}

const sceneReady = (page) => page.waitForSelector('.scene[data-status="ready"]', { timeout: 15_000 });
/** Title words cut in the middle. A word that fits on one line has one box, a split one has two. */
const splitWords = (page) => page.evaluate(() => {
  const text = document.querySelector("h1").firstChild, range = document.createRange();
  return [...text.data.matchAll(/\S+/g)].filter((w) => { range.setStart(text, w.index); range.setEnd(text, w.index + w[0].length); return range.getClientRects().length > 1; }).map((w) => w[0]);
});
const inView = (page, selector) => page.waitForFunction((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top > -40 && r.top < innerHeight * 0.6; }, selector, { timeout: 5000 });

const checks = [
  ["every link goes to a real place, from the header, the hero and the finish", async ({ page }) => {
    for (const [label, target] of [["Overview", "#overview"], ["Dates", "#dates"], ["Rules", "#rules"], ["Questions", "#questions"], ["Contact", "#contact"], ["Registration", "#registration"]]) {
      await page.locator(".site-menu").getByRole("link", { name: label, exact: true }).click();
      await inView(page, target);
    }
    await page.locator(".finish a").click(); await inView(page, "#registration");
    await page.locator(".brand").click(); await inView(page, "#top");
    await page.locator(".hero-words").getByRole("link", { name: "See the dates" }).click(); await inView(page, "#dates");
    await page.locator(".brand").click(); await inView(page, "#top");
    await page.locator(".hero-words").getByRole("link", { name: "How to enter" }).click(); await inView(page, "#registration");
    const broken = await page.evaluate(() => [...document.querySelectorAll("a[href^='#']")].filter((a) => !document.querySelector(a.getAttribute("href"))).map((a) => a.outerHTML));
    assert.deepEqual(broken, []);
  }],

  ["nothing is collected: no form, no cookies, no storage, and only this site is contacted", async ({ page, server, requests, window }) => {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1500);
    assert.equal(await page.locator("form, input:not(.lab input), textarea, select, iframe").count(), 0);
    assert.deepEqual(await window.cookies(), []);
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(requests.filter((r) => !r.url().startsWith(server.url) && !/^(data|blob):/.test(r.url())).map((r) => r.url()), []);
    assert.deepEqual(requests.filter((r) => r.method() !== "GET").map((r) => r.url()), []);
  }],

  ["an address that doesn't exist says so", async ({ server }) => {
    for (const path of ["/nothing-here", "/api/nothing", "/rules/nothing"]) {
      assert.equal((await fetch(server.url + path)).status, 404, path);
      assert.notEqual((await fetch(server.url + path, { method: "POST", body: "{}" })).status, 200, path);
    }
  }],

  ["before the deadline: the interest form is never called registration", async ({ page }) => {
    const section = page.locator("#registration"), text = await section.innerText();
    assert.match(text, /doesn't register you, and it doesn't guarantee a spot/);
    assert.match(text, new RegExp(`Closes ${INTEREST_FORM.closesText}`));
    assert.match(text, /Official registration\s+Not open yet/);
    assert.match(text, /Team of 3\s+\$45/);
    assert.match(await page.locator("#dates").innerText(), /tentative/);
    assert.equal(await section.locator(".status").first().innerText(), "Open now");
    assert.match(text, /Have a parent or guardian's contact details ready/);
    const link = section.getByRole("link", { name: "Open the interest form" });
    assert.match(await link.getAttribute("href"), /^https:\/\/docs\.google\.com\/forms\/d\/e\/[\w-]+\/viewform$/);
  }, { clock: closing(-30) }],

  ["after the deadline: the form is shown as closed and its link is gone", async ({ page, shot }) => {
    const section = page.locator("#registration");
    await section.getByText(`Closed ${INTEREST_FORM.closesText}`).waitFor();
    assert.equal(await section.locator(".status").first().innerText(), "Closed");
    assert.equal(await section.locator("a").count(), 0);
    await section.scrollIntoViewIfNeeded(); await shot("interest-closed");
  }, { clock: closing(1) }],

  ["without scripts the facts are still there", async ({ page }) => {
    const text = await page.locator("main").innerText();
    for (const fact of [INTEREST_FORM.closesText, "February 21 to March 7, 2027", "fully assembled", "$45", "Lithium-ion batteries aren't allowed", "double elimination"]) assert.ok(text.includes(fact), fact);
  }, { context: { javaScriptEnabled: false } }],

  ["the 3D robot loads, moves, can be nudged, turned and paused", async ({ page, shot }) => {
    await sceneReady(page);
    const canvas = page.locator(".scene canvas"), look = async () => (await canvas.screenshot()).toString("base64");
    const levels = () => page.evaluate(() => [...document.querySelectorAll(".sensor-dots i")].map((i) => i.style.getPropertyValue("--level")).join());
    await page.waitForTimeout(800);
    const first = await look();
    await page.waitForTimeout(500);
    assert.notEqual(await look(), first, "the robot should be moving");
    await page.getByRole("button", { name: "Nudge it off the line" }).click();
    await page.waitForFunction(() => [...document.querySelectorAll(".sensor-dots i")].every((i) => Number(i.style.getPropertyValue("--level")) < 0.95));
    await shot("robot-nudged");
    await page.waitForFunction(() => Number(document.querySelectorAll(".sensor-dots i")[2].style.getPropertyValue("--level")) > 0.6, null, { timeout: 8000 });
    await page.getByRole("button", { name: "Pause" }).click();
    await page.waitForTimeout(900);
    const still = await look(), stillLevels = await levels();
    await page.waitForTimeout(500);
    assert.equal(await levels(), stillLevels);
    assert.equal(await look(), still, "paused should be still");
    await page.mouse.move(1000, 300); await page.mouse.down(); await page.mouse.move(800, 340, { steps: 8 }); await page.mouse.up();
    await page.waitForTimeout(900);
    assert.notEqual(await look(), still, "dragging should turn the view");
    await page.getByRole("button", { name: "Play" }).click();
  }],

  ["the track is one unbroken strip where it runs into the finish", async ({ page, window }) => {
    const reader = await window.newPage(); // turns a screenshot into numbers
    for (const width of [320, 375, 390, 768, 1023, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(300);
      const { x, y, road } = await page.evaluate(() => {
        document.querySelector(".tape-robot").style.visibility = "hidden";
        const finish = document.querySelector(".finish");
        scrollTo({ top: finish.getBoundingClientRect().top + scrollY - 400, behavior: "instant" });
        return { x: document.documentElement.clientWidth / 2, y: finish.getBoundingClientRect().top, road: parseFloat(getComputedStyle(document.querySelector(".tape .tape-road")).strokeWidth) };
      });
      const strip = async (top) => {
        const png = await page.screenshot({ clip: { x: Math.floor(x - road / 2 + 2), y: Math.round(top), width: Math.ceil(road - 4), height: 1 } });
        return reader.evaluate(async (data) => {
          const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
          const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: 1 }), paint = canvas.getContext("2d");
          paint.drawImage(image, 0, 0);
          return [...paint.getImageData(0, 0, image.width, 1).data];
        }, png.toString("base64"));
      };
      const above = await strip(y - 5), below = await strip(y + 4);
      // Chrome smooths a bent path and a straight line a shade differently (up to 26 of 255). A line that is wider or moved differs by far more.
      const step = Math.max(...above.map((value, i) => Math.abs(value - below[i])));
      assert.ok(step <= 32, `${width}px: the track changes where it meets the finish (${step} of 255)`);
    }
  }],
  ["the robot parks on the checkered finish line", async ({ page, shot }) => {
    await page.locator(".finish-line").evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 200, behavior: "instant" }));
    await page.waitForFunction(() => {
      const middle = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const [a, b] = [middle(".tape-robot"), middle(".finish-line")];
      return Math.abs(a[0] - b[0]) < 3 && Math.abs(a[1] - b[1]) < 6;
    }, null, { timeout: 5000 });
    assert.match(await page.locator(".tape-robot").getAttribute("style"), /rotate\(-?0(\.0+)?deg\)/, "it still faces down the page");
    await shot("finish");
  }],

  ["a browser set to double text size gets the narrow layout on a wide screen", async ({ page, server, shot }) => {
    const chrome = await page.context().newCDPSession(page);
    await chrome.send("Page.enable");
    await chrome.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
    await page.goto(server.url, { waitUntil: "networkidle" });
    assert.ok(await page.locator(".menu-button").isVisible());
    assert.ok((await page.locator(".site-header").boundingBox()).height < 130);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    assert.deepEqual(await splitWords(page), []);
    await shot("wide-text-200");
  }, { context: { viewport: { width: 1440, height: 900 } } }],

  ["text at 200% on a phone still fits", async ({ page, shot }) => {
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(400);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${width} px`);
      assert.deepEqual(await splitWords(page), [], `split words at ${width} px`);
    }
    await shot("phone-text-200");
  }, { context: { viewport: { width: 390, height: 844 } } }],

  ["questions open and close by mouse and keyboard, and open ones say so", async ({ page }) => {
    const items = page.locator("#questions .faq details"), first = items.first();
    await first.locator("summary").click();
    await page.waitForTimeout(450);
    assert.ok(await first.locator("p").isVisible());
    await first.locator("summary").focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(450);
    assert.equal(await first.getAttribute("open"), null);
    const waiting = items.filter({ has: page.locator("small") });
    assert.equal(await waiting.count(), QUESTIONS.filter((q) => q.answer === null).length);
    if (!(await waiting.count())) return;
    await waiting.first().locator("summary").click();
    await page.waitForTimeout(450);
    assert.match(await waiting.first().innerText(), /haven't confirmed this yet/);
  }],

  ["the design score opens and shows the organizers' points", async ({ page }) => {
    const scores = page.locator(".scores details");
    assert.equal(await scores.count(), 3);
    await scores.nth(2).locator("summary").click();
    await page.waitForTimeout(450);
    assert.match(await scores.nth(2).innerText(), /10\s+Exceeds\. No flaws in speech; clear verbal organization of the project/);
  }],

  ["the headline stays readable while the white track passes behind it", async ({ page }) => {
    await sceneReady(page);
    // Hide the words, photograph what is behind them as the robot drives, and find the brightest spot.
    const boxes = await page.evaluate(() => [...document.querySelectorAll(".hero-words h1, .hero-words p")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; }));
    await page.addStyleTag({ content: ".hero-words { visibility: hidden !important; }" });
    let lowest = 21;
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(900);
      for (const clip of boxes) {
        const png = (await page.screenshot({ clip })).toString("base64");
        lowest = Math.min(lowest, await page.evaluate(async (data) => {
          const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
          const c = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d"); c.drawImage(image, 0, 0);
          const d = c.getImageData(0, 0, image.width, image.height).data, part = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          let bright = 0; for (let k = 0; k < d.length; k += 16) bright = Math.max(bright, 0.2126 * part(d[k]) + 0.7152 * part(d[k + 1]) + 0.0722 * part(d[k + 2]));
          return 1.05 / (bright + 0.05);
        }, png));
      }
    }
    assert.ok(lowest >= 4.5, `lowest contrast ${lowest.toFixed(1)}`);
  }],

  ["the sensor demo reacts to the slider", async ({ page }) => {
    const slider = page.locator(".lab input"), says = page.locator(".lab-decision");
    await slider.fill("0"); assert.match(await says.innerText(), /Drive straight/);
    await slider.fill("0.25"); assert.match(await says.innerText(), /to the left/);
    await slider.fill("-0.25"); assert.match(await says.innerText(), /to the right/);
    await slider.fill("0.6"); assert.match(await says.innerText(), /No sensor sees the line/);
  }],

  ["every image loads and no layout from 320 to 1920 pixels scrolls sideways", async ({ page, shot }) => {
    for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [899, 900], [1024, 768], [1180, 820], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(350);
      const wide = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth - innerWidth,
        outside: [...document.querySelectorAll("main *:not(.scene *), header *, footer *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest("svg, .site-menu, .hidden") && !e.classList.contains("hidden") && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.className || e.tagName),
      }));
      assert.deepEqual(wide, { scroll: 0, outside: [] }, `${width} pixels wide`);
      await shot(`width-${width}`);
    }
    const images = await page.evaluate(() => [...document.images].map((i) => [i.getAttribute("src"), i.complete && i.naturalWidth > 0, Math.abs(i.width / i.height - i.naturalWidth / i.naturalHeight) < 0.02 || i.className === "scene-still"]));
    assert.ok(images.length >= 7 && images.every(([, loaded, shape]) => loaded && shape), JSON.stringify(images));
  }],

  ["the phone menu opens, closes with Escape, and its links work", async ({ page, shot }) => {
    const menu = page.getByRole("button", { name: "Menu" });
    await menu.click(); await shot("phone-menu");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".menu-button").getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement.className), "menu-button");
    await page.locator(".menu-button").click();
    await page.locator(".site-menu").getByRole("link", { name: "Rules" }).click();
    await inView(page, "#rules");
    assert.equal(await page.locator(".menu-button").getAttribute("aria-expanded"), "false");
  }, { context: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } }],

  ["reduced motion: the robot starts still, nothing animates, and Play still works", async ({ page }) => {
    await sceneReady(page);
    const canvas = page.locator(".scene canvas");
    await page.waitForTimeout(900);
    const first = (await canvas.screenshot()).toString("base64");
    await page.waitForTimeout(700);
    assert.equal((await canvas.screenshot()).toString("base64"), first);
    assert.ok(await page.locator(".tape-robot").isHidden());
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "auto");
    await page.getByRole("button", { name: "Play" }).click();
    await page.waitForTimeout(600);
    assert.notEqual((await canvas.screenshot()).toString("base64"), first);
  }, { context: { reducedMotion: "reduce" } }],

  ["reduced motion: answers open at once instead of sliding", async ({ page }) => {
    const all = page.locator("#questions .faq details, .scores details"), n = await all.count(); assert.ok(n > 1);
    for (let i = 0; i < n; i++) {
      const heights = await all.nth(i).evaluate(async (d) => {
        const seen = new Set([d.getBoundingClientRect().height]); d.querySelector("summary").click();
        for (const end = performance.now() + 450; performance.now() < end;) { await new Promise(requestAnimationFrame); seen.add(d.getBoundingClientRect().height); }
        return [...seen];
      });
      assert.equal(heights.length, 2, `question ${i + 1} went through ${heights.length} heights`);
    }
  }, { context: { reducedMotion: "reduce" } }],

  ["a keyboard alone can reach every link, and focus is always visible", async ({ page }) => {
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.className), "skip-link");
    const total = await page.evaluate(() => [...document.querySelectorAll("a, button, input, summary")].filter((e) => e.checkVisibility()).length);
    for (let i = 1; i < total; i++) {
      await page.keyboard.press("Tab");
      const [name, outline] = await page.evaluate(() => [document.activeElement.textContent.slice(0, 40), getComputedStyle(document.activeElement).outlineStyle]);
      assert.equal(outline, "solid", name);
    }
  }],

  ["no accessibility problems (axe), with every question open, on desktop and phone", async ({ page }) => {
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
    for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(size);
      await page.waitForTimeout(600);
      await page.evaluate(axeSource);
      const { violations } = await page.evaluate(() => globalThis.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] }));
      assert.deepEqual(violations.map((v) => `${size.width}: ${v.impact} ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target).join(" | ")}`), []);
    }
  }],

  ["printed or saved as PDF, every heading is there in dark ink", async ({ page }) => {
    await page.emulateMedia({ media: "print" });
    await page.waitForTimeout(300);
    const headings = await page.evaluate(() => [...document.querySelectorAll("main h1, main h2, main h3")].filter((h) => !h.closest(".finish")).map((h) => {
      const s = getComputedStyle(h), r = h.getBoundingClientRect(), [red, green, blue] = s.color.match(/\d+/g).map(Number);
      return [h.textContent, s.clipPath === "none" && r.width > 0 && r.height > 0 && red + green + blue < 200];
    }));
    assert.ok(headings.length >= 12, String(headings.length));
    assert.deepEqual(headings.filter(([, fine]) => !fine), []);
    await page.pdf({ path: "test-results/print.pdf" });
  }],

  ["an unknown address shows a dark page with a way back", async ({ page, server }) => {
    await page.goto(`${server.url}/nowhere`);
    await page.getByRole("heading", { name: "Off the line" }).waitFor();
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor), "rgb(5, 10, 38)");
    await page.getByRole("link", { name: "Back to the competition" }).click();
    await page.getByRole("heading", { level: 1, name: /Line Following/ }).waitFor();
  }, { allowConsole: /404/ }],
];

const wanted = process.argv[2], todo = checks.filter(([name]) => !wanted || name.includes(wanted));
for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map((c) => check(...c)));
await browser.close();

if (!wanted) {
  const plain = await chromium.launch({ channel: "chrome", args: ["--disable-gpu", "--disable-3d-apis"] });
  try {
    const page = await plain.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(server.url, { waitUntil: "networkidle" });
    await page.waitForSelector('.scene[data-status="still"]', { timeout: 10_000 });
    assert.ok(await page.locator(".scene-still").isVisible());
    assert.ok(await page.locator(".scene-controls").isHidden());
    assert.deepEqual(errors, []);
    await page.screenshot({ path: "test-results/no-3d.png" });
    passed++;
    console.log("✔ without 3D graphics the still picture shows");
  } catch (error) { failed++; console.log(`✖ without 3D graphics\n  ${error.message}`); } finally { await plain.close(); }
}
await server.stop();
console.log(`${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
