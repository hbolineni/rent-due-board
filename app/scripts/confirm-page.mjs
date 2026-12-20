// Opens the running app in headless Chrome and reports what the page actually shows.
// Run with the dev server up: node scripts/confirm-page.mjs

import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  headless: true,
});
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("li.tenant", { timeout: 30000 });
  const info = await page.evaluate(() => ({
    url: location.href,
    title: document.title,
    total: document.querySelector("[data-testid=total-to-collect]")?.textContent?.trim(),
    promised: document.querySelector("[data-testid=promised-total]")?.textContent?.trim(),
    buildings: [...document.querySelectorAll("section.building h2")].map((h) => h.textContent),
    tenants: [...document.querySelectorAll("li.tenant")].map((li) => li.dataset.tenant),
    firstRow: document.querySelector("li.tenant")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 130),
    failureCard: document.querySelector("[data-state='fetch-failed'], [data-state='missing-setting'], [data-state='empty']")?.textContent?.slice(0, 80) ?? null,
  }));
  console.log(JSON.stringify(info, null, 1));
  if (info.tenants.length === 0) process.exitCode = 1;
} finally {
  await browser.close();
}
