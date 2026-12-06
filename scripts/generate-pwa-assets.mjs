import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function createPng(width, height, pixelFn) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 2; // RGB

  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    raw[rowOffset] = 0; // filtro None
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixelFn(x, y, width, height);
      const idx = rowOffset + 1 + x * 3;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
    }
  }

  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function drawIcon(x, y, w, h, maskable = false) {
  const pad = maskable ? w * 0.16 : w * 0.08;
  const inBox = x >= pad && x <= w - pad && y >= pad && y <= h - pad;
  if (!inBox) return [12, 16, 24]; // #0c1018

  const t = (x + y) / (w + h);
  const r = Math.round(139 * (1 - t) + 79 * t);
  const g = Math.round(124 * (1 - t) + 69 * t);
  const b = Math.round(255 * (1 - t) + 189 * t);
  return [r, g, b];
}

function drawScreenshot(x, y, w, h) {
  const margin = Math.round(w * 0.06);
  const cardTop = Math.round(h * 0.12);
  const cardBottom = Math.round(h * 0.42);
  if (x >= margin && x <= w - margin && y >= cardTop && y <= cardBottom) {
    return [67, 58, 130]; // #433a82
  }
  return [12, 16, 24]; // #0c1018
}

fs.mkdirSync("public/icons", { recursive: true });
fs.mkdirSync("public/screenshots", { recursive: true });

fs.writeFileSync("public/icons/icon-192.png", createPng(192, 192, drawIcon));
fs.writeFileSync("public/icons/icon-512.png", createPng(512, 512, drawIcon));
fs.writeFileSync(
  "public/icons/icon-maskable-512.png",
  createPng(512, 512, (x, y, w, h) => drawIcon(x, y, w, h, true))
);
fs.writeFileSync(
  "public/screenshots/mobile.png",
  createPng(540, 960, drawScreenshot)
);
fs.writeFileSync(
  "public/screenshots/desktop.png",
  createPng(1280, 720, drawScreenshot)
);

console.log("Ícones e screenshots PWA criados com sucesso em public/!");