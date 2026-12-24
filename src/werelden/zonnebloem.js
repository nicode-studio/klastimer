// 2e leerjaar. Moestuin: een zonnebloem groeit van zaadje tot reus, naast een meetlat in centimeter.
import * as THREE from 'three';
import { V, C, rng, clamp, lerp, smooth, noise, fbm, verf, voegSamen } from '../kern/hulp.js';
import { bakSchaduw, dennentros, gras, grond, kruinen, lucht, maakLicht, tekening, trossen, veldU } from '../kern/natuur.js';
import { bloem, bol, cil, doos, huisje, kind, rots } from '../kern/decor.js';
import { confetti } from '../kern/feest.js';

const CM = .021, TOP = 200; // één centimeter in de wereld, en de hoogte van de volgroeide bloem

export default function maak(r3) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .3, 500), R = rng(33);
  const L = maakLicht({ zon: V(-.5, .6, .5), zonK: '#ffe6b0', hemelK: '#8cb4ea', grondK: '#7a9444', mistK: '#cfe6ee', mistD: .0085 }); L.zonK.value.multiplyScalar(1.12);
  const voeg = (g, m, x = 0, y = 0, z = 0, ouder = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); ouder.add(o); return o; };
  const T = tekening(L), T2 = tekening(L, { dubbel: true }), werpers = [], m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler();

  // --- tuin met perken ---
  const h = (x, z) => { const ver = smooth(-9, -34, z); return (fbm(x * .1 + 2, z * .1 + 8) - .5) * lerp(.25, 4, ver) + ver * 1.6 + Math.pow(Math.max(0, -z - 40) / 60, 1.5) * 14 * (.5 + .8 * noise(x * .03 + 1, z * .02)); };
  const perken = [[5, -3.2, 2.2, 1.05], [5.3, -6.2, 2.5, 1.05], [-6.2, -5.2, 2.2, 1.1], [.6, -7.4, 1.9, .95]]; // midden x, z, halve breedte, halve diepte
  const aarde = (x, z) => { let d = Math.hypot(x / 1.35, (z - .05) / .95) - 1; for (const [a, b, w, s] of perken) d = Math.min(d, Math.max(Math.abs(x - a) - w, Math.abs(z - b) - s)); return d; };
  const veld = veldU({ g1: '#64a33f', g2: '#93c84e', g3: '#d8d56c', vlekken: [[.4, -.4, 1.5, .4]] });
  scene.add(lucht(L, { boven: '#4d9fe2', midden: '#a7dbf3', horizon: '#fff2d6', dekking: .49 }));
  scene.add(grond(L, veld, h, { extra: `{float d=length(vP.xz*vec2(.74,1.05)-vec2(0.,.05))-1.;${perken.map(([a, b, w, s]) => `d=min(d,max(abs(vP.x-(${a.toFixed(2)}))-${w.toFixed(2)},abs(vP.z-(${b.toFixed(2)}))-${s.toFixed(2)}));`).join('')}float q=n2(vP.xz*5.)*.6+n2(vP.xz*17.)*.4;k=mix(k,mix(vec3(.24,.13,.07),vec3(.46,.28,.16),q)*(.85+.25*sin(vP.z*9.)*step(1.5,abs(vP.x))),smoothstep(.1,-.02,d+(q-.5)*.16));}` }));
  scene.add(gras(L, veld, h, (x, z) => aarde(x, z) > .06, { n: 74000, hoog: .32, R: rng(6), plek: r => { const d = Math.pow(r(), 1.7) * 33, z = 8.2 - d; return [(r() * 2 - 1) * (4.2 + d * .82), z]; } }));

  // --- huis, bomen en hek ---
  { const o = voeg(huisje('#5f93b5', '#fff1d8', 5), T, -3.6, h(-3.6, -13) - .05, -13); o.scale.setScalar(1.7); o.rotation.y = .32; werpers.push(o); const o2 = voeg(huisje('#e2735b', undefined, 8), T, 10.5, h(10.5, -19) - .05, -19); o2.scale.setScalar(1.45); o2.rotation.y = -.5; werpers.push(o2); }
  {
    const bomen = [], pal = [['#3f7d3c', '#93c455'], ['#4a8a45', '#a9d060'], ['#5d8f3c', '#c3cf5c']];
    const zet = (x, z, s, den, dicht, blad) => { const [donker, licht] = den ? ['#2f6a4c', '#7fb56a'] : pal[R() * 3 | 0]; bomen.push({ x, y: h(x, z) - .15, z, s, donker, licht, dicht, blad, trossen: den ? dennentros(R) : trossen(R, 1.05) }); };
    for (const [x, z, s, d] of [[-9.6, -8, 2, 0], [-12.8, -11.5, 2.2, 1], [9.8, -10.5, 1.9, 0], [13, -8.6, 2.1, 0], [3.4, -15.5, 1.6, 0], [-8.6, -17, 2, 0]]) zet(x, z, s, d, 105, .28);
    for (let i = 0, k = 0; i < 2000 && k < 70; i++) { const z = -21 - R() * 40, x = (R() * 2 - 1) * (12 - z * .75); if (noise(x * .1 + 5, z * .1) < .45) continue; zet(x, z, 1.4 + R(), R() < .3, 30, .5); k++; }
    // ronde struiken en koolbladeren in dezelfde bladtechniek
    for (const [x, z, s] of [[-8.2, -4.4, .8], [-9.4, -3.2, .6], [9.2, -4, .8], [8.6, -7.6, .7], [-1, -11.4, .6], [2.4, -11.8, .7]]) bomen.push({ x, y: h(x, z) - .1, z, s, donker: '#3a7d41', licht: '#a5d05c', dicht: 130, blad: .4, trossen: [[0, .6, 0, .95], [.95, .4, .2, .7], [-.9, .42, 0, .72]] });
    const k = kruinen(L, bomen), n = bomen.length - 6, o = new THREE.InstancedMesh(verf(cil(.09, .17, 1.7, 9).translate(0, .75, 0), '#8a6244'), T, n); for (let i = 0; i < n; i++) { const b = bomen[i]; o.setMatrixAt(i, m4.makeScale(b.s, b.s, b.s).setPosition(b.x, b.y, b.z)); } o.frustumCulled = false; scene.add(k, o); werpers.push(k, o);
    // wit hekje achter de moestuin
    const l = []; for (let i = 0; i < 46; i++) { const x = -11.5 + i * .5, z = -9.3 - Math.sin(i * .11) * .5, y = h(x, z), s = new THREE.Shape(); s.moveTo(-.13, 0); s.lineTo(.13, 0); s.lineTo(.13, .82); s.quadraticCurveTo(.12, .98, 0, 1.04); s.quadraticCurveTo(-.12, .98, -.13, .82); s.closePath(); l.push(verf(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }).rotateZ((R() - .5) * .06).translate(x, y - .05, z), (c, a, b) => c.set('#fffaf0').lerp(C('#d8cfbd'), smooth(y + .4, y, b) * .7))); if (i) for (const q of [.3, .68]) l.push(verf(doos(.52, .09, .04).translate(x - .25, y + q, z - .03), '#efe6d5')); } werpers.push(voeg(voegSamen(l), T));
  }

  // --- groenten: kolen, pompoenen, wortels en tomaten ---
  {
    const l = [], v = (g, k) => l.push(verf(g, k));
    const kool = (x, z, s, a, b) => { const y = h(x, z); for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const g = bol(.34, 16, 10).scale(1, .16, .78); const hoek = i / 7 * 6.283 + r * .45, op = .25 + r * .42; g.translate(.2, 0, 0).rotateZ(op).rotateY(hoek).scale(s, s, s).translate(x, y + (.1 + r * .1) * s, z); v(g, (c, X, Y, Z) => c.set(a).lerp(C(b), smooth(.08, .5, Math.hypot(X - x, Z - z) / s) * .8)); } v(bol(.25 * s, 20, 14).translate(x, y + .3 * s, z), b); };
    for (let i = 0; i < 5; i++) kool(3.4 + i * .82, -3.2 + (i % 2) * .2, .92, i % 2 ? '#7a5a94' : '#5f9f5a', i % 2 ? '#c9a3cf' : '#cfe8a2');
    const pompoen = (x, z, s) => { const y = h(x, z), g = bol(.42 * s, 40, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + .09 * Math.abs(Math.cos(a * 4)); p.setXYZ(i, p.getX(i) * f * 1.12, p.getY(i) * .82, p.getZ(i) * f * 1.12); } g.computeVertexNormals(); v(g.translate(x, y + .3 * s, z), (c, X, Y, Z) => c.set('#ff9a2e').lerp(C('#e0641f'), .75 * Math.pow(Math.abs(Math.sin(Math.atan2(Z - z, X - x) * 4)), 3))); v(cil(.05 * s, .08 * s, .2 * s, 10).rotateZ(.3).translate(x, y + .7 * s, z), '#6f8f3c'); };
    for (const [x, z, s] of [[-7.4, -4.9, 1.2], [-6.2, -5.4, .9], [-5.1, -4.8, 1.05], [-6.7, -5.9, .7], [2.2, 1.5, .62]]) pompoen(x, z, s);
    for (let i = 0; i < 9; i++) { const x = -.9 + i * .4, z = -7.4 + (i % 2) * .35, y = h(x, z); v(cil(.1, .06, .16, 12).translate(x, y + .04, z), '#ff8a3a'); for (let j = 0; j < 7; j++) v(new THREE.ConeGeometry(.028, .55, 5).translate(0, .27, 0).rotateZ((R() - .5) * 1).rotateY(R() * 6).translate(x, y + .1, z), '#5fa845'); }
    for (let i = 0; i < 5; i++) { const x = 3.4 + i * .95, z = -6.2, y = h(x, z); v(cil(.035, .04, 1.9, 8).translate(x, y + .9, z), '#b98a5c'); for (let j = 0; j < 9; j++) { const a = R() * 6.28, q = .16 + R() * .2, yy = y + .3 + j * .16; v(bol(.2, 10, 8).scale(1.2, .5, .8).rotateY(a).translate(x + Math.cos(a) * q, yy, z + Math.sin(a) * q), j % 2 ? '#4f9a45' : '#76b552'); if (j % 3 === 0) v(bol(.1, 14, 10).translate(x + Math.cos(a + 1) * .27, yy, z + .16 + Math.abs(Math.sin(a)) * .12), '#f0523f'); } }
    werpers.push(voeg(voegSamen(l), T));
    const q = rng(4), st = []; for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283, x = Math.cos(a) * 1.42, z = .05 + Math.sin(a) * 1.02; st.push(rots(.15 + q() * .07, q, ['#b9ada2', '#a79b9a', '#c7b7a2'][i % 3]).translate(x, h(x, z) + .03, z)); } werpers.push(voeg(voegSamen(st), T));
    const M = tekening(L, { buig: .1, dubbel: true }); [['#ffffff', '#ffc53d', 1], ['#ff8fa3', '#fff1b8', 9], ['#ff9a6b', '#fff1b8', 17], ['#8fa8f5', '#fff1b8', 25]].forEach(([k, hart, z0]) => { const p = []; for (let i = 0; i < 3000 && p.length < 100; i++) { const d = Math.pow(R(), 1.5) * 15, z = 6.6 - d, x = (R() * 2 - 1) * (3.4 + d * .8); if (aarde(x, z) > .3 && noise(x * .55 + z0, z * .55) > .66) p.push([x, z]); } const f = new THREE.InstancedMesh(bloem(k, hart), M, p.length); p.forEach(([x, z], i) => f.setMatrixAt(i, m4.compose(V(x, h(x, z) + .02, z), q4.setFromEuler(eu.set(.25 + R() * .3, R() * 6, 0)), V(1, 1, 1).multiplyScalar(.85 + R() * .65)))); f.frustumCulled = false; scene.add(f); });
  }

  // --- meetlat met lieveheersbeestje als wijzer ---
  const y0 = h(0, 0), LX = 1.32, LZ = -.35;
  {
    const c = document.createElement('canvas'); c.width = 128; c.height = 1408; const x = c.getContext('2d'), teken = () => {
      x.fillStyle = '#f6dca6'; x.fillRect(0, 0, 128, 1408); x.strokeStyle = 'rgba(168,112,58,.22)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); for (let y = 0; y < 1408; y += 24) x.lineTo(10 + i * 14 + Math.sin(y * .008 + i) * 5, y); x.stroke(); }
      x.fillStyle = '#7a4a2c'; for (let cm = 0; cm <= 215; cm += 5) { const y = 1408 - cm / 220 * 1408; x.fillRect(0, y - 2.5, cm % 20 ? cm % 10 ? 18 : 32 : 46, 5); if (cm && cm % 20 === 0) { x.font = '800 42px "Figtree Variable",sans-serif'; x.textBaseline = 'middle'; x.fillText(cm, 50, y); } } t.needsUpdate = true; };
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; teken(); document.fonts?.load('800 42px "Figtree Variable"').then(teken, () => {});
    const H = 220 * CM; werpers.push(voeg(verf(doos(.44, H + .5, .07).translate(0, H / 2 - .25, -.04), '#c9935a'), T, LX, y0, LZ));
    const m = tekening(L, { kleur: '#ffffff', rand: .1 }); m.uniforms.kaart = { value: t }; m.vertexShader = 'varying vec2 vU;' + m.vertexShader.replace('void main(){', 'void main(){vU=uv;'); m.fragmentShader = 'varying vec2 vU;uniform sampler2D kaart;' + m.fragmentShader.replace('vec3 k=vK*(', 'vec3 k=texture2D(kaart,vU).rgb*vK*('); voeg(new THREE.PlaneGeometry(.42, H).translate(0, H / 2, .001), m, LX, y0, LZ);
    voeg(verf(cil(.27, .27, .1, 24).rotateX(Math.PI / 2).translate(0, H + .06, -.03), '#ff6f5b'), T, LX, y0, LZ); voeg(verf(cil(.14, .14, .13, 20).rotateX(Math.PI / 2).translate(0, H + .06, -.03), '#fff3df'), T, LX, y0, LZ);
  }
  const kever = voeg(voegSamen([verf(bol(.13, 24, 18).scale(1, 1.15, .62), (c, x, y) => c.set(Math.abs(x) < .012 || [[.06, .05], [-.06, .05], [.07, -.06], [-.07, -.06]].some(([a, b]) => Math.hypot(x - a, y - b) < .03) ? '#3a2a2c' : '#f0463c')), verf(bol(.075, 16, 12).translate(0, .15, .01), '#3a2a2c'), verf(bol(.022, 8, 6).translate(.04, .17, .062), '#ffffff'), verf(bol(.022, 8, 6).translate(-.04, .17, .062), '#ffffff'), ...[-1, 1].map(q => verf(cil(.008, .008, .1, 5).rotateZ(-q * .5).translate(q * .05, .25, .01), '#3a2a2c'))]), tekening(L, { glans: .5, rand: .4 }), LX + .06, 0, LZ + .06);

  // --- de zonnebloem ---
  const plant = new THREE.Group(); plant.position.set(0, y0, 0); scene.add(plant);
  werpers.push(voeg(verf(bol(.62, 40, 20).scale(1, .3, .8), (c, x, y, z) => c.set('#5d3820').lerp(C('#8a5a36'), noise(x * 14, z * 14 + y * 9))), T, 0, 0, 0, plant));
  const SN = 46, SM = 12, stengel = new THREE.BufferGeometry(), sp = new Float32Array((SN + 1) * (SM + 1) * 3), sn = new Float32Array(sp.length), sk = new Float32Array(sp.length);
  { const I = []; for (let i = 0; i <= SN; i++) for (let j = 0; j <= SM; j++) { const k = (i * (SM + 1) + j) * 3, c = C('#6fa53a').lerp(C('#9ccc55'), i / SN); sk.set([c.r, c.g, c.b], k); if (i < SN && j < SM) { const o = i * (SM + 1) + j; I.push(o, o + SM + 1, o + 1, o + 1, o + SM + 1, o + SM + 2); } } stengel.setIndex(I); stengel.setAttribute('position', new THREE.BufferAttribute(sp, 3)); stengel.setAttribute('normal', new THREE.BufferAttribute(sn, 3)); stengel.setAttribute('color', new THREE.BufferAttribute(sk, 3)); }
  voeg(stengel, T, 0, 0, 0, plant).frustumCulled = false;
  // blad: hartvormig, met nerven en een zachte knik
  const bladG = (() => { const P = [], K = [], I = [], n = 18, m = 12, c = new THREE.Color(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const f = i / n, u = j / m * 2 - 1, b = .47 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, f * .94 + .06), .62)), .85) * (1 - f * .12), x = f * 1.12, z = u * b; P.push(x, .22 * Math.sin(f * 2.5) - f * f * .34 - Math.abs(u) * -.09 * b * 2 + .025 * Math.sin(f * 17 + Math.abs(u) * 5), z); const nerf = Math.max(smooth(.09, .02, Math.abs(u)), smooth(.8, .97, Math.sin((f * 6.4 - Math.abs(u) * 1.3) * 3.1416)) * .5); c.set('#4a8f35').lerp(C('#7fbf4b'), f * .5 + .3 * noise(x * 7, z * 7)).lerp(C('#c4e07c'), nerf * .7); K.push(c.r, c.g, c.b); if (i < n && j < m) { const o = i * (m + 1) + j; I.push(o, o + 1, o + m + 1, o + 1, o + m + 2, o + m + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
  const bladeren = Array.from({ length: 13 }, (_, i) => { const o = voeg(bladG, T2, 0, 0, 0, plant); o.f = i < 2 ? .05 : .1 + (i - 2) * .072; o.a = (i % 2) * Math.PI + (i < 2 ? 0 : (R() - .5) * 1.1); o.s = i < 2 ? .5 : lerp(1.3, .7, (i - 2) / 10); return o; });
  // bloemhoofd: zaden in de gulden spiraal, twee kransen kroonbladeren en groene kelkbladeren
  const hoofd = new THREE.Group(); plant.add(hoofd);
  {
    voeg(verf(bol(.6, 36, 20).scale(1, 1, .34), (c, x, y, z) => c.set(z < .02 ? '#7fb045' : '#5a3520')), T, 0, 0, 0, hoofd);
    const n = 340, o = new THREE.InstancedMesh(bol(.036, 8, 6).scale(1, 1, 1.5), tekening(L, { kleur: '#ffffff', rand: .2 }), n); for (let i = 0; i < n; i++) { const q = Math.sqrt(i / n) * .575, a = i * 2.39996, z = .205 * Math.sqrt(1 - (q / .62) ** 2) + .015; o.setMatrixAt(i, m4.makeScale(1 + q * .7, 1 + q * .7, 1).setPosition(Math.cos(a) * q, Math.sin(a) * q, z)); o.setColorAt(i, C('#6b3f22').lerp(C('#3f2415'), smooth(.1, .3, q)).lerp(C('#e8952e'), smooth(.4, .57, q))); } o.frustumCulled = false; hoofd.add(o);
  }
  const bladje = (len, br, a, b) => { const P = [], K = [], I = [], n = 14, m = 6, c = new THREE.Color(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const f = i / n, u = j / m * 2 - 1, w = br * Math.pow(Math.sin(Math.PI * (f * .86 + .1)), .75) * (f > .98 ? .1 : 1); P.push(u * w, f * len, .1 * len * Math.sin(f * 2.6) - .3 * w * (1 - u * u)); c.set(a).lerp(C(b), smooth(0, .85, f)).multiplyScalar(1 - .1 * smooth(.35, .05, Math.abs(u))); K.push(c.r, c.g, c.b); if (i < n && j < m) { const o = i * (m + 1) + j; I.push(o, o + 1, o + m + 1, o + 1, o + m + 2, o + m + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const krans = [[bladje(.95, .165, '#f59a1f', '#ffd23f'), 22, .5, 0, .06], [bladje(1.02, .17, '#ec8a18', '#ffc22e'), 22, .5, .143, 0], [bladje(.62, .17, '#6fa53a', '#a4cf5c'), 18, .46, .08, -.07]].map(([g, n, q, a0, z]) => { const M = tekening(L, { dubbel: true, rand: .3 }), l = Array.from({ length: n }, (_, i) => { const d = new THREE.Group(), o = voeg(g, M, 0, q, z, d); d.rotation.z = a0 + i / n * 6.2832; o.w = (R() - .5) * .16; o.l = .9 + R() * .2; hoofd.add(d); return o; }); return l; });

  // --- het kind met de gieter ---
  const tuinier = kind(T, { haar: 'staart', haarK: '#5a3324', trui: '#45a8b0', huid: '#d99a6c', broek: '#e8823f' }); tuinier.position.set(-1.95, h(-1.95, .75), .75); tuinier.rotation.y = 1.02; tuinier.scale.setScalar(1.06); scene.add(tuinier);
  const vriend = kind(T, { haar: 'kort', haarK: '#d9913f', trui: '#ffc247', broek: '#3f5f8f' }); vriend.position.set(3.05, h(3.05, .1), .1); vriend.rotation.y = -.75; vriend.scale.setScalar(.98); scene.add(vriend);
  const gieter = new THREE.Group(); gieter.position.set(-.27, .72, .52); tuinier.add(gieter);
  voeg(voegSamen([verf(cil(.2, .23, .36, 32).translate(0, 0, .0), (c, x, y) => c.set(Math.abs(y) < .05 ? '#fff3df' : '#ff6f5b')), verf(new THREE.TorusGeometry(.2, .025, 8, 32).rotateX(Math.PI / 2).translate(0, .18, 0), '#e0503f'), verf(new THREE.TorusGeometry(.19, .028, 8, 28, 3.6).rotateY(Math.PI / 2).rotateX(2.6).translate(0, .12, -.1), '#e0503f'), verf(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -.08, .18), V(0, .02, .38), V(0, .26, .56)]), 12, .045, 10), '#ff6f5b'), verf(new THREE.CylinderGeometry(.11, .05, .1, 20).rotateX(.7).translate(0, .31, .6), '#ffc94f')]), tekening(L, { glans: .3, rand: .3 }), 0, 0, 0, gieter);
  const DN = 40, drup = new THREE.InstancedMesh(bol(.032, 8, 6).scale(1, 1.5, 1), tekening(L, { kleur: '#a8e4ff', glans: .8, rand: .8, licht: .2 }), DN), dd = Array.from({ length: DN }, () => [R(), (R() - .5) * .2, (R() - .5) * .2]); drup.frustumCulled = false; scene.add(drup);

  // --- slak die mee vooruitgaat, vlinders en bijen ---
  const slak = new THREE.Group(); scene.add(slak); { const l = [verf(new THREE.CapsuleGeometry(.075, .42, 8, 16).rotateZ(Math.PI / 2).translate(.02, .07, 0), '#f0c08f'), verf(bol(.1, 18, 14).translate(.27, .16, 0), '#f0c08f')]; for (const q of [-1, 1]) l.push(verf(cil(.012, .016, .17, 6).rotateZ(-.25).translate(.32, .3, q * .045), '#e0aa78'), verf(bol(.028, 10, 8).translate(.342, .39, q * .045), '#33262b')); for (let i = 0; i < 46; i++) { const a = i * .3, q = .2 * (1 - i / 50); l.push(verf(bol(.095 * (1 - i / 60), 12, 10).translate(-.08 + Math.cos(a) * q, .27 + Math.sin(a) * q, (i / 46) * .07 * (i % 2 ? 1 : -1)), (c) => c.set('#e0704f').lerp(C('#ffd08a'), i / 46))); } voeg(voegSamen(l), T, 0, 0, 0, slak); slak.scale.setScalar(1.15); }
  const vlinders = ['#ff9a6b', '#8fb4ff', '#ff8fc0', '#fff1a8'].map((k, i) => { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.05, .16, .24, .2, .2, .04); s.bezierCurveTo(.2, -.04, .16, -.16, .04, -.1); s.closePath(); const m = tekening(L, { kleur: k, dubbel: true, licht: .15 }); g.v = [1, -1].map(q => { const o = voeg(new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2), m, 0, 0, 0, g); o.scale.x = q; o.q = q; return o; }); voeg(verf(new THREE.CapsuleGeometry(.016, .13, 4, 8).rotateX(Math.PI / 2), '#4a3020'), T, 0, 0, 0, g); g.i = i; scene.add(g); return g; });
  const feest = confetti(['#ffd34e', '#ffffff', '#ff8fa3', '#8fd36b', '#8fa8f5'], { n: 260, bron: [[-2.8, .5, 1.6], [2.9, .5, 1.6]], kracht: 7.5 }); scene.add(feest);

  const buiten = [kever, stengel, hoofd, ...bladeren, drup, slak, feest, ...vlinders].filter(o => o.isObject3D); buiten.forEach(o => { o.visible = false; }); werpers.push(tuinier, vriend); scene.updateMatrixWorld(true); bakSchaduw(r3, scene, L, werpers, { midden: V(0, 0, -7), straal: 23 }); buiten.forEach(o => { o.visible = true; });

  const kijk = V(), pt = V(), op = V(0, 1, 0); let dv = 11, e = 0, smal = 0;
  const lengte = p => TOP * (p < .06 ? p / .06 * .03 : .03 + .97 * Math.pow((p - .06) / .94, 1.12));
  return {
    scene, camera, gloed: .16, drempel: 1.02, vignet: .2, diepte: .16, warm: .5, scherpte: { op: 11.4, voor: 5.5, achter: 32, marge: 5, straal: .008 }, opzij: .1, omlaag: .05,
    status(p) { return p <= .02 ? 'Het zaadje zit in de grond' : `De zonnebloem is ${Math.round(lengte(p))} cm`; },
    maat(a) { smal = a < 1 ? 1 : 0; camera.fov = smal ? 47 : 36; vriend.position.x = smal ? 2.65 : 3.05; dv = smal ? lerp(15.2, 11.4, smooth(.45, 1, a)) : 11.4; },
    zet(p, t, klaar, dt = .016) {
      L.uT.value = t; e = klaar ? e + dt : 0;
      const cm = lengte(p), H = Math.max(.02, cm * CM), dik = lerp(.018, .095, smooth(0, .8, p)), wieg = Math.sin(t * .8) * .035 + Math.sin(t * 1.9) * .012, bloei = smooth(.3, 2.4, e), hup = e > 2 ? Math.exp(-(e - 2) * 2.2) * Math.sin((e - 2) * 8) : 0;
      const as = (f, o) => { const y = f * H; return o.set(Math.sin(y * 1.15) * .1 + wieg * y * y * .3, y, Math.sin(y * .8) * .06 + f * f * .08); };
      for (let i = 0; i <= SN; i++) { const f = i / SN, d = dik * lerp(1.15, .72, f) * (f > .97 ? .8 : 1); as(f, pt); for (let j = 0; j <= SM; j++) { const a = j / SM * 6.28319, k = (i * (SM + 1) + j) * 3, x = Math.cos(a), z = Math.sin(a); sp[k] = pt.x + x * d; sp[k + 1] = pt.y; sp[k + 2] = pt.z + z * d; sn[k] = x; sn[k + 2] = z; } } stengel.attributes.position.needsUpdate = stengel.attributes.normal.needsUpdate = true;
      bladeren.forEach((o, i) => { const plek = i < 2 ? Math.min(.9, .12 / H) : o.f, groei = i < 2 ? smooth(.03, .1, p) : smooth(o.f * .92 + .06, o.f * .92 + .3, p); as(i < 2 ? plek : plek * lerp(1, 1, p), pt); o.position.copy(pt); const s = o.s * groei * (i < 2 ? lerp(.7, .9, p) : lerp(.55, 1, p)); o.visible = s > .005; o.scale.setScalar(Math.max(.001, s)); o.rotation.set((i % 2 ? -1 : 1) * .75 * groei, -o.a, lerp(1.1, .28, groei) + Math.sin(t * 1.1 + i) * .05, 'YXZ'); });
      const knop = smooth(.34, .95, p); as(1, pt); hoofd.position.copy(pt); hoofd.position.z += .08 * knop; hoofd.visible = p > .34; hoofd.scale.setScalar(Math.max(.001, lerp(.05, .84, knop) * (1 + bloei * .3 + hup * .06))); hoofd.rotation.set(lerp(-1.25, -.06, smooth(.4, .95, p)) + hup * .1, -.12 + Math.sin(t * .5) * .05, wieg * .8);
      const open = lerp(0, .3, smooth(.72, 1, p)) + bloei * .7; krans.forEach((l, r) => l.forEach((o, i) => { const stap = clamp(open * 1.25 - (r === 2 ? -.3 : (i % 5) * .05)); o.rotation.x = lerp(r === 2 ? 1.25 : 1.42, r === 2 ? -.3 : r ? -.02 : .16, stap) + o.w * stap + Math.sin(t * 1.4 + i) * .02; o.scale.set(lerp(.7, 1, stap), o.l * lerp(.72, 1, stap), 1); }));
      kever.position.y = y0 + Math.max(.12, H); kever.rotation.z = Math.sin(t * 3) * .1; kever.rotation.x = 0;
      // gieten in rustige beurten; op het einde juichen
      const juich = smooth(1.8, 2.5, e) * smooth(14, 12, e), giet = smooth(-.1, .35, Math.sin(t * .42)) * (1 - juich) * (klaar ? 0 : 1); tuinier.zwaai(juich * .9, t); tuinier.children[1].rotation.x = -1.05 * (1 - juich); tuinier.children[2].rotation.x = -.95 * (1 - juich); gieter.rotation.x = giet * .75; gieter.position.set(-.05, .78 - juich * .62, .5 + giet * .04); tuinier.position.y = h(-1.95, .75) + Math.abs(Math.sin(t * 4.4)) * .22 * juich; vriend.position.y = h(vriend.position.x, .1) + Math.abs(Math.sin(t * 4.1 + 1)) * .22 * juich; vriend.zwaai(Math.max(juich, .85 * smooth(.75, .95, Math.sin(t * .31))), t + 1);
      tuinier.updateMatrixWorld(); for (let i = 0; i < DN; i++) { const [f0, a, b] = dd[i], f = (t * 1.5 + f0) % 1; kijk.set(a * .5, .36, .66).applyMatrix4(gieter.matrixWorld); const x = lerp(kijk.x, a * 1.6 - .12, f), z = lerp(kijk.z, b * 1.6 + .1, f), y = lerp(kijk.y, y0 + .14, f * f), s = giet > .6 ? Math.sin(f * 3.14) ** .4 : .0001; drup.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, y, z)); } drup.instanceMatrix.needsUpdate = true;
      const sx = lerp(-4.2, 3.4, p), sz = 1.75; slak.position.set(sx, h(sx, sz) + .05, sz); slak.scale.set(1.15 * (1 + .05 * Math.sin(t * 2.4)), 1.15, 1.15);
      vlinders.forEach(g => { const a = t * .23 + g.i * 1.7, u = smooth(1.5, 4, e); kijk.set(Math.sin(a) * 3.4 + g.i * .5 - .8, 2.9 + Math.sin(t * .9 + g.i * 2) * .5 + g.i * .25, -.9 + Math.cos(a * 1.3) * 1.1); const b = t * .7 + g.i * 1.57; kijk.lerp(pt.set(Math.cos(b) * 2.1, y0 + H + Math.sin(b * 2) * .3, Math.sin(b) * 1.2 + .5), u); g.position.copy(kijk); g.rotation.set(.5, -a - u * b, 0); g.v.forEach(v => { v.rotation.z = v.q * (.35 + .75 * Math.sin(t * 9 + g.i)); }); });
      feest.zet(e - 1.9);
      camera.position.set(Math.sin(t * .11) * .3, 2.7 + Math.sin(t * .17) * .08, dv); camera.lookAt(kijk.set(smal ? .1 : .15, 2.72 + (smal ? .2 : 0), 0));
    },
  };
}
