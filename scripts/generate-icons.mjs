import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// 16x16 mint pixel fridge icon matching public/icon.svg
const PALETTE = {
  b: [0xef, 0xe4, 0xcf, 0xff], // warm cream bg
  o: [0x3a, 0x28, 0x35, 0xff], // dark plum outline
  m: [0xa8, 0xe0, 0xc8, 0xff], // mint outer
  l: [0xce, 0xf1, 0xe0, 0xff], // mint highlight
  s: [0x7e, 0xc4, 0xa8, 0xff], // mint shade
  h: [0xff, 0xfa, 0xf0, 0xff], // handle highlight
  y: [0xf7, 0xd6, 0x6d, 0xff], // magnet note
  r: [0xe8, 0x6e, 0x6e, 0xff], // red magnet pin
};

const GRID = [
  'bbbbbbbbbbbbbbbb',
  'bbbboooooooobbbb',
  'bbbolmmmmmmsobbb',
  'bbbolmmmrrmsobbb',
  'bbbolhmyyymsObbb'.toLowerCase(),
  'bbbolhmyyymsobbb',
  'bbbolhmmmmmsObbb'.toLowerCase(),
  'bbbolmmmmmmsobbb',
  'bbbolmmmmmmsobbb',
  'bbboooooooobobbb'.replace('bo', 'oo'),
  'bbbolmmmmmmsobbb',
  'bbbolhmmmmmsObbb'.toLowerCase(),
  'bbbolhmmmmmsObbb'.toLowerCase(),
  'bbbolmmmmmmsobbb',
  'bbbboooooooobbbb',
  'bbbboobbbboobbbb',
];

// Double-check exact 16x16 rows explicitly
const CLEAN_GRID = [
  'bbbbbbbbbbbbbbbb',
  'bbbboooooooobbbb',
  'bbbolmmmmmmsobbb',
  'bbbolmmmrrmsobbb',
  'bbbolhmyyymsobbb',
  'bbbolhmyyymsobbb',
  'bbbolhmmmmmsObbb'.toLowerCase(),
  'bbbolmmmmmmsobbb',
  'bbbolmmmmmmsobbb',
  'bbbooooooooobbbb',
  'bbbolmmmmmmsobbb',
  'bbbolhmmmmmsObbb'.toLowerCase(),
  'bbbolhmmmmmsObbb'.toLowerCase(),
  'bbbolmmmmmmsobbb',
  'bbbboooooooobbbb',
  'bbbboobbbboobbbb',
];

// Keep only CLEAN_GRID
void GRID;

// Build CRC32 lookup table
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type 0 (None)
    const gy = Math.min(15, Math.floor((y * 16) / size));
    const gridRow = CLEAN_GRID[gy];
    for (let x = 0; x < size; x++) {
      const gx = Math.min(15, Math.floor((x * 16) / size));
      const rgba = PALETTE[gridRow[gx]] ?? PALETTE.b;
      const idx = rowStart + 1 + x * 4;
      raw[idx] = rgba[0];
      raw[idx + 1] = rgba[1];
      raw[idx + 2] = rgba[2];
      raw[idx + 3] = rgba[3];
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

// Validate CLEAN_GRID
if (CLEAN_GRID.length !== 16) throw new Error('Grid must be 16 rows');
for (let y = 0; y < 16; y++) {
  if (CLEAN_GRID[y].length !== 16) {
    throw new Error(`Row ${y} width ${CLEAN_GRID[y].length} != 16`);
  }
  for (const ch of CLEAN_GRID[y]) {
    if (!PALETTE[ch]) throw new Error(`Unknown palette key: ${ch}`);
  }
}

const publicDir = path.resolve('public');
fs.mkdirSync(publicDir, { recursive: true });
for (const size of [192, 512]) {
  const outPath = path.join(publicDir, `icon-${size}.png`);
  fs.writeFileSync(outPath, encodePng(size));
  console.log(`Generated ${outPath} (${fs.statSync(outPath).size} bytes)`);
}
