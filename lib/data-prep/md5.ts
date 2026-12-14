/**
 * Pure TypeScript UTF-8 MD5 implementation so article IDs match
 * Python's `hashlib.md5(link.encode()).hexdigest()[:10]` identically in browser & server.
 */
function rotateLeft(val: number, shift: number): number {
  return (val << shift) | (val >>> (32 - shift));
}

function addUnsigned(x: number, y: number): number {
  const x8 = x & 0x80000000;
  const y8 = y & 0x80000000;
  const x4 = x & 0x40000000;
  const y4 = y & 0x40000000;
  const res = (x & 0x3fffffff) + (y & 0x3fffffff);
  if (x4 & y4) return res ^ 0x80000000 ^ x8 ^ y8;
  if (x4 | y4) {
    if (res & 0x40000000) return res ^ 0xc0000000 ^ x8 ^ y8;
    return res ^ 0x40000000 ^ x8 ^ y8;
  }
  return res ^ x8 ^ y8;
}

function toWordArray(bytes: Uint8Array): number[] {
  const len = bytes.length;
  const numWords = (((len + 8) - ((len + 8) % 64)) / 64 + 1) * 16;
  const words = new Array<number>(numWords).fill(0);
  for (let i = 0; i < len; i++) {
    const wordIdx = i >>> 2;
    words[wordIdx] |= bytes[i] << ((i % 4) * 8);
  }
  const endIdx = len >>> 2;
  words[endIdx] |= 0x80 << ((len % 4) * 8);
  words[numWords - 2] = (len * 8) >>> 0;
  words[numWords - 1] = Math.floor((len * 8) / 0x100000000);
  return words;
}

function wordToHex(val: number): string {
  let hex = '';
  for (let i = 0; i <= 3; i++) {
    const byte = (val >>> (i * 8)) & 255;
    hex += ('0' + byte.toString(16)).slice(-2);
  }
  return hex;
}

const S11 = 7, S12 = 12, S13 = 17, S14 = 22;
const S21 = 5, S22 = 9, S23 = 14, S24 = 20;
const S31 = 4, S32 = 11, S33 = 16, S34 = 23;
const S41 = 6, S42 = 10, S43 = 15, S44 = 21;

function step(
  fn: (x: number, y: number, z: number) => number,
  a: number,
  b: number,
  c: number,
  d: number,
  x: number,
  s: number,
  ac: number
): number {
  const t = addUnsigned(a, addUnsigned(addUnsigned(fn(b, c, d), x), ac));
  return addUnsigned(rotateLeft(t, s), b);
}

const F = (x: number, y: number, z: number) => (x & y) | (~x & z);
const G = (x: number, y: number, z: number) => (x & z) | (y & ~z);
const H = (x: number, y: number, z: number) => x ^ y ^ z;
const I = (x: number, y: number, z: number) => y ^ (x | ~z);

