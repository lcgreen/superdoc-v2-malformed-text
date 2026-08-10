// Headless measurement: reports every paragraph-property review marker whose
// text is crushed into a sub-8px absolutely-positioned box.
//
//   npm run dev &
//   node check.mjs [viewing|editing|suggesting]
//
// Exits 0 when the bug is observed, 1 when it is not.
import { chromium } from "@playwright/test";

const mode = process.argv[2] || "viewing";
const URL = `http://localhost:5199/index.html?mode=${mode}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 2 });

// The engine occasionally fails its own startup with `host-readiness=blocked`
// while the Vite dev server is still pre-bundling on a cold cache. That state
// is terminal for the mount, so reload rather than wait it out.
let ready = false;
for (let attempt = 1; attempt <= 5 && !ready; attempt++) {
  let blocked = false;
  const onConsole = (m) => {
    if (m.type() === "error" && m.text().includes("could not be prepared")) blocked = true;
  };
  page.on("console", onConsole);
  await page.goto(URL, { waitUntil: "load" });
  for (let i = 0; i < 20 && !ready && !blocked; i++) {
    await page.waitForTimeout(1500);
    ready = await page.evaluate(() => window.__ready === true);
  }
  page.off("console", onConsole);
  if (!ready) console.log(`attempt ${attempt}: engine did not become ready, reloading…`);
}
if (!ready) {
  console.error("engine never became ready");
  await browser.close();
  process.exit(2);
}

await page.waitForFunction(() => document.querySelectorAll(".superdoc-line").length > 0, {
  timeout: 60000,
});
await page.waitForTimeout(3000);

const result = await page.evaluate(() => {
  const markers = [...document.querySelectorAll(".superdoc-paragraph-property-review-marker")]
    .map((el) => {
      const box = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        text: (el.textContent || "").replace(/​/g, "").trim(),
        w: +box.width.toFixed(1),
        pos: cs.position,
        left: cs.left,
        overflow: cs.overflow,
      };
    })
    .filter((m) => m.text);
  return { markers, spilling: markers.filter((m) => m.text.length > 3 && m.w < 8) };
});

console.log(`mode=${mode}  markers=${result.markers.length}  spilling=${result.spilling.length}`);
for (const s of result.spilling) {
  console.log(
    `  w=${s.w}px pos=${s.pos} left=${s.left} overflow=${s.overflow} :: ${JSON.stringify(s.text.slice(0, 44))}`,
  );
}

await page.screenshot({ path: `actual-${mode}.png` });
console.log(`screenshot -> actual-${mode}.png`);
await browser.close();
process.exit(result.spilling.length > 0 ? 0 : 1);
