import puppeteer from "puppeteer-core";
const BASE = "http://127.0.0.1:8791";
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const shots = [
  ["/", "p1-overview-top", 0],
  ["/", "p2-overview-mid", 900],
  ["/sessions/", "p3-sessions", 0],
  ["/sessions/s-0002/", "p4-session", 300],
  [`/sessions/s-0002/#c-s-0002-03`, "p5-drawer", 0],
  ["/compare/", "p6-compare-top", 0],
  ["/compare/", "p7-compare-table", 950],
];
for (const [url, name, y] of shots) {
  await page.goto(BASE + url, { waitUntil: "networkidle0", timeout: 30000 });
  await new Promise((r) => setTimeout(r, 1400));
  if (y > 0) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await new Promise((r) => setTimeout(r, 400)); }
  await page.screenshot({ path: `/tmp/shots/${name}.png`, fullPage: false });
  console.log("shot", name);
}
await browser.close();
