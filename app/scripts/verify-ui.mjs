// UI + live-data verification against the running dev server (real .env.local, real Supabase).
// Run with the dev server up:  node scripts/verify-ui.mjs
// NOTE: the interaction checks change two demo rows in Supabase on purpose; reset them after
// (the cleanup SQL is printed at the end).

import { chromium } from "playwright-core";
import { mkdirSync, existsSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => existsSync(p));
if (!CHROME) {
  console.error("No Chrome/Edge binary found.");
  process.exit(1);
}

mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
let failures = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
};
const rowText = (page, name) =>
  page.evaluate((n) => [...document.querySelectorAll("li.tenant")].find((li) => li.dataset.tenant === n)?.textContent ?? "", name);

try {
  // ---------- 1440 ----------
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const dpage = await desktop.newPage();
  await dpage.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await dpage.waitForSelector("li.tenant", { timeout: 30000 });
  await dpage.screenshot({ path: "screenshots/board-1440.png", fullPage: true });
  const h1440 = await dpage.evaluate(() => ({
    total: document.querySelector("[data-testid=total-to-collect]")?.textContent?.trim(),
    promised: document.querySelector("[data-testid=promised-total]")?.textContent?.trim(),
    buildings: document.querySelectorAll("section.building").length,
    rows: document.querySelectorAll("li.tenant").length,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    totalFont: getComputedStyle(document.querySelector(".total")).fontFamily,
    totalSize: parseFloat(getComputedStyle(document.querySelector(".total")).fontSize),
    bodyFont: getComputedStyle(document.body).fontFamily,
    headline: getComputedStyle(document.querySelector(".building-head h2")).fontFamily,
  }));
  check("1440: no horizontal scroll", h1440.overflow <= 0, `scrollWidth-innerWidth=${h1440.overflow}`);
  check("1440: 3 buildings, 12 tenants, total ₹89,000", h1440.buildings === 3 && h1440.rows === 12 && /89,000/.test(h1440.total || ""), JSON.stringify({ b: h1440.buildings, r: h1440.rows, total: h1440.total }));
  check("1440: promised figure shown separately (₹8,000, 1 promise)", /8,000/.test(h1440.promised || "") && /1 promise/.test(h1440.promised || ""), h1440.promised);
  check("1440: display font is Fraunces, body is Public Sans", /Fraunces/i.test(h1440.totalFont) && /Public Sans/i.test(h1440.bodyFont), `${h1440.totalFont} | ${h1440.bodyFont}`);
  check("1440: building headline font is Fraunces", /Fraunces/i.test(h1440.headline), h1440.headline);
  console.log(`INFO 1440: total font-size ${h1440.totalSize}px`);

  // ---------- 375 ----------
  const phone = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await phone.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("li.tenant", { timeout: 30000 });
  await page.screenshot({ path: "screenshots/board-375.png", fullPage: true });
  const h375 = await page.evaluate(() => {
    const targets = [...document.querySelectorAll("button, .btn, .refresh, .phone, summary")];
    const heights = targets.map((el) => Math.round(el.getBoundingClientRect().height));
    const labels = [...document.querySelectorAll("button.btn, button.refresh, summary.btn")].map((el) => ({
      text: (el.textContent || "").trim(),
      nowrap: getComputedStyle(el).whiteSpace === "nowrap",
      fits: el.scrollWidth <= el.clientWidth + 1,
    }));
    const overflows = [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > window.innerWidth + 0.5).map((el) => `${el.tagName}.${el.className}`);
    return {
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      minHeight: Math.min(...heights),
      targetCount: heights.length,
      badLabels: labels.filter((l) => !(l.nowrap && l.fits)),
      overflows: overflows.slice(0, 5),
      total: document.querySelector("[data-testid=total-to-collect]")?.textContent?.trim(),
      rows: document.querySelectorAll("li.tenant").length,
      columns: new Set([...document.querySelectorAll("li.tenant")].map((el) => Math.round(el.getBoundingClientRect().left))).size,
    };
  });
  check("375: nothing scrolls sideways", h375.scrollWidth <= h375.innerWidth, `scrollWidth=${h375.scrollWidth} innerWidth=${h375.innerWidth}`);
  check("375: no element extends past the right edge", h375.overflows.length === 0, h375.overflows.join(", "));
  check("375: one column of tenant cards", h375.columns === 1, `distinct left offsets=${h375.columns}`);
  check("375: every button/link/summary target is at least 44px tall", h375.minHeight >= 44, `min=${h375.minHeight}px across ${h375.targetCount} targets`);
  check("375: every button label sits on one line and fits", h375.badLabels.length === 0, JSON.stringify(h375.badLabels));
  check("375: total shows ₹89,000 and 12 rows", /89,000/.test(h375.total || "") && h375.rows === 12, JSON.stringify({ total: h375.total, rows: h375.rows }));

  // ---------- Log a call on Fatima Sheikh, then reload to prove it persisted in Supabase ----------
  const fatima = page.locator('li.tenant[data-tenant="Fatima Sheikh"]');
  await fatima.getByRole("button", { name: "Log call" }).click();
  await page.waitForSelector(".notice", { timeout: 30000 });
  const afterCallNotice = (await page.locator(".notice").first().textContent()) || "";
  await page.waitForFunction(() => [...document.querySelectorAll("li.tenant")].find((li) => li.dataset.tenant === "Fatima Sheikh")?.textContent.includes("Stage: Called"), null, { timeout: 30000 });
  check("log call: notice shown and stage moves to Called", /Call logged for Fatima Sheikh/.test(afterCallNotice) && /Stage: Called/.test(await rowText(page, "Fatima Sheikh")), afterCallNotice.trim());
  check("log call: still to collect unchanged at ₹89,000", /89,000/.test((await page.locator("[data-testid=total-to-collect]").textContent()) || ""));

  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("li.tenant", { timeout: 30000 });
  check("log call: survives a page refresh (read back from Supabase)", /Stage: Called/.test(await rowText(page, "Fatima Sheikh")));

  // ---------- Log a promise on Deepa Nair ----------
  const deepa = page.locator('li.tenant[data-tenant="Deepa Nair"]');
  await deepa.locator("summary").click();
  await deepa.locator('input[name="promiseDate"]').fill("2026-12-24");
  await deepa.locator('input[name="promiseAmount"]').fill("6,500");
  await deepa.locator('input[name="note"]').fill("Salary on Friday");
  await deepa.locator("button[type=submit]").click();
  await page.waitForFunction(() => [...document.querySelectorAll("li.tenant")].find((li) => li.dataset.tenant === "Deepa Nair")?.textContent.includes("Stage: Promised"), null, { timeout: 30000 });
  const deepaText = await rowText(page, "Deepa Nair");
  const promisedAfter = (await page.locator("[data-testid=promised-total]").textContent()) || "";
  check("log promise: stage moves to Promised with date and amount on screen", /Stage: Promised/.test(deepaText) && /24 Dec 2026/.test(deepaText) && /6,500/.test(deepaText), deepaText.replace(/\s+/g, " ").slice(0, 170));
  check("log promise: promised figure rises to ₹14,500 (2 promises); still to collect stays ₹89,000", /14,500/.test(promisedAfter) && /2 promises/.test(promisedAfter) && /89,000/.test((await page.locator("[data-testid=total-to-collect]").textContent()) || ""), promisedAfter.trim());

  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector("li.tenant", { timeout: 30000 });
  check("log promise: survives a page refresh (read back from Supabase)", /Stage: Promised/.test(await rowText(page, "Deepa Nair")));
  await page.screenshot({ path: "screenshots/board-375-after-actions.png", fullPage: true });
} finally {
  await browser.close();
}

console.log(`\n${failures === 0 ? "ALL UI CHECKS PASSED" : failures + " UI CHECK(S) FAILED"}`);
console.log("\nCleanup SQL to restore the two demo rows:\nupdate public.tenancies set stage='', promise_date=null, promise_amount_minor=null, note=null, last_action_at=null where tenant_name in ('Fatima Sheikh','Deepa Nair') and month='2026-12-01';");
process.exit(failures ? 1 : 0);
