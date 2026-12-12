const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:4181/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1800);
  const r = await page.evaluate(() => ({
    buttons: [...document.querySelectorAll('button')].map(b => b.textContent.trim()).filter(t => t.length < 12),
    hasNing: [...document.querySelectorAll('*')].some(e => e.children.length === 0 && e.textContent.trim() === '凝翎'),
    cardTitles: [...document.querySelectorAll('.projects__card-title')].map(t => t.textContent.trim()),
  }));
  console.log(JSON.stringify(r, null, 1));
  await browser.close();
})();
