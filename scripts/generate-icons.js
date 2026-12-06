const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// CRC32 table for PNG chunk encoding
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // Filter type 0 (None)
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(r1, g1, b1, a1, r2, g2, b2, a2) {
  const alpha2 = a2 / 255;
  const alpha1 = a1 / 255;
  const outA = alpha2 + alpha1 * (1 - alpha2);
  if (outA <= 0) return [0, 0, 0, 0];
  const r = (r2 * alpha2 + r1 * alpha1 * (1 - alpha2)) / outA;
  const g = (g2 * alpha2 + g1 * alpha1 * (1 - alpha2)) / outA;
  const b = (b2 * alpha2 + b1 * alpha1 * (1 - alpha2)) / outA;
  return [Math.round(r), Math.round(g), Math.round(b), Math.round(outA * 255)];
}

function insideRoundedRect(x, y, size, radius) {
  const cx = Math.abs(x - 0.5) * 2;
  const cy = Math.abs(y - 0.5) * 2;
  const half = 1 - radius * 2;
  const dx = Math.max(cx - half, 0);
  const dy = Math.max(cy - half, 0);
  return Math.hypot(dx, dy) <= radius * 2;
}

function insideRubElHizb(nx, ny, halfSize) {
  // Two overlapping squares: axis-aligned and 45-degree rotated
  const ax = Math.abs(nx);
  const ay = Math.abs(ny);
  const inSquare1 = ax <= halfSize && ay <= halfSize;
  const rx = (nx + ny) * Math.SQRT1_2;
  const ry = (nx - ny) * Math.SQRT1_2;
  const inSquare2 = Math.abs(rx) <= halfSize && Math.abs(ry) <= halfSize;
  return inSquare1 || inSquare2;
}

function sampleIconPixel(u, v) {
  // u, v in [0, 1]
  const inSquircle = insideRoundedRect(u, v, 1, 0.22);
  if (!inSquircle) return [0, 0, 0, 0];

  // Subtle emerald gradient from top-left (#148F6E) to bottom-right (#0A4637)
  const grad = 0.5 * u + 0.5 * v;
  let r = Math.round(20 * (1 - grad) + 10 * grad);
  let g = Math.round(143 * (1 - grad) + 70 * grad);
  let b = Math.round(110 * (1 - grad) + 55 * grad);
  let a = 255;

  // Inner subtle border ring
  const inInnerBg = insideRoundedRect(u, v, 1, 0.20) && u > 0.04 && u < 0.96 && v > 0.04 && v < 0.96;
  if (!inInnerBg) {
    [r, g, b, a] = blendPixel(r, g, b, a, 223, 180, 77, 150);
  }

  const nx = u - 0.5;
  const ny = v - 0.5;

  // Outer 8-pointed Islamic geometric star (Rub el Hizb) in warm gold (#DFB44D)
  const inOuterStar = insideRubElHizb(nx, ny, 0.285);
  const inInnerStarHole = insideRubElHizb(nx, ny, 0.235);
  if (inOuterStar && !inInnerStarHole) {
    [r, g, b, a] = blendPixel(r, g, b, a, 223, 180, 77, 245);
  } else if (inInnerStarHole) {
    // Rich dark emerald center medallion
    [r, g, b, a] = blendPixel(r, g, b, a, 8, 56, 44, 240);
  }

  // Crescent moon inside the medallion
  const moonDist = Math.hypot(nx - 0.015, ny);
  const cutoutDist = Math.hypot(nx + 0.055, ny + 0.02);
  if (moonDist <= 0.145 && cutoutDist > 0.125) {
    [r, g, b, a] = blendPixel(r, g, b, a, 247, 236, 200, 255);
  }

  // Small 4-point gleam star beside crescent
  const sx = nx + 0.068;
  const sy = ny + 0.025;
  const starDist = Math.abs(sx) + Math.abs(sy);
  if (starDist <= 0.042 || (Math.abs(sx) <= 0.018 && Math.abs(sy) <= 0.018)) {
    [r, g, b, a] = blendPixel(r, g, b, a, 247, 236, 200, 255);
  }

  return [r, g, b, a];
}

