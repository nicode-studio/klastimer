// Voorwerpen die in meer dan één wereld voorkomen: huisjes, schapen, takken en bloemen.
import * as THREE from 'three';
import { V, C, rng, lerp, smooth, noise, verf, voegSamen } from './hulp.js';

export const bol = (r, a = 24, b = 18) => new THREE.SphereGeometry(r, a, b);
export const cil = (a, b, h, n = 24, s = 1) => new THREE.CylinderGeometry(a, b, h, n, s);
export const doos = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// Buis die onderweg dunner wordt, voor stammen en takken.
export function tak(punten, r0, r1, n = 26, m = 12) {
  const c = new THREE.CatmullRomCurve3(punten.map(p => V(...p))), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position;
  for (let i = 0; i <= n; i++) {
    const o = c.getPointAt(i / n), t = i / n;
    for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j, a = j / m * 6.283, r = lerp(r0, r1, Math.pow(t, .7)) * (1 + .09 * Math.sin(a * 3 + t * 5) + .3 * smooth(.12, 0, t)); p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); }
  }
  g.computeVertexNormals();
  return verf(g, (k, x, y, z) => k.set('#7b5238').lerp(C('#a9794f'), noise(Math.atan2(z, x) * 4 + x * 5, y * 1.4)));
}

export function huisje(dak, muur = '#fff1d8', zaad = 1) {
  const l = [], R = rng(zaad), v = (g, k, x = 0, y = 0, z = 0) => l.push(verf(g.translate(x, y, z), k)), kd = C(dak), balk = '#8a5a3c';
  // gevel met een dak dat onderaan zwierig uitloopt
  const hoogte = z => 2.32 - 1.62 * Math.pow(Math.min(1.3, Math.abs(z)) / 1.12, .82) + .16 * smooth(.85, 1.3, Math.abs(z));
  const s = new THREE.Shape(); s.moveTo(-.86, 0); s.lineTo(.86, 0); for (let i = 0; i <= 16; i++) { const z = .86 - i / 16 * 1.72; s.lineTo(z, hoogte(z) - .06); } s.closePath();
  v(new THREE.ExtrudeGeometry(s, { depth: 2.1, bevelEnabled: false }).rotateY(Math.PI / 2), (c, x, y) => c.set(muur).lerp(C('#e2c9a2'), smooth(.45, 0, y) * .6 + noise(x * 3, y * 3) * .14), -1.05);
  v(doos(2.2, .16, 1.82), (c, x, y, z) => c.set('#b9ab98').lerp(C('#8f8374'), noise(x * 6, z * 6)), 0, .07, 0);
  for (const q of [-1, 1]) for (let i = 0; i < 11; i++) { // rijen dakpannen
    const z0 = i / 11 * 1.24 + .02, z1 = z0 + .19, y0 = hoogte(z0), y1 = hoogte(z1), a = Math.atan2(y0 - y1, z1 - z0);
    for (let j = 0; j < 15; j++) { const g = new THREE.SphereGeometry(.105, 7, 5).scale(.92, .3, 1.5); g.rotateX(q * (a - .1)); const f = .78 + R() * .34, warm = R() * .16;
      v(g, c => c.copy(kd).multiplyScalar(f).lerp(C('#f0b27a'), warm), -1.18 + (j + (i % 2) * .5) * .163, (y0 + y1) / 2 + .045, q * (z0 + z1) / 2); }
  }
  { const p = [], n = 20; for (let i = 0; i <= n; i++) { const z = -1.28 + i / n * 2.56; p.push([z, hoogte(z) + .02]); } for (let i = 0; i < n; i++) { const [za, ya] = p[i], [zb, yb] = p[i + 1], g = doos(2.4, .05, Math.hypot(zb - za, yb - ya) + .02); g.rotateX(-Math.atan2(yb - ya, zb - za)); v(g, c => c.copy(kd).multiplyScalar(.62), 0, (ya + yb) / 2 - .02, (za + zb) / 2); } }
  for (let j = 0; j < 13; j++) v(bol(.1, 9, 6).scale(1.25, .7, .8), c => c.copy(kd).multiplyScalar(.95), -1.14 + j * .19, 2.36, 0);
  v(doos(.34, .95, .34), (c, x, y, z) => c.set('#c58663').lerp(C('#96573f'), noise(x * 22, y * 13 + z * 9)), .6, 2.02, -.34); v(doos(.42, .09, .42), '#f1e2c8', .6, 2.52, -.34); for (const x of [-.08, .08]) v(cil(.06, .07, .16, 10), '#a4553c', .6 + x, 2.62, -.34);
  // vakwerk op de zijgevels
  for (const x of [-1.07, 1.07]) { v(doos(.05, .09, 1.6), balk, x, .95, 0); v(doos(.05, 1.9, .09), balk, x, 1.0, 0); for (const q of [-1, 1]) { const g = doos(.05, .8, .07); g.rotateX(q * .6); v(g, balk, x, 1.36, q * .3); v(doos(.05, .95, .09), balk, x, .5, q * .8); } }
  for (const x of [-1.02, 1.02]) v(doos(.1, .86, .06), balk, x, .5, .87);
  // deur met luifel en trapje
  v(doos(.5, .8, .05), '#e9d3ae', 0, .5, .87); v(doos(.4, .72, .07), '#3f8790', 0, .48, .88); for (const x of [-.1, .1]) v(doos(.012, .7, .08), '#2f6a72', x, .48, .882); v(bol(.028, 8, 6), '#ffd977', .13, .48, .93); v(cil(.09, .09, .08, 18).rotateX(Math.PI / 2), '#ffdf9a', 0, .68, .885);
  v(doos(.66, .09, .3), '#c9bba6', 0, .06, 1.05); v(doos(.5, .09, .2), '#d8cbb6', 0, .12, 1.0);
  for (const x of [-.66, .66]) { v(doos(.42, .44, .05), '#fffaf0', x, .6, .865); v(doos(.33, .35, .06), '#ffd58a', x, .6, .868); v(doos(.03, .35, .08), '#fffaf0', x, .6, .868); v(doos(.33, .03, .08), '#fffaf0', x, .62, .868); for (const q of [-1, 1]) v(doos(.13, .46, .04), '#4a9aa0', x + q * .285, .6, .88);
    v(doos(.5, .11, .15), '#a9683f', x, .33, .94); for (let i = 0; i < 11; i++) v(bol(.045 + R() * .02, 7, 5), ['#ff6f83', '#ffd24f', '#ffffff', '#ff9ec2', '#5fa04a', '#5fa04a'][R() * 6 | 0], x - .21 + i * .042, .41 + R() * .05, .93 + R() * .06); }
  return voegSamen(l);
}

