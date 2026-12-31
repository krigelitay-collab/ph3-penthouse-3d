// Builds assets/pano_lights.webp from the daylight panorama: finds the real windows (small dark patches on bright
// facades) and switches a part of them on, plus street lamps between the buildings.
// usage (needs playwright): node tools/make_night_lights.mjs
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const A = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const b = await chromium.launch(), p = await b.newPage();
const url = await p.evaluate(async src => {
  const im = new Image(); im.src = src; await im.decode(); const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, W, H).data, N = W * H, L = new Float32Array(N), gr = new Float32Array(N), al = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const r = d[i * 4], q = d[i * 4 + 1], u = d[i * 4 + 2]; L[i] = 0.3 * r + 0.55 * q + 0.15 * u; gr[i] = q - Math.max(r, u); al[i] = d[i * 4 + 3]; }
  const blur = (a, R) => { const t = new Float32Array(N), o = new Float32Array(N); for (let y = 0; y < H; y++) { let s = 0; for (let x = -R; x <= R; x++) s += a[y * W + ((x + W) % W)]; for (let x = 0; x < W; x++) { t[y * W + x] = s / (2 * R + 1); s += a[y * W + (x + R + 1) % W] - a[y * W + (x - R + W) % W]; } }
    for (let x = 0; x < W; x++) { let s = 0; const at = y => t[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = -R; y <= R; y++) s += at(y); for (let y = 0; y < H; y++) { o[y * W + x] = s / (2 * R + 1); s += at(y + R + 1) - at(y - R); } } return o; };
  const m = blur(L, 5), mg = blur(gr, 6); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const o = g.createImageData(W, H), O = o.data, used = new Uint8Array(N); for (let i = 0; i < N; i++) O[i * 4 + 3] = 255;
  const pal = [[255, 190, 112], [255, 206, 140], [255, 176, 92], [255, 226, 184], [226, 234, 255]], put = (i, k, q) => { for (let e = 0; e < 3; e++) O[i * 4 + e] = Math.max(O[i * 4 + e], k[e] * q); };
  let win = 0, lamps = 0;
  for (let y = 2; y < H - 2; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (used[i] || al[i] < 235 || m[i] < 96 || mg[i] > 1.5 || L[i] > m[i] * 0.84) continue;
    const st = [i], cells = []; used[i] = 1; while (st.length && cells.length < 90) { const k = st.pop(); cells.push(k); for (const n of [k - 1, k + 1, k - W, k + W]) if (n > 0 && n < N && !used[n] && al[n] > 235 && L[n] < m[n] * 0.84) { used[n] = 1; st.push(n); } }
    if (cells.length > 80) continue;                                                       // a tree, a road or a shadow, not a window
    if (rnd() > 0.42) continue; const k = pal[Math.floor(rnd() * pal.length)], q = 0.35 + rnd() * 0.65; win++; for (const e of cells) put(e, k, q * (0.75 + rnd() * 0.25)); }
  for (let t = 0; t < N / 900; t++) { const i = Math.floor(rnd() * N), y = i / W | 0, x = i % W; if (al[i] < 250 || L[i] > 92 || y > H - 4 || y < 4) continue; lamps++; const near = y / H, R = near > 0.6 ? 2 : 1; for (let a = -R; a <= R; a++) for (let e = -R; e <= R; e++) put((y + a) * W + ((x + e + W) % W), [255, 172, 88], Math.max(0, 0.75 - 0.33 * Math.hypot(a, e))); }
  g.putImageData(o, 0, 0); return { url: c.toDataURL('image/webp', 0.82), W, H, win, lamps };
}, 'data:image/webp;base64,' + fs.readFileSync(path.join(A, 'pano_city.webp')).toString('base64'));
fs.writeFileSync(path.join(A, 'pano_lights.webp'), Buffer.from(url.url.split(',')[1], 'base64')); console.log(url.W, url.H, 'windows', url.win, 'lamps', url.lamps, 'bytes', fs.statSync(path.join(A, 'pano_lights.webp')).size); await b.close();
