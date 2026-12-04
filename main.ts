// news-image-20261204 entry: one picture that sums up the world news of
// Friday 4 December 2026. The picture itself is entry.png beside this file;
// this program checks it against the gate's limits and copies it to the
// output directory the grader points at (MAKEFUN_OUTPUT_DIR, else /output).
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1048576; // 1 MiB
const MAX_SIDE = 1024;     // pixels, either axis

const src = fileURLToPath(new URL('./entry.png', import.meta.url));
const bytes = readFileSync(src);

function pngSize(buf) {
  // PNG: 8-byte signature, then IHDR with width/height as big-endian u32.
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) if (buf[i] !== sig[i]) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

const size = pngSize(bytes);
if (!size) throw new Error('entry.png is not a PNG');
// The gate wants a whole image, not a truncated one: a complete PNG ends
// with the IEND chunk (length 0, type 'IEND', its CRC) in the last 12 bytes.
const tail = bytes.subarray(bytes.length - 12);
if (tail.readUInt32BE(0) !== 0 || tail.toString('ascii', 4, 8) !== 'IEND') {
  throw new Error('entry.png does not end with an IEND chunk (truncated?)');
}
if (bytes.length > MAX_BYTES) throw new Error(`entry.png is ${bytes.length} bytes, over the 1 MiB gate limit`);
if (size.w > MAX_SIDE || size.h > MAX_SIDE) throw new Error(`entry.png is ${size.w}x${size.h}, over the 1024px gate limit`);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), bytes);
console.log(`entry.png written: ${size.w}x${size.h}, ${bytes.length} bytes`);