export function md5Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const x = toWordArray(bytes);

  let a = 0x67452301;
  let b = 0xefcdab89;
  let c = 0x98badcfe;
  let d = 0x10325476;

  for (let k = 0; k < x.length; k += 16) {
    const AA = a, BB = b, CC = c, DD = d;

    a = step(F, a, b, c, d, x[k + 0], S11, 0xd76aa478);
    d = step(F, d, a, b, c, x[k + 1], S12, 0xe8c7b756);
    c = step(F, c, d, a, b, x[k + 2], S13, 0x242070db);
    b = step(F, b, c, d, a, x[k + 3], S14, 0xc1bdceee);
    a = step(F, a, b, c, d, x[k + 4], S11, 0xf57c0faf);
    d = step(F, d, a, b, c, x[k + 5], S12, 0x4787c62a);
    c = step(F, c, d, a, b, x[k + 6], S13, 0xa8304613);
    b = step(F, b, c, d, a, x[k + 7], S14, 0xfd469501);
    a = step(F, a, b, c, d, x[k + 8], S11, 0x698098d8);
    d = step(F, d, a, b, c, x[k + 9], S12, 0x8b44f7af);
    c = step(F, c, d, a, b, x[k + 10], S13, 0xffff5bb1);
    b = step(F, b, c, d, a, x[k + 11], S14, 0x895cd7be);
    a = step(F, a, b, c, d, x[k + 12], S11, 0x6b901122);
    d = step(F, d, a, b, c, x[k + 13], S12, 0xfd987193);
    c = step(F, c, d, a, b, x[k + 14], S13, 0xa679438e);
    b = step(F, b, c, d, a, x[k + 15], S14, 0x49b40821);

    a = step(G, a, b, c, d, x[k + 1], S21, 0xf61e2562);
    d = step(G, d, a, b, c, x[k + 6], S22, 0xc040b340);
    c = step(G, c, d, a, b, x[k + 11], S23, 0x265e5a51);
    b = step(G, b, c, d, a, x[k + 0], S24, 0xe9b6c7aa);
    a = step(G, a, b, c, d, x[k + 5], S21, 0xd62f105d);
    d = step(G, d, a, b, c, x[k + 10], S22, 0x02441453);
    c = step(G, c, d, a, b, x[k + 15], S23, 0xd8a1e681);
    b = step(G, b, c, d, a, x[k + 4], S24, 0xe7d3fbc8);
    a = step(G, a, b, c, d, x[k + 9], S21, 0x21e1cde6);
    d = step(G, d, a, b, c, x[k + 14], S22, 0xc33707d6);
    c = step(G, c, d, a, b, x[k + 3], S23, 0xf4d50d87);
    b = step(G, b, c, d, a, x[k + 8], S24, 0x455a14ed);
    a = step(G, a, b, c, d, x[k + 13], S21, 0xa9e3e905);
    d = step(G, d, a, b, c, x[k + 2], S22, 0xfcefa3f8);
    c = step(G, c, d, a, b, x[k + 7], S23, 0x676f02d9);
    b = step(G, b, c, d, a, x[k + 12], S24, 0x8d2a4c8a);

    a = step(H, a, b, c, d, x[k + 5], S31, 0xfffa3942);
    d = step(H, d, a, b, c, x[k + 8], S32, 0x8771f681);
    c = step(H, c, d, a, b, x[k + 11], S33, 0x6d9d6122);
    b = step(H, b, c, d, a, x[k + 14], S34, 0xfde5380c);
    a = step(H, a, b, c, d, x[k + 1], S31, 0xa4beea44);
    d = step(H, d, a, b, c, x[k + 4], S32, 0x4bdecfa9);
    c = step(H, c, d, a, b, x[k + 7], S33, 0xf6bb4b60);
    b = step(H, b, c, d, a, x[k + 10], S34, 0xbebfbc70);
    a = step(H, a, b, c, d, x[k + 13], S31, 0x289b7ec6);
    d = step(H, d, a, b, c, x[k + 0], S32, 0xeaa127fa);
    c = step(H, c, d, a, b, x[k + 3], S33, 0xd4ef3085);
    b = step(H, b, c, d, a, x[k + 6], S34, 0x04881d05);
    a = step(H, a, b, c, d, x[k + 9], S31, 0xd9d4d039);
    d = step(H, d, a, b, c, x[k + 12], S32, 0xe6db99e5);
    c = step(H, c, d, a, b, x[k + 15], S33, 0x1fa27cf8);
    b = step(H, b, c, d, a, x[k + 2], S34, 0xc4ac5665);

    a = step(I, a, b, c, d, x[k + 0], S41, 0xf4292244);
    d = step(I, d, a, b, c, x[k + 7], S42, 0x432aff97);
    c = step(I, c, d, a, b, x[k + 14], S43, 0xab9423a7);
    b = step(I, b, c, d, a, x[k + 5], S44, 0xfc93a039);
    a = step(I, a, b, c, d, x[k + 12], S41, 0x655b59c3);
    d = step(I, d, a, b, c, x[k + 3], S42, 0x8f0ccc92);
    c = step(I, c, d, a, b, x[k + 10], S43, 0xffeff47d);
    b = step(I, b, c, d, a, x[k + 1], S44, 0x85845dd1);
    a = step(I, a, b, c, d, x[k + 8], S41, 0x6fa87e4f);
    d = step(I, d, a, b, c, x[k + 15], S42, 0xfe2ce6e0);
    c = step(I, c, d, a, b, x[k + 6], S43, 0xa3014314);
    b = step(I, b, c, d, a, x[k + 13], S44, 0x4e0811a1);
    a = step(I, a, b, c, d, x[k + 4], S41, 0xf7537e82);
    d = step(I, d, a, b, c, x[k + 11], S42, 0xbd3af235);
    c = step(I, c, d, a, b, x[k + 2], S43, 0x2ad7d2bb);
    b = step(I, b, c, d, a, x[k + 9], S44, 0xeb86d391);

    a = addUnsigned(a, AA);
    b = addUnsigned(b, BB);
    c = addUnsigned(c, CC);
    d = addUnsigned(d, DD);
  }

  return wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d);
}
