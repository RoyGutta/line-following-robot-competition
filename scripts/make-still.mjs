/** Photographs the first frame of the 3D scene for loading and for devices without 3D. Run it with the site open: node scripts/make-still.mjs http://localhost:4400 */
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu"] });
for (const [name, width, height, scale] of [["scene-still", 1920, 1100, 1], ["scene-still-small", 450, 550, 2]]) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: "reduce" });
  await page.goto(process.argv[2] ?? "http://localhost:4400");
  await page.addStyleTag({ content: ".scene{position:fixed!important;inset:0!important;height:auto!important;margin:0!important;z-index:99!important}.scene::after,.scene-controls,.scene picture{display:none!important}.hero{isolation:auto!important}.site-header,.mat,.finish{display:none!important}" });
  await page.waitForSelector('.scene[data-status="ready"]');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `public/${name}.jpg`, type: "jpeg", quality: 82 });
  await page.close();
}
await browser.close();