function renderIconRGBA(size, supersample = 4) {
  const rgba = Buffer.alloc(size * size * 4);
  const samples = supersample * supersample;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let sy = 0; sy < supersample; sy += 1) {
        for (let sx = 0; sx < supersample; sx += 1) {
          const u = (x + (sx + 0.5) / supersample) / size;
          const v = (y + (sy + 0.5) / supersample) / size;
          const [pr, pg, pb, pa] = sampleIconPixel(u, v);
          sr += pr * pa;
          sg += pg * pa;
          sb += pb * pa;
          sa += pa;
        }
      }
      const idx = (y * size + x) * 4;
      const avgA = sa / samples;
      if (sa > 0) {
        rgba[idx] = Math.round(sr / sa);
        rgba[idx + 1] = Math.round(sg / sa);
        rgba[idx + 2] = Math.round(sb / sa);
        rgba[idx + 3] = Math.round(avgA);
      } else {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
      }
    }
  }
  return rgba;
}

// Encode a 32-bit BGRA DIB entry for .ico (16, 32, 48px) for maximum Windows compatibility
function encodeBmpDibEntry(size, rgba) {
  const headerSize = 40;
  const xorSize = size * size * 4;
  const andRowStride = Math.ceil(size / 32) * 4;
  const andSize = andRowStride * size;
  const buf = Buffer.alloc(headerSize + xorSize + andSize);

  buf.writeUInt32LE(headerSize, 0);
  buf.writeInt32LE(size, 4);
  buf.writeInt32LE(size * 2, 8); // height * 2 (XOR + AND)
  buf.writeUInt16LE(1, 12); // planes
  buf.writeUInt16LE(32, 14); // bpp
  buf.writeUInt32LE(0, 16); // BI_RGB
  buf.writeUInt32LE(xorSize + andSize, 20);

  // Bottom-up BGRA pixels
  for (let y = 0; y < size; y += 1) {
    const srcRow = size - 1 - y;
    for (let x = 0; x < size; x += 1) {
      const sIdx = (srcRow * size + x) * 4;
      const dIdx = headerSize + (y * size + x) * 4;
      buf[dIdx] = rgba[sIdx + 2]; // B
      buf[dIdx + 1] = rgba[sIdx + 1]; // G
      buf[dIdx + 2] = rgba[sIdx]; // R
      buf[dIdx + 3] = rgba[sIdx + 3]; // A
    }
  }

  // AND mask (1 bit per pixel, 1 = transparent)
  const andOffset = headerSize + xorSize;
  for (let y = 0; y < size; y += 1) {
    const srcRow = size - 1 - y;
    for (let x = 0; x < size; x += 1) {
      const a = rgba[(srcRow * size + x) * 4 + 3];
      if (a < 128) {
        const byteIdx = andOffset + y * andRowStride + (x >> 3);
        buf[byteIdx] |= 0x80 >> (x & 7);
      }
    }
  }

  return buf;
}

function encodeICO(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(entries.length, 4);

  const dirEntries = [];
  let offset = 6 + entries.length * 16;

  for (const entry of entries) {
    const dir = Buffer.alloc(16);
    dir[0] = entry.size >= 256 ? 0 : entry.size;
    dir[1] = entry.size >= 256 ? 0 : entry.size;
    dir[2] = 0;
    dir[3] = 0;
    dir.writeUInt16LE(1, 4); // planes
    dir.writeUInt16LE(32, 6); // bit count
    dir.writeUInt32LE(entry.data.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirEntries.push(dir);
    offset += entry.data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.data)]);
}

function main() {
  const rootDir = path.resolve(__dirname, '..');
  const assetsDir = path.join(rootDir, 'assets');
  const buildDir = path.join(rootDir, 'build');
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.mkdirSync(buildDir, { recursive: true });

  const rgba16 = renderIconRGBA(16, 4);
  const rgba32 = renderIconRGBA(32, 4);
  const rgba48 = renderIconRGBA(48, 4);
  const rgba256 = renderIconRGBA(256, 2);

  const trayPng = encodePNG(32, 32, rgba32);
  const appPng = encodePNG(256, 256, rgba256);

  fs.writeFileSync(path.join(assetsDir, 'tray-icon.png'), trayPng);
  fs.writeFileSync(path.join(assetsDir, 'icon.png'), appPng);

  const ico = encodeICO([
    { size: 16, data: encodeBmpDibEntry(16, rgba16) },
    { size: 32, data: encodeBmpDibEntry(32, rgba32) },
    { size: 48, data: encodeBmpDibEntry(48, rgba48) },
    { size: 256, data: appPng },
  ]);
  fs.writeFileSync(path.join(buildDir, 'icon.ico'), ico);

  console.log('Generated icons:', {
    trayIconBytes: trayPng.length,
    appIconBytes: appPng.length,
    icoBytes: ico.length,
  });
}

main();
