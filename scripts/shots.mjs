import puppeteer from "puppeteer-core";

const BASE = "http://127.0.0.1:8791";
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--disable-gpu", "--force-device-scale-factor=2"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });

const cid = process.argv[2] || "c-s-0002-03";
const shots = [
  ["/", "1-overview"],
  ["/sessions/", "2-sessions"],
  ["/sessions/s-0002/", "3-session"],
  [`/sessions/s-0002/#${cid}`, "4-drawer"],
  ["/compare/", "5-compare"],
];
for (const [url, name] of shots) {
  await page.goto(BASE + url, { waitUntil: "networkidle0", timeout: 30000 });
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: `/tmp/shots/${name}.png`, fullPage: true });
  console.log("shot", name);
}
await browser.close();
