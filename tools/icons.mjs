// Custom minimalist Swiss calendar & cross-deadline icon for ch-kuendigung (#f5f3ec & #a63429 on #2f5746 pine).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundRect(x, y, x1, y1, x2, y2, r) {
  if (x < x1 || x > x2 || y < y1 || y > y2) return false;
  const cx = x < x1 + r ? x1 + r : x > x2 - r ? x2 - r : x;
  const cy = y < y1 + r ? y1 + r : y > y2 - r ? y2 - r : y;
  return Math.hypot(x - cx, y - cy) <= r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const pad = n * 0.18;
  const r = n * 0.08;
  const headerBottom = n * 0.36;
  // Swiss cross centered inside calendar body
  const cx = n * 0.5;
  const cy = n * 0.59;
  const armLen = n * 0.14;
  const armHalf = n * 0.048;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      const inCard = inRoundRect(u, v, pad, pad, n - pad, n - pad, r);
      const inTopRingLeft = Math.abs(u - n * 0.34) < n * 0.028 && v >= n * 0.12 && v <= pad + n * 0.04;
      const inTopRingRight = Math.abs(u - n * 0.66) < n * 0.028 && v >= n * 0.12 && v <= pad + n * 0.04;
      const inCross =
        (Math.abs(u - cx) <= armHalf && Math.abs(v - cy) <= armLen) ||
        (Math.abs(v - cy) <= armHalf && Math.abs(u - cx) <= armLen);
      const inHeader = inCard && v <= headerBottom;
      const inDivider = inCard && Math.abs(v - headerBottom) < n * 0.015;

      let color = 0x2f5746;
      if (inTopRingLeft || inTopRingRight) {
        color = 0xf5f3ec;
      } else if (inCard) {
        if (inDivider) color = 0x2f5746;
        else if (inHeader) color = 0xd9a441;
        else if (inCross) color = 0xa63429;
        else color = 0xf5f3ec;
      }
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
