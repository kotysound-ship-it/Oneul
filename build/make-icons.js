// 앱 아이콘(1024px)과 트레이 아이콘을 PNG 로 그린다. 외부 라이브러리 없이 zlib 만 사용.
// 실행: node build/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function png(w, h, px) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const sdRoundRect = (x, y, cx, cy, hw, hh, r) => { const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const sdSeg = (x, y, ax, ay, bx, by) => { const pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay; const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay))); return Math.hypot(pax - bax * h, pay - bay * h); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const cov = (d, aa) => Math.max(0, Math.min(1, 0.5 - d / aa));

function draw(S, fn) {
  const px = Buffer.alloc(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const c = fn(x + 0.5, y + 0.5);
    const i = (y * S + x) * 4;
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = c[3];
  }
  return png(S, S, px);
}

// 앱 아이콘: 초록 둥근 사각형, 흰 종이 위 체크, 오렌지 점(포커스)
function appIcon(S) {
  const u = S / 1024, aa = 1.2;
  const top = [16, 191, 124], bot = [4, 140, 88];
  return draw(S, (x, y) => {
    const bg = sdRoundRect(x, y, S / 2, S / 2, 420 * u, 420 * u, 190 * u);
    const a = cov(bg, aa);
    if (a <= 0) return [0, 0, 0, 0];
    let c = mix(top, bot, y / S);
    const paper = sdRoundRect(x, y, S / 2, S / 2 + 20 * u, 250 * u, 270 * u, 60 * u);
    c = mix(c, [255, 255, 255], cov(paper, aa) * 0.98);
    for (const ly of [-130, -40]) { const d = sdSeg(x, y, S / 2 - 150 * u, S / 2 + ly * u, S / 2 + 150 * u, S / 2 + ly * u) - 18 * u; c = mix(c, [210, 214, 221], cov(d, aa)); }
    const chk = Math.min(sdSeg(x, y, S / 2 - 120 * u, S / 2 + 110 * u, S / 2 - 30 * u, S / 2 + 190 * u), sdSeg(x, y, S / 2 - 30 * u, S / 2 + 190 * u, S / 2 + 140 * u, S / 2 + 20 * u)) - 34 * u;
    c = mix(c, [6, 169, 108], cov(chk, aa));
    const dot = Math.hypot(x - (S / 2 + 230 * u), y - (S / 2 - 250 * u)) - 78 * u;
    c = mix(c, [255, 96, 0], cov(dot, aa));
    return [c[0], c[1], c[2], Math.round(255 * a)];
  });
}

// 트레이 아이콘: 검정 템플릿(맥은 자동으로 밝기 반전)
function trayIcon(S) {
  const u = S / 32, aa = 1;
  return draw(S, (x, y) => {
    const ring = Math.abs(sdRoundRect(x, y, S / 2, S / 2, 12 * u, 12 * u, 5 * u)) - 1.6 * u;
    const chk = Math.min(sdSeg(x, y, 10 * u, 16.5 * u, 14 * u, 20.5 * u), sdSeg(x, y, 14 * u, 20.5 * u, 22 * u, 11.5 * u)) - 1.7 * u;
    const a = Math.max(cov(ring, aa), cov(chk, aa));
    return [0, 0, 0, Math.round(255 * a)];
  });
}

const out = path.join(__dirname, '..', 'src', 'assets');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(__dirname, 'icon.png'), appIcon(1024));
fs.writeFileSync(path.join(out, 'icon.png'), appIcon(512));
fs.writeFileSync(path.join(out, 'tray.png'), trayIcon(16));
fs.writeFileSync(path.join(out, 'tray@2x.png'), trayIcon(32));
console.log('icons written');
