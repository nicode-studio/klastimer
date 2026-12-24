// Kleine "boetseer"-bibliotheek: vormen beschrijven als afstandsfunctie en er een glad mesh van maken (surface nets).
import * as THREE from 'three';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g);
}
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 3) * .15;
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  x -= cx; y -= cy; z -= cz; const k0 = Math.hypot(x / rx, y / ry, z / rz), k1 = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
};
export const cap = (x, y, z, a, b, r0, r1 = r0) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - lerp(r0, r1, t);
};
export function sculpt(f, lo, hi, step, color) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / step) + 1), [nx, ny, nz] = n, id = (i, j, k) => i + nx * (j + ny * k);
  const val = new Float32Array(nx * ny * nz), cell = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[id(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0;
    for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) {
      if (a >> b & 1) continue; const e = a | 1 << b, p = [a & 1, a >> 1 & 1, a >> 2 & 1];
      const va = val[id(i + p[0], j + p[1], k + p[2])], vb = val[id(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2 & 1))];
      if (va < 0 === vb < 0) continue; const t = va / (va - vb); p[b] += t; x += p[0]; y += p[1]; z += p[2]; c++;
    }
    if (c) { cell[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / c) * step, lo[1] + (j + y / c) * step, lo[2] + (k + z / c) * step); }
  }
  const S = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) for (let a = 0; a < 3; a++) {
    const o = id(i, j, k), v0 = val[o], v1 = val[o + S[a]]; if (v0 < 0 === v1 < 0) continue;
    const u = S[(a + 1) % 3], w = S[(a + 2) % 3], q = [cell[o - u - w], cell[o - w], cell[o], cell[o - u]]; if (q.includes(-1)) continue;
    v0 < 0 ? idx.push(q[0], q[1], q[2], q[0], q[2], q[3]) : idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const nor = new Float32Array(pos.length), col = new Float32Array(pos.length), e = step * .5, cc = new THREE.Color();
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2], v = V(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
    nor.set([v.x, v.y, v.z], i); if (color) { color(cc, x, y, z, v); col.set([cc.r, cc.g, cc.b], i); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (color) g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
// Kleur per punt op een bestaande geometrie
export function paint(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(c, p.getX(i), p.getY(i), p.getZ(i), n ? n.getY(i) : 1, i); a.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function merge(list) {
  const P = [], N = [], K = [], U = [], I = []; let o = 0, uv = list.every(g => g.attributes.uv);
  for (const g of list) {
    const p = g.attributes.position, ix = g.index; P.push(...p.array); N.push(...g.attributes.normal.array); K.push(...(g.attributes.color ? g.attributes.color.array : new Float32Array(p.count * 3).fill(1)));
    if (uv) U.push(...g.attributes.uv.array);
    if (ix) for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + o); else for (let i = 0; i < p.count; i++) I.push(i + o); o += p.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