export function schaap() {
  const l = [], R = rng(6), v = (g, k, x, y, z) => l.push(verf(g.translate(x, y, z), k));
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, u = R() * 2 - 1, q = Math.sqrt(1 - u * u); v(bol(.17, 10, 8), '#fffaf0', Math.cos(a) * q * .36, .55 + u * .2, Math.sin(a) * q * .23); }
  v(bol(.3, 14, 10), '#fffaf0', 0, .55, 0);
  for (const [x, z] of [[-.22, -.12], [-.22, .12], [.22, -.12], [.22, .12]]) v(cil(.04, .035, .35, 8), '#5b4a47', x, .17, z);
  const kop = [verf(bol(.15, 14, 10).scale(1.25, 1, .85), '#5b4a47'), verf(bol(.13, 10, 8).translate(-.08, .12, 0), '#fffaf0')];
  for (const z of [-1, 1]) kop.push(verf(bol(.06, 8, 6).scale(.6, .5, 1.5).translate(-.05, .05, z * .16), '#5b4a47'), verf(bol(.022, 8, 6).translate(.1, .05, z * .1), '#ffffff'));
  return [voegSamen(l), voegSamen(kop)];
}

export const bloem = (kleur, hart) => { const l = [verf(cil(.007, .01, .3, 5).translate(0, .15, 0), '#6da044')]; for (let i = 0; i < 6; i++) l.push(verf(bol(.045, 8, 5).scale(1.25, .35, .75).translate(.06, 0, 0).rotateZ(.25).rotateY(i * 1.047).translate(0, .31, 0), kleur)); l.push(verf(bol(.034, 8, 6).translate(0, .325, 0), hart)); return voegSamen(l); };
