const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:4181/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const t = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '家电'); if (t) t.click(); });
  await page.waitForTimeout(800);
  const r1 = await page.evaluate(() => ({
    subtabs: [...document.querySelectorAll('button')].map(b => b.textContent.trim()).filter(t => t && t.length < 8),
    cards: [...document.querySelectorAll('.projects__card-title')].map(t => t.textContent.trim()),
    expand: !!document.querySelector('button.projects__expand'),
  }));
  console.log(JSON.stringify(r1, null, 1));
  await browser.close();
})();
