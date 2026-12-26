// Opens play/data/<dog>.bin (written by bake/extract.mjs). Works in a worker and in Node.
export async function unzip(buf) {
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')); return new Response(s).arrayBuffer();
}
export function open(ab) {
  const dv = new DataView(ab); if (dv.getUint32(0, true) !== 0x31474f44) throw new Error('not a dog file');
  const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, hl))), base = (8 + hl + 3) & ~3, A = head.arrays;
  const bytes = (n) => new Uint8Array(ab, base + A[n].off, A[n].len);
  const get = (name) => {
    const a = A[name]; if (!a) return null; const b = bytes(name);
    if (a.t === 'raw') return b.slice();
    if (a.t === 'idx') { const n = a.n, o = new Uint32Array(n); let p = 0; for (let i = 0; i < n; i++) { const z = (b[i] | (b[n + i] << 8) | (b[2 * n + i] << 16) | (b[3 * n + i] << 24)) >>> 0; p = (p + ((z >>> 1) ^ -(z & 1))) | 0; o[i] = p; } return o; }
    const { n, w } = a;
    if (a.t === 'u8') { if (w === 1) return b.slice(); const o = new Uint8Array(n * w); for (let c = 0; c < w; c++) for (let i = 0; i < n; i++) o[i * w + c] = b[c * n + i]; return o; }
    const o = new Float32Array(n * w); for (let c = 0; c < w; c++) { const k = (a.hi[c] - a.lo[c]) / a.lev[c], lo = a.lo[c]; let p = 0; if (a.t === 'q16') { const s = c * n * 2; for (let i = 0; i < n; i++) { p = (p + (b[s + i] | (b[s + n + i] << 8))) & 65535; o[i * w + c] = lo + p * k; } } else { const s = c * n; for (let i = 0; i < n; i++) { p = (p + b[s + i]) & 255; o[i * w + c] = lo + p * k; } } } return o;
  };
  return { head, get };
}
