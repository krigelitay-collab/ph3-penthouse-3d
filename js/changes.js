// "What changed": the two layouts side by side, drawn from the same numbers the pictures were rendered from, and what each change gives.
import * as A from './plan.js';
import * as B from './plan-new.js';
const n = v => +v.toFixed(3);
const bar = ([a, b, c, d, t], k) => Math.abs(c - a) > Math.abs(d - b) ? `<rect class="${k}" x="${n(a)}" y="${n(b - t / 2)}" width="${n(c - a)}" height="${n(t)}"/>` : `<rect class="${k}" x="${n(a - t / 2)}" y="${n(b)}" width="${n(t)}" height="${n(d - b)}"/>`;
const box = rs => rs.map(([a, b, c, d]) => `M${a} ${b}H${c}V${d}H${a}Z`).join('');
// [which side the door opens to, hinge at the far end] by wall and start of the opening
const SWING = { '10:9.5': [-1, 0], '14:11.6': [-1, 0], '14:14.82': [-1, 1], '14:16.8': [-1, 1], '15:16.81': [-1, 1], '15:17.95': [-1, 1], '17:3.45': [1, 0], '18:17.95': [-1, 1], '22:13.82': [1, 0], '22:15.68': [1, 1], '22:14.92': [1, 0], '27:15.7': [1, 1], '27:14.92': [1, 0], '26:4.55': [0, 0], '34:17.55': [1, 1] };
function leaf(w, a, b, [s, far]) {
  if (!s) return `<path class="dr" d="M${w[0]} ${a}V${n(b + (b - a))}"/>`;   // sliding
  const L = n(b - a), h = far ? b : a, o = far ? a : b, hor = Math.abs(w[2] - w[0]) > Math.abs(w[3] - w[1]);
  return hor ? `<path class="dr" d="M${h} ${w[1]}V${n(w[1] + s * L)}A${L} ${L} 0 0 ${(s > 0) === !far ? 0 : 1} ${o} ${w[1]}"/>` : `<path class="dr" d="M${w[0]} ${h}H${n(w[0] + s * L)}A${L} ${L} 0 0 ${(s > 0) === !far ? 1 : 0} ${w[0]} ${o}"/>`;
}
function draw(P, hot, lines, marks, names, title) {
  let s = P.rooms.filter(r => !['terrace', 'lobby_', 'core'].includes(r.id) && !(P === A && r.id === 'lobby')).map(r => `<path class="${hot.includes(r.id) ? 'hot' : 'fl'}" d="${box(r.rects)}"/>`).join('');
  P.walls.forEach((w, i) => {
    if (w[5] === 'low' || i > 28 && i < 34) return; const hor = Math.abs(w[2] - w[0]) > Math.abs(w[3] - w[1]), k = w[5] === 'mamad' || i === 18 ? 'sw' : 'w', seg = (a, b, c, t = w[4]) => hor ? bar([a, w[1], b, w[1], t], c) : bar([w[0], a, w[0], b, t], c);
    let at = hor ? w[0] : w[1]; for (const o of P.openings.filter(o => o[0] === i).sort((x, y) => x[1] - y[1])) { if (o[1] > at) s += seg(at, o[1], k); if (o[3] === 'win' || o[3] === 'slide') s += seg(o[1], o[2], 'gl', .09); else if (SWING[i + ':' + o[1]]) s += leaf(w, o[1], o[2], SWING[i + ':' + o[1]]); at = o[2]; }
    const e = hor ? w[2] : w[3]; if (e > at) s += seg(at, e, k);
  });
  s += lines.map(l => `<path class="ln" d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}"/>`).join('') + names.map(([x, z, t]) => `<text class="nm" x="${x}" y="${z}">${t}</text>`).join('') + marks.map(([x, z, i]) => `<g class="no"><circle cx="${x}" cy="${z}" r=".66"/><text x="${x}" y="${n(z + .34)}">${i}</text></g>`).join('');
  return `<svg viewBox="-.5 -1 23.1 10.9" role="img" aria-label="${title}">${s}</svg>`;
}
const today = draw(A, ['bed1', 'bed3', 'shower', 'bath', 'powder'], [[9.57, .25, 9.57, 3.31], [9.6, 3.31, 12.49, 3.31], [15.88, 1.625, 18.82, 1.625], [13.57, 4.42, 13.57, 6.25]],
  [[11.06, 1.75, 1], [20.54, 4.8, 3], [17.35, .55, 3], [15.97, 5.9, 4], [14.18, 5.35, 5]], [[4.2, 6.3, 'סלון'], [2.3, 3.1, 'אוכל'], [6.5, 1.2, 'מטבח'], [9.1, 4.9, 'כניסה'], [14.18, 1.5, 'חדר 2'], [20.5, 1.5, 'הורים'], [19.45, 8.1, 'ממ״ד']], 'התוכנית היום');
const next = draw(B, ['kitchen', 'living', 'dress', 'mbath', 'msuite', 'sshower', 'lobby', 'gshower'], [[15.88, 2.15, 17.9, 2.15], [13.05, 4.42, 13.05, 6.25], [17.2, 4.36, 17.5, 4.36], [18.4, 4.36, 18.87, 4.36], [15.81, 4.42, 15.81, 7.41]],
  [[11.0, 1.75, 1], [3.3, 5.9, 2], [20.54, 4.8, 3], [17.35, .8, 3], [19.45, 7.9, 4], [16.45, 5.9, 4], [13.9, 5.35, 5]], [[4.9, 1.8, 'אוכל'], [8.0, 1.3, 'מטבח'], [9.1, 4.9, 'כניסה'], [14.18, 1.5, 'חדר 2'], [20.5, 1.5, 'הורים']], 'התוכנית החדשה');
export const html = `<h2 id="whyh">מה השתנה בתוכנית</h2>
<div class="two"><figure><figcaption>היום</figcaption>${today}</figure><figure><figcaption>החדשה</figcaption>${next}</figure></div>
<p class="key"><span><i class="a"></i>קיר שיורד</span><span><i class="b"></i>קיר חדש</span><span><i class="c"></i>קירות הממ״ד, בלי שינוי</span></p>
<ol>
<li><b>חדר 1 נפתח אל המטבח.</b> המטבח גדל מ־19.6 ל־24 מ״ר, עם אי גדול וספסל ליד החלון.</li>
<li><b>סלון של 42.9 מ״ר במקום 31.4.</b> חלק מהתוספת הגיע מפינת האוכל, שירדה מ־15.4 ל־10.9 מ״ר ועדיין מושיבה עשרה.</li>
<li><b>סוויטת הורים של 31.5 מ״ר.</b> חדר 3 הופך לחדר ארונות עם חלון, וחדר הרחצה גדל מ־6 ל־7.6 מ״ר ומקבל אמבטיה.</li>
<li><b>סוויטה בממ״ד.</b> מבואה ומקלחת צמודה של 3.7 מ״ר, מחוץ לבטון. דלת ההדף והקירות נשארים במקום.</li>
<li><b>מקלחת לאורחים.</b> שירותי האורחים גדלים מ־2 ל־3 מ״ר, ולחדר השירות נכנסים ישר מהמסדרון.</li>
</ol>
<p class="sum">השטח הציבורי גדל מ־79.7 ל־88.6 מ״ר. המחיר הוא שני חדרי שינה: נשארים שלושה, במקום חמישה כולל הממ״ד.</p>
<p class="cav">זו הצעה להמחשה. לפני שמזיזים קיר או קו מים, אדריכל ומהנדס צריכים לבדוק עמודים, צנרת, שיפועים ואוורור, ולברר אילו אישורים נדרשים.</p>`;
