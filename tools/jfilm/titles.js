// Renders the film's Hebrew title overlays as transparent 1080x1920 PNGs.
// usage: node titles.js <playwright-dir> <fonts-dir> <outdir>
const { chromium } = require(process.argv[2] + '/node_modules/playwright');
const F = process.argv[3], OUT = process.argv[4];
require('fs').mkdirSync(OUT, { recursive: true });
const font = (fam, file, w) => `@font-face{font-family:'${fam}';src:url(data:font/woff2;base64,${require('fs').readFileSync(F + '/' + file).toString('base64')}) format('woff2');font-weight:${w}}`;
const css = `
${font('Frank', 'frank-ruhl-libre/files/frank-ruhl-libre-hebrew-500-normal.woff2', 500)}
${font('Frank', 'frank-ruhl-libre/files/frank-ruhl-libre-latin-500-normal.woff2', 500)}
${font('Assistant', 'assistant/files/assistant-hebrew-400-normal.woff2', 400)}
${font('Assistant', 'assistant/files/assistant-hebrew-600-normal.woff2', 600)}
${font('Assistant', 'assistant/files/assistant-latin-600-normal.woff2', 600)}
*{margin:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;background:transparent;direction:rtl;font-family:Assistant,sans-serif;color:#fff;overflow:hidden}
.shade{position:absolute;inset:auto 0 0 0;height:760px;background:linear-gradient(to top,rgba(18,14,10,.62),rgba(18,14,10,0))}
.top{position:absolute;inset:0 0 auto 0;height:520px;background:linear-gradient(to bottom,rgba(18,14,10,.45),rgba(18,14,10,0))}
.lt{position:absolute;right:84px;left:84px;bottom:250px}
.n{font:500 92px/1.04 Frank,serif;letter-spacing:-.3px;text-shadow:0 2px 24px rgba(0,0,0,.35)}
.idx{font:600 26px/1 Assistant;color:#e9c89a;letter-spacing:6px;margin-bottom:20px;direction:ltr;text-align:right}
.hero{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:300px}
.hero .k{letter-spacing:4px;font-size:30px}
.hero .n{font-size:220px;line-height:1;letter-spacing:2px}
.hero .rule{margin:34px auto 30px}
.hero .d{font-size:40px;letter-spacing:1px}
.rule{width:96px;height:3px;background:#e9c89a;margin:30px 0 26px}
.a{font:600 46px/1.1 Assistant;color:#f3dcb8}
.d{font:400 34px/1.3 Assistant;color:rgba(255,255,255,.86);margin-top:10px;direction:rtl}
.ltr{direction:ltr;unicode-bidi:isolate;display:inline-block}
.k{font:600 30px/1 Assistant;color:rgba(255,255,255,.8);letter-spacing:.5px;margin-bottom:22px}
.intro{position:absolute;right:84px;left:84px;top:210px}
.intro .n{font-size:128px}
.stats{display:flex;gap:56px;margin-top:34px}
.stats b{display:block;font:500 88px/1 Frank,serif;color:#f3dcb8}
.stats span{font:400 32px/1.3 Assistant;color:rgba(255,255,255,.86)}
.end{position:absolute;inset:0;background:#efe7da;color:#2b2621;display:flex;flex-direction:column;justify-content:center;padding:0 96px}
.end .n{font-size:132px;text-shadow:none}
.end .rule{background:#a8875f}
.end .loc{font:400 42px/1.35 Assistant;color:#4a4238}
.end .stats b{color:#8a6a45}.end .stats span{color:#5d5348}
.end .note{position:absolute;bottom:120px;right:96px;left:96px;font:400 26px/1.4 Assistant;color:#7a7066}
`;
let I = 0;
const room = (n, a, d = '', k = '') => `<div class="shade"></div><div class="lt"><div class="idx">${String(++I).padStart(2, '0')} / 13</div>${k ? `<div class="k">${k}</div>` : ''}<div class="n">${n}</div><div class="rule"></div>${a ? `<div class="a">${a}</div>` : ''}${d ? `<div class="d">${d}</div>` : ''}</div>`;
const m2 = v => `<span class="ltr">${v}</span> מ״ר`;
const dim = v => `<span class="ltr">${v}</span> מ׳`;
const cards = {
  intro: `<div class="top" style="height:1000px;background:linear-gradient(to bottom,rgba(18,14,10,.55),rgba(18,14,10,.28) 55%,rgba(18,14,10,0))"></div><div class="hero"><div class="k">כפר אז״ר · רמת גן · קומה 22</div><div class="n ltr">PH3</div><div class="rule"></div><div class="d">פנטהאוז 6 חדרים · עיצוב יפנדי</div></div>`,
  entry: room('כניסה ומבואה', m2('12.4'), 'פתוחה ישירות אל החלל הציבורי'),
  living: room('סלון', m2('51.8'), `${dim('7.98 × 6.49')} · חלונות מרצפה לתקרה`),
  dining: room('פינת אוכל', 'עשרה מקומות ישיבה', `חלל ציבורי באורך ${dim('13.89')}`),
  kitchen: room('מטבח', m2('19.8'), 'אי מרכזי וחלון סרט לאורך הקיר'),
  master: room('סוויטת הורים', m2('21.6'), 'חדר שינה, חדר ארונות ומקלחת'),
  dressing: room('חדר ארונות', `מעבר באורך ${dim('6.24')}`, 'חלק מסוויטת ההורים'),
  ensuite: room('מקלחת הורים', m2('6.0'), dim('2.94 × 2.05')),
  kids: room('חדר ילדים', m2('11.8'), dim('3.15 × 3.75')),
  office: room('ממ״ד · חדר עבודה', m2('8.9'), dim('3.30 × 2.70')),
  bath: room('חדר רחצה', m2('6.7'), 'עם אמבטיה'),
  loggia: room('מרפסת מקורה', 'פינת אוכל ומטבח חוץ', 'תקרת עץ לאורך הקיר הסגור'),
  terrace: room('מרפסת גג', m2('83'), 'שקיעה מעל הפארק הלאומי וקו הרקיע'),
  night: room('ערב על הגג', '', 'אורות העיר מקומה 22'),
  end: `<div class="end"><div class="loc">קומה 22 · כפר אז״ר, רמת גן</div><div class="n">פנטהאוז PH3</div><div class="rule"></div><div class="stats"><div><b>6</b><span>חדרים</span></div><div><b>197.5</b><span>מ״ר דירה</span></div><div><b>83</b><span>מ״ר מרפסת</span></div></div><div class="note">הדמיה עצמאית להמחשה בלבד, לפי מידות תוכנית המכר. העיצוב, הריהוט והנוף אינם חלק מהמפרט ואינם חומר רשמי של היזם.</div></div>`,
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [k, html] of Object.entries(cards)) {
    await p.setContent(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: `${OUT}/${k}.png`, omitBackground: true });
  }
  await b.close();
  console.log(Object.keys(cards).join(' '));
})();
