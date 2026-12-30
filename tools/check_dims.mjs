// Compares the clear room sizes in js/plan.js with the labels printed on the sales plan (cm).
import { walls, floors, terraceEdges } from '../js/plan.js';
const W = i => walls[i];
// faces of a wall: centre ± thickness/2
const face = (i, side) => { const [x1, z1, x2, z2, t] = W(i); const vert = x1 === x2; const c = vert ? x1 : z1; return +(c + side * t / 2).toFixed(3); };
const rows = [
  ['מטבח (רוחב)', 'Kitchen', 631, null, face(2, +1), face(11, -1), null, null],
  ['חדר שינה 1', 'Bedroom', 286, 300, face(11, +1), face(12, -1), face(4, +1), face(14, -1)],
  ['חדר שינה 2', 'Bedroom', 315, 375, face(12, +1), face(13, -1), face(6, +1), face(14, -1)],
  ['מקלחת הורים', 'Shower', 294, 205, face(13, +1), face(16, -1), face(6, +1), face(15, -1)],
  ['חדר שינה הורים', 'Master', 315, 375, face(16, +1), face(7, -1), face(6, +1), face(14, -1)],
  ['מעבר ארונות הורים', 'Closets', 624, 155, face(13, +1), face(7, -1), face(15, +1), face(14, -1)],
  ['חדר שינה 3', 'Bedroom', 310, 288, face(17, +1), face(7, -1), face(14, +1), face(18, -1)],
  ['ממ״ד', 'Security room', 330, 270, face(19, +1), face(20, -1), face(18, +1), face(21, -1)],
  ['שירותי אורחים', 'Powder', 112, 176, face(23, +1), face(24, -1), face(22, +1), face(10, -1)],
  ['חדר רחצה', 'Bathroom', 223, 299, face(24, +1), face(26, -1), face(22, +1), face(27, -1)],
  ['חדר שירות', 'Service', 223, 175, face(25, +1), face(26, -1), face(27, +1), face(28, -1)],
  ['סלון (רוחב)', 'Living', 798, null, face(0, +1), face(9, -1), null, null],
  ['חלל ציבורי, קיר מערבי', 'West wall', null, 649, null, null, face(1, +1), face(8, -1)],
  ['מטבח עד חזית דרום', '813', null, 813, null, null, face(3, +1), face(8, -1)],
];
const out = [];
const NOTE = { Powder: 'עם קיר התקנה של 8 ס״מ: 176 בדיוק', Closets: 'שרשרת החדרים בחזית הצפונית מדויקת; 3 ס״מ הם עובי מסגרת' };
for (const [he, en, lw, ld, x1, x2, z1, z2] of rows) {
  const w = x1 != null ? Math.round((x2 - x1) * 100) : null, d = z1 != null ? Math.round((z2 - z1) * 100) : null;
  const dw = lw != null ? w - lw : null, dd = ld != null ? d - ld : null;
  out.push({ room: he, en, plan: `${lw ?? '—'} / ${ld ?? '—'}`, model: `${w ?? '—'} / ${d ?? '—'}`, diff: `${dw ?? '—'} / ${dd ?? '—'}`, ok: Math.abs(dw ?? 0) <= 1 && Math.abs(dd ?? 0) <= 1, note: NOTE[en] || '' });
}
// terrace area from the deck zones
const deck = floors.filter(f => f[4] === 'deck').reduce((a, f) => a + (f[2] - f[0]) * (f[3] - f[1]), 0);
out.push({ room: 'מרפסת', en: 'Terrace', plan: '83 מ״ר', model: deck.toFixed(1) + ' מ״ר', diff: (deck - 83).toFixed(1), ok: Math.abs(deck - 83) < 1.5 });
// gross flat area: outer faces bounding polygon approximated by floor zones + walls
const net = floors.filter(f => !['deck', 'out'].includes(f[4])).reduce((a, f) => a + (f[2] - f[0]) * (f[3] - f[1]), 0);
console.table(out);
console.log('net floor area (zones, may overlap slightly):', net.toFixed(1), 'm²  · plan gross 197.5 m² (includes walls)');
