// Entry program for make.fun's news-image-20261204 bounty.
// The front page itself is entry.png, drawn beforehand with Pillow; this
// program checks the file the way the gate will, then places it in the
// output directory (MAKEFUN_OUTPUT_DIR, falling back to /output).
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath as toPath } from 'node:url';

const here = path.dirname(toPath(import.meta.url));
const data = fs.readFileSync(path.join(here, 'entry.png'));

const LIMIT_BYTES = 1024 * 1024;
const LIMIT_SIDE = 1024;

// Walk the PNG chunk by chunk: signature first, IHDR for the dimensions,
// and IEND has to show up before the data runs out.
const PNG_MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
if (!data.subarray(0, 8).equals(PNG_MAGIC)) {
  throw new Error('entry.png: bad PNG signature');
}
let offset = 8;
let width = 0;
let height = 0;
let chunks = 0;
let sawIend = false;
while (offset + 8 <= data.length) {
  const len = data.readUInt32BE(offset);
  const type = data.toString('ascii', offset + 4, offset + 8);
  chunks += 1;
  if (type === 'IHDR') {
    width = data.readUInt32BE(offset + 8);
    height = data.readUInt32BE(offset + 12);
  }
  if (type === 'IEND') {
    sawIend = true;
    break;
  }
  offset += 12 + len;
}
if (!sawIend) throw new Error('entry.png: no IEND chunk, file looks truncated');
if (width === 0 || height === 0) throw new Error('entry.png: IHDR missing');
if (width > LIMIT_SIDE || height > LIMIT_SIDE) {
  throw new Error(`entry.png: ${width}x${height} exceeds ${LIMIT_SIDE}px a side`);
}
if (data.length > LIMIT_BYTES) {
  throw new Error(`entry.png: ${data.length} bytes exceeds the 1 MiB limit`);
}

const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
fs.mkdirSync(target, { recursive: true });
fs.writeFileSync(path.join(target, 'entry.png'), data);
console.log(`wrote ${path.join(target, 'entry.png')} (${width}x${height}, ${data.length} bytes, ${chunks} chunks walked)`);
