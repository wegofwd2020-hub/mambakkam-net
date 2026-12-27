// Renders the weekly AGASTYA status images for Instagram and LinkedIn (1080x1350 at 2x).
// Usage: node agastya_card.js <input.json> <logo.svg> <output-dir>
// input.json: {"week_ending":"YYYY-MM-DD","headline":"...","change":"...",
//              "rows":[{"name":"...","status":"Operational|Stale|Failing|Unreachable","detail":"..."}]}
// Counts and statuses only: no advisory titles or IDs, IP addresses, hostnames or log content.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [input, logoFile, outDir] = process.argv.slice(2);
if (!outDir) throw new Error('usage: node agastya_card.js <input.json> <logo.svg> <output-dir>');
const data = JSON.parse(fs.readFileSync(input, 'utf8'));
const logo = fs.readFileSync(logoFile).toString('base64');
const colors = {
  Operational: ['#14633a', '#dcf2e3'],
  Stale: ['#7a4d00', '#fdecc4'],
  Failing: ['#9b1c1c', '#fbdede'],
  Unreachable: ['#3f4a55', '#e4e7eb'],
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const date = new Date(`${data.week_ending}T00:00:00Z`).toLocaleDateString('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const rows = data.rows.map((r) => {
  if (!colors[r.status]) throw new Error(`unknown status: ${r.status}`);
  const [fg, bg] = colors[r.status];
  return `<div class=r><div class=t><span>${esc(r.name)}</span><span class=s style="color:${fg};background:${bg}">● ${r.status}</span></div><div class=n>${esc(r.detail)}</div></div>`;
}).join('');
const page = (link) => `<meta charset=utf-8><style>
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;background:#f7f1e3;color:#123024;font-family:Inter,'DejaVu Sans',sans-serif;padding:64px 72px 0;display:flex;flex-direction:column}
.k{letter-spacing:8px;font-size:30px;color:#8a6418;font-weight:700}
h1{font-size:64px;line-height:1.15;margin:22px 0 14px}
.d{font-size:28px;color:#4b6357;margin-bottom:32px;line-height:1.4}
.r{background:#fff;border-left:10px solid #dca84b;border-radius:18px;padding:22px 30px;margin-bottom:16px}
.t{display:flex;justify-content:space-between;align-items:center;font-size:34px;font-weight:700}
.s{font-size:23px;border-radius:40px;padding:8px 18px}
.n{font-size:26px;color:#4b6357;margin-top:10px}
footer{margin:auto -72px 0;background:#123024;color:#f4ecdd;padding:28px 72px 30px;font-size:24px;line-height:1.6;flex-shrink:0}
.c{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
.c img{height:84px;max-width:520px}
.w{text-align:right;font-size:26px}.w b{color:#f6dc9a}
</style>
<div class=k>AGASTYA · WEEKLY STATUS</div><h1>${esc(data.headline)}</h1>
<div class=d>Week ending ${date} · ${esc(data.change)}</div>${rows}
<footer><div class=c><img src="data:image/svg+xml;base64,${logo}"><div class=w><b>Kaundinya Labs LLC</b><br>kaundinyalabs.com</div></div>AGASTYA is a read-only demo.<br>${link}</footer>`;

(async () => {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
    const links = {
      instagram: 'Full details: link in bio (agastya.mambakkam.net)',
      linkedin: 'Full details, live: https://agastya.mambakkam.net',
    };
    for (const [name, link] of Object.entries(links)) {
      await tab.setContent(page(link));
      // Fail rather than ship a clipped image: the last row must end above the footer.
      const fits = await tab.evaluate(() => {
        const last = [...document.querySelectorAll('.r')].pop().getBoundingClientRect();
        const foot = document.querySelector('footer').getBoundingClientRect();
        return last.bottom <= foot.top && foot.bottom <= 1350.5;
      });
      if (!fits) throw new Error(`${name}: content does not fit; shorten headline, change or detail text`);
      const file = path.join(outDir, `agastya-status-${data.week_ending}-${name}.png`);
      await tab.screenshot({ path: file });
      console.log(file);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
