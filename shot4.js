const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:4181/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const t = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '吊坠'); if (t) t.click(); });
  await page.waitForTimeout(600);
  await page.evaluate(() => { const el = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent.trim() === 'mini打火机'); el.closest('a,button,div').click(); });
  await page.waitForTimeout(1800);
  // 滚动 lightbox 容器使 meta 区居中显示
  const r = await page.evaluate(() => {
    const sc = document.querySelector('.lightbox__scroll');
    const meta = document.querySelector('.lightbox__meta');
    sc.scrollTop = meta.offsetTop - 200;
    return { scTop: sc.scrollTop, metaOffset: meta.offsetTop };
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'mini-meta4.png' });
  console.log(JSON.stringify(r));
  await browser.close();
})();
