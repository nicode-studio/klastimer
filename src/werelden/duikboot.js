// 4e leerjaar. Diepzee: een duikboot zakt van het zonnige koraalrif naar een schatkist op de donkere bodem.
import * as THREE from 'three';
import { V, C, RUIS, rng, clamp, lerp, smooth, noise, fbm, verf, voegSamen } from '../kern/hulp.js';
import { maakLicht, tekening } from '../kern/natuur.js';
import { bol, cil, doos, kind, rots } from '../kern/decor.js';
import { confetti } from '../kern/feest.js';

const DIEP = 3800, WEG = 58; // echte diepte in meter, en de afstand in de wereld
// Kleur van het water op vier dieptes, van het zonnige rif tot de nacht van de diepzee.
const ZONES = [
  { b: '#5fd6e6', o: '#1b8fc4', mist: '#36b4d8', zonK: '#fff0c4', hemelK: '#7fdcf0', grondK: '#4aa0b0' },
  { b: '#2f9fd6', o: '#1761a8', mist: '#2279bd', zonK: '#8fd0ee', hemelK: '#5aa6e0', grondK: '#234f96' },
  { b: '#234f9f', o: '#16286c', mist: '#1d3b86', zonK: '#5f86d8', hemelK: '#5a72cf', grondK: '#2c2f78' },
  { b: '#1d2a6b', o: '#0e1440', mist: '#17205a', zonK: '#5a62c0', hemelK: '#5c5cc0', grondK: '#3a2a72' },
].map(o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, C(v)])));
// p = plek op de reis (0 tot 1); a = hoek waarlangs het dier zwemt
const DIEREN = [
  { naam: 'Anemoonvis', weetje: 'Woont veilig tussen de anemonen', p: .045 },
  { naam: 'Zeeschildpad', weetje: 'Komt naar boven om te ademen', p: .15 },
  { naam: 'Octopus', weetje: 'Heeft drie harten', p: .3 },
  { naam: 'Potvis', weetje: 'Duikt dieper dan 1000 meter', p: .47 },
  { naam: 'Kwal', weetje: 'Heeft geen hersenen', p: .64 },
  { naam: 'Hengelvis', weetje: 'Lokt prooien met een lampje', p: .8 },
];

export default function maak() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .3, 400), R = rng(44);
  const L = maakLicht({ zon: V(-.32, .8, .72), mistD: .034 });
  const voeg = (g, m, x = 0, y = 0, z = 0, ouder = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); ouder.add(o); return o; };
  const T = tekening(L, { lamp: true, wolk: 0, sneeuw: false, rand: .4 }), T2 = tekening(L, { lamp: true, wolk: 0, sneeuw: false, dubbel: true, rand: .35 }), TB = tekening(L, { lamp: true, wolk: 0, sneeuw: false, dubbel: true, buig: .22 }), TG = tekening(L, { lamp: true, wolk: 0, sneeuw: false, glans: .7, rand: .55 }), gloeiM = k => tekening(L, { wolk: 0, sneeuw: false, licht: k, rand: .8 });
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), diepte = p => -WEG * p;

  // --- water op de achtergrond, met lichtbundels nabij het oppervlak ---
  const W = { ...L, b: { value: C('#5fd6e6') }, o: { value: C('#1b8fc4') }, cy: { value: 0 }, zicht: { value: 1 } };
  { const m = voeg(new THREE.SphereGeometry(180, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: W, vertexShader: 'varying vec3 r;void main(){r=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 r;uniform vec3 b,o,mistK;uniform float uT,cy,zicht;${RUIS}void main(){vec3 d=normalize(r);float y=d.y;vec3 c=mix(mistK,b,smoothstep(-.02,.5,y));c=mix(c,o,smoothstep(.04,-.55,y));
      vec2 q=vec2(atan(d.x,-d.z)*2.2,y*3.+cy*.06);float w=n2(q*1.3+vec2(uT*.02,0.))*.6+n2(q*3.1+vec2(-uT*.03,2.))*.4;c*=.9+.2*w;
      float s=atan(d.x+.25,max(.05,y+.75));float st=n2(vec2(s*13.+uT*.05,1.))*.6+n2(vec2(s*31.-uT*.08,4.))*.4;c+=vec3(.75,1.,.95)*smoothstep(.48,.8,st)*smoothstep(-.35,.5,y)*zicht*.42;
      gl_FragColor=vec4(c,1.);}` })); m.frustumCulled = false; m.renderOrder = -10; }

  // --- kloofwand: een halve koker met richels waarop het leven groeit ---
  const HR = 4.7, A0 = -.42, A1 = 3.56, richelY = (a, k) => 3 - k * HR + (noise(a * 1.7 + k * 3.1, 2) - .5) * 3;
  // Elke laag loopt van richel k tot richel k+1; zo volgt het raster precies de rand van de richel.
  const diepR = (a, k) => .9 + 2.5 * noise(a * 2.3 + k * 5 + 40, 7), basis = (a, y) => 10.8 + 2.6 * Math.sin(a) + (fbm(a * 1.5 + 4, y * .16) - .5) * 4.4 + (noise(a * 6, y * .8) - .5) * .45 + .13 * Math.sin(y * 3.1 + 5 * noise(a * 2, y * .3)) * noise(a * 3 + 8, y * .4);
  const PROFIEL = [[0, 0], [0, .3], [0, .6], [0, .82], [.006, .93], [.022, .985], [.05, 1], [.09, .97], [.14, .86], [.2, .68], [.28, .47], [.37, .3], [.47, .17], [.58, .09], [.7, .03], [.82, .01], [.92, 0], [1, 0]];
  const rand = (a, k, q, u, o = V()) => { const y = lerp(richelY(a, k), richelY(a, k + 1), q), st = basis(a, y) - diepR(a, k) * u; return o.set(Math.cos(a) * st, y - (q === 0 ? .1 * u : 0), -1.5 - Math.sin(a) * st); };
  {
    const N = 260, P = [], K = [], I = [], c = new THREE.Color(), o = V(), k0 = -2, k1 = 14, rij = PROFIEL.length, M = (k1 - k0) * rij; let n = 0;
    for (let k = k0; k < k1; k++) for (const [q, u] of PROFIEL) { for (let j = 0; j <= N; j++) { const a = lerp(A0, A1, j / N); rand(a, k, q, u, o); P.push(o.x, o.y, o.z); const d = clamp(-o.y / WEG), top = q < .06 ? smooth(0, .4, u) : smooth(.26, .06, q + .16 * noise(a * 14, k)), v = noise(a * 6 + 2, o.y * 1.3), laag = .5 + .5 * Math.sin(o.y * 3.4 + 4 * noise(a * 1.6, o.y * .3));
      c.set('#8fbcb8').lerp(C('#7468a6'), smooth(.05, .45, d)).lerp(C('#5658a2'), smooth(.45, 1, d)).multiplyScalar(.74 + .22 * v + .2 * laag); c.lerp(C('#9fca62').lerp(C('#4fa89a'), smooth(.05, .3, d)).lerp(C('#6f7fd0'), smooth(.35, .6, d)), top * .85).lerp(C('#f08fa0'), smooth(.6, .72, noise(a * 26 + 5, o.y * 2.6)) * (1 - smooth(.12, .4, d)) * .34); K.push(c.r, c.g, c.b); if (n < M - 1 && j < N) { const w = n * (N + 1) + j; I.push(w, w + 1, w + N + 1, w + 1, w + N + 2, w + N + 1); } } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); voeg(g, T2);
  }
  // --- zeebodem ---
  const YB = -WEG - 2.35, bodem = (x, z) => YB + (fbm(x * .16 + 3, z * .16) - .5) * 1.1 * smooth(1.5, 5, Math.hypot(x, z)) + .07 * Math.sin(x * 2.1 + noise(x * .4, z * .5) * 5 + z * .8);
  { const g = new THREE.PlaneGeometry(40, 46, 130, 150).rotateX(-Math.PI / 2).translate(0, 0, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bodem(p.getX(i), p.getZ(i))); g.computeVertexNormals(); voeg(verf(g, (c, x, y, z) => c.set('#b9a6c8').lerp(C('#8d7fb5'), noise(x * .7, z * .7))), T); }

  // --- koraal, sponzen, anemonen en wier ---
  const buis = (pt, r0, r1, n = 8, m = 7) => { const c = new THREE.CatmullRomCurve3(pt), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = lerp(r0, r1, i / n); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); } } g.computeVertexNormals(); return g; };
  const wit = (g, lo = .72, h = 1) => verf(g, (c, x, y) => c.set('#ffffff').multiplyScalar(lerp(lo, 1.12, smooth(0, h, y))));
  const SOORT = [];
  { // vertakt koraal
    const l = [], z = rng(5), groei = (o, d, r, n) => { const e = o.clone().addScaledVector(d, .2 + r * 3.4), k = o.clone().lerp(e, .5).add(V((z() - .5) * .08, .02, (z() - .5) * .08)); l.push(wit(buis([o, k, e], r, r * .78, 5, 8), .68, 1.1)); l.push(wit(bol(r * .82, 10, 8).translate(e.x, e.y, e.z), .7, 1.1)); if (n) for (let i = 0; i < (n > 2 ? 3 : 2); i++) groei(e, d.clone().add(V((z() - .5) * 1.7, .35 * z(), (z() - .5) * 1.7)).normalize(), r * .78, n - 1); }; for (let i = 0; i < 3; i++) groei(V((i - 1) * .1, -.05, 0), V((i - 1) * .5, 1, (z() - .5) * .5).normalize(), .085, 3); SOORT.push([voegSamen(l), T]);
  }
  { // buissponzen
    const l = []; [[0, 0, 1.15, .17], [.27, .1, .82, .14], [-.24, .12, .92, .15], [.05, .28, .6, .13], [-.12, -.22, .55, .12]].forEach(([x, z, h, r]) => { const g = new THREE.LatheGeometry([[r * .72, 0], [r * .8, h * .3], [r, h * .7], [r * 1.12, h * .95], [r * 1.05, h], [r * .84, h * .98], [r * .7, h * .7], [r * .5, h * .4]].map(q => new THREE.Vector2(...q)), 20); l.push(verf(g.rotateZ(-x * .5).rotateX(z * .4).translate(x, 0, z), (c, X, Y, Z) => c.set('#ffffff').multiplyScalar(lerp(.6, 1.12, smooth(0, h, Y)) * (Math.hypot(X - x, Z - z) < r * .8 && Y > h * .5 ? .55 : 1)))); }); SOORT.push([voegSamen(l), T2]);
  }
  { // hersenkoraal
    const g = bol(.5, 70, 44), p = g.attributes.position, K = []; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), n = Math.sin(v.x * 19 + 4 * noise(v.y * 6 + 3, v.z * 6) + 3 * noise(v.x * 5, v.z * 5)), f = 1 + .035 * smooth(-.4, .5, n); K.push(...[1, 1, 1].map(() => lerp(.66, 1.1, smooth(-.4, .5, n)))); p.setXYZ(i, v.x * f * 1.15, v.y * f * .8 + .15, v.z * f * 1.1); } g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); SOORT.push([g, T]);
  }
  { // anemoon: wuivende tentakels
    const l = [wit(cil(.24, .3, .26, 20).translate(0, .1, 0), .7)]; for (let i = 0; i < 46; i++) { const q = Math.sqrt(i / 46) * .27, a = i * 2.4, u = V(Math.cos(a), 0, Math.sin(a)), h = .5 - q * .35; l.push(verf(buis([V(u.x * q, .2, u.z * q), V(u.x * q * 1.6, .2 + h * .55, u.z * q * 1.6), V(u.x * q * 2.3, .2 + h, u.z * q * 2.3)], .035, .022, 5, 6), (c, x, y) => c.set('#ffffff').multiplyScalar(lerp(.7, 1.1, smooth(.2, .6, y))))); l.push(verf(bol(.036, 8, 6).translate(u.x * q * 2.3, .2 + h, u.z * q * 2.3), '#ffffff')); } SOORT.push([voegSamen(l), TB]);
  }
  { // waaierkoraal
    const l = [], z = rng(8), tak = (o, a, r, n) => { const e = o.clone().add(V(Math.sin(a) * (.14 + r * 3), Math.cos(a) * (.14 + r * 3), (z() - .5) * .04)); l.push(wit(buis([o, o.clone().lerp(e, .5).add(V(0, .01, 0)), e], r, r * .75, 3, 6), .7, 1.1)); if (n) for (const q of [-1, 1]) tak(e, a + q * (.22 + z() * .25), r * .74, n - 1); }; for (const a of [-.55, 0, .55]) tak(V(0, 0, 0), a, .05, 4); SOORT.push([voegSamen(l), T2]);
  }
  { // zeewier
    const l = []; for (let k = 0; k < 7; k++) { const P = [], K = [], I = [], n = 16, H = 1.5 + .9 * noise(k * 3, 1), a = k * 1.1, x0 = Math.cos(a) * .22, z0 = Math.sin(a) * .22; for (let i = 0; i <= n; i++) for (const s of [-1, 0, 1]) { const f = i / n, w = .085 * Math.sin(Math.PI * (f * .9 + .1)) * (1 + .35 * Math.sin(f * 26 + s)); P.push(x0 + s * w * Math.cos(a) + .14 * Math.sin(f * 4 + k), f * H, z0 + s * w * Math.sin(a) + .1 * Math.cos(f * 3 + k)); const q = lerp(.55, 1.15, f) * (s ? 1 : .88); K.push(q, q, q); } for (let i = 0; i < n; i++) for (const j of [0, 1]) { const o = i * 3 + j; I.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); l.push(g); } SOORT.push([voegSamen(l), TB]);
  }
  { // paddenstoelkoraal in lagen
    const l = [wit(cil(.1, .16, .6, 12).translate(0, .25, 0), .7)]; for (const [y, r, x] of [[.3, .5, .1], [.55, .62, -.05], [.78, .42, .04]]) { const g = new THREE.CylinderGeometry(r, r * .55, .09, 40, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + .1 * Math.sin(a * 7) + .06 * Math.sin(a * 13); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } g.computeVertexNormals(); l.push(verf(g.translate(x, y, 0), (c, X, Y, Z) => c.set('#ffffff').multiplyScalar(lerp(.75, 1.15, Math.hypot(X - x, Z) / r)))); } SOORT.push([voegSamen(l), T]);
  }
  {
    const BOVEN = ['#ff7f8f', '#ffb04a', '#ff6fb0', '#b987ff', '#ffd95e', '#ff8f5e'], MID = ['#8f7fe0', '#5fa8e0', '#c77fd6', '#4fc0b8', '#7f8ff0'], NACHT = ['#6f6fe0', '#a06fe0', '#4fb8d8', '#e07fd0'], lijst = SOORT.map(() => []), gloei = SOORT.map(() => []);
    const zet = (o, k, s, d, diepzee) => (diepzee ? gloei : lijst)[k].push([o.clone(), s, C((d < .16 ? BOVEN : d < .5 ? MID : NACHT)[R() * (d < .16 ? 6 : d < .5 ? 5 : 4) | 0])]);
    for (let k = -1; k < 14; k++) { const n = k < 3 ? 44 : 24; for (let i = 0; i < n; i++) { const a = lerp(A0 + .05, A1 - .05, R()), y = richelY(a, k), d = clamp(-y / WEG); if (y < -WEG) continue; const o = rand(a, k, 0, .25 + .6 * R()); let s = d < .16 ? [0, 1, 2, 3, 4, 5, 6][R() * 7 | 0] : d < .5 ? [0, 1, 4, 4, 6, 2][R() * 6 | 0] : [1, 3, 4, 0][R() * 4 | 0]; zet(o, s, (.75 + R() * .75) * (s === 5 ? 1.15 : 1), d, d > .45 && R() < .5); } }
    for (let i = 0; i < 70; i++) { const a = R() * 6.28, q = 3.4 + R() * 7.5, x = Math.cos(a) * q, z = -1.5 + Math.sin(a) * q; if (z > 3.5 || (z > 0 && Math.abs(x) < 3.4) || (x > 1.4 && x < 5 && z > -1.3)) continue; zet(V(x, bodem(x, z) - .05, z), [1, 3, 4, 0, 6, 5][R() * 6 | 0], .7 + R() * .8, 1, R() < .6); }
    for (const [set, licht] of [[lijst, 0], [gloei, 1]]) set.forEach((l, k) => { if (!l.length) return; const [g, m0] = SOORT[k], m = licht ? tekening(L, { lamp: true, wolk: 0, sneeuw: false, dubbel: true, licht: .5, rand: .9, buig: k === 3 || k === 5 ? .2 : 0 }) : m0, o = new THREE.InstancedMesh(g, m, l.length); l.forEach(([p, s, c], i) => { o.setMatrixAt(i, m4.compose(p, q4.setFromEuler(eu.set((R() - .5) * .25, R() * 6.28, (R() - .5) * .25)), V(s, s, s))); o.setColorAt(i, c); }); o.frustumCulled = false; scene.add(o); });
    const z = rng(3), st = []; for (let i = 0; i < 26; i++) { const a = z() * 6.28, q = 3.6 + z() * 6, x = Math.cos(a) * q, w = -1.5 + Math.sin(a) * q; if (w > 3 || (x > 1.2 && x < 5 && w > -1)) continue; st.push(rots(.3 + z() * .6, z, '#8a7fb0', '#7f8fd0').translate(x, bodem(x, w) + .1, w)); } voeg(voegSamen(st), T);
  }

  // --- vissen: een schooltje per diepte, elk met een eigen baan ---
  const visG = (a, b, streep, n = 26) => voegSamen([verf(bol(.3, n, 18).scale(1.25, .78, .42), (c, x, y) => c.set(a).lerp(C(b), smooth(-.02, -.2, y) * .7).lerp(C('#ffffff'), streep && (Math.abs(x - .16) < .045 || Math.abs(x + .08) < .05 || Math.abs(x + .3) < .03) ? 1 : 0)), ...[1, -1].map(q => verf(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-.3, 0), new THREE.Vector2(-.58, q * .22), new THREE.Vector2(-.5, 0)])), b)), verf(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(.12, .2), new THREE.Vector2(-.12, .38), new THREE.Vector2(-.2, .16)])), b), ...[1, -1].map(q => verf(new THREE.CircleGeometry(.1, 12).scale(1, .6, 1).rotateY(q * .8).translate(.02, -.05, q * .14), b)), ...[1, -1].flatMap(q => [verf(bol(.05, 12, 10).scale(1, 1, .5).translate(.24, .05, q * .085), '#ffffff'), verf(bol(.03, 10, 8).scale(1, 1, .5).translate(.255, .05, q * .108), '#22262e')])]);
  const visM = o => { const m = tekening(L, { lamp: true, wolk: 0, sneeuw: false, dubbel: true, rand: .5, glans: .25, ...o }); m.vertexShader = m.vertexShader.replace('p=instanceMatrix*p;', 'p.z+=sin(uT*9.+instanceMatrix[3].x*3.+p.x*7.)*.09*smoothstep(.25,-.5,p.x);p=instanceMatrix*p;'); return m; };
  const scholen = [['#ff8f2e', '#ffc46b', 1, 9, .045, .62, 0], ['#ffd640', '#fff0a0', 0, 16, .1, .5, 0], ['#4f8ff0', '#ffe05a', 0, 14, .17, .55, 0], ['#ff7fa0', '#ffd0d8', 0, 12, .25, .6, 0], ['#a9c4e8', '#e4f0ff', 0, 26, .37, .5, 0], ['#8f9fe8', '#cfd8ff', 0, 18, .55, .5, .15], ['#7fe8e0', '#d0fff4', 0, 16, .73, .42, .6], ['#c79fff', '#ffd8ff', 0, 12, .9, .42, .6]].map(([a, b, str, n, p, s, licht], i) => { const o = new THREE.InstancedMesh(visG(a, b, str), visM({ licht }), n); o.frustumCulled = false; scene.add(o); return { o, n, s, y: diepte(p), i, l: Array.from({ length: n }, () => [(R() - .5) * 3.4, (R() - .5) * 1.8, (R() - .5) * 2, R() * 6.28]) }; });

  // --- bijzondere dieren met naam en weetje ---
  const dier = DIEREN.map((d, i) => { const g = new THREE.Group(); scene.add(g); return { ...d, g, y: diepte(d.p) }; }), oog = (l, x, y, z, r, q = 1) => { l.push(verf(bol(r, 16, 12).translate(x, y, z), '#ffffff'), verf(bol(r * .62, 14, 10).translate(x + r * .3, y, z + q * r * .55), '#22262e'), verf(bol(r * .2, 8, 6).translate(x + r * .5, y + r * .3, z + q * r * 1.05), '#ffffff')); };
  { // anemoonvis tussen de anemonen
    const l = [visG('#ff7a1f', '#ffb347', 1, 110).scale(1.5, 1.5, 1.5)]; dier[0].lijf = voeg(l[0], T2, 0, 0, 0, dier[0].g);
  }
  { // schildpad
    const l = [], sch = bol(.8, 44, 26), p = sch.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * .35); sch.scale(1.12, .62, .92); sch.computeVertexNormals(); l.push(verf(sch, (c, x, y, z) => { if (y < 0) return c.set('#ffe9b8'); let a = 9, b = 9; for (let i = 0; i < 14; i++) { const q = i < 1 ? 0 : i < 6 ? .4 : .78, w = i < 6 ? i * 1.257 : i * .785, d = Math.hypot(x / 1.12 - Math.cos(w) * q * .8, z / .92 - Math.sin(w) * q * .8); if (d < a) { b = a; a = d; } else if (d < b) b = d; } c.set('#3f8f5f').lerp(C('#8fcf6a'), smooth(.0, .3, b - a)).lerp(C('#d8e88a'), smooth(.05, .02, b - a)); })); l.push(verf(bol(.27, 22, 16).scale(1.2, .95, .9).translate(1.08, .06, 0), '#8fcf7a'), verf(cil(.16, .2, .35, 14).rotateZ(1.4).translate(.85, .02, 0), '#8fcf7a')); for (const q of [-1, 1]) oog(l, 1.2, .14, q * .19, .07, q); dier[1].lijf = voeg(voegSamen(l), TG, 0, 0, 0, dier[1].g);
    dier[1].vin = [[.55, 1, 1], [.55, -1, 1], [-.75, 1, .55], [-.75, -1, .55]].map(([x, q, s]) => { const g = bol(.5, 20, 10).scale(.5, .1, 1.15).translate(-.1, 0, .5); const o = voeg(verf(g, (c, X, Y, Z) => c.set('#7fc070').lerp(C('#bfe89a'), noise(X * 9, Z * 9))), TG, x, -.05, q * .5, dier[1].g); o.scale.set(s, s, s * q); o.q = q; return o; });
  }
  { // octopus
    const l = [verf(bol(.62, 36, 28).scale(1, 1.12, .95).translate(0, .52, 0), (c, x, y, z) => c.set('#ff8f7a').lerp(C('#ffc09a'), noise(x * 5 + 3, y * 5 + z * 3) * .7)), verf(bol(.42, 24, 16).scale(1.15, .7, 1.05).translate(0, -.02, 0), '#f57f70')]; for (const q of [-1, 1]) { l.push(verf(bol(.13, 18, 14).translate(q * .25, .22, .46), '#ffffff'), verf(bol(.078, 14, 10).translate(q * .25, .22, .545), '#22262e'), verf(bol(.026, 8, 6).translate(q * .25 + .03, .26, .61), '#ffffff'), verf(bol(.075, 12, 8).scale(1, .6, .4).translate(q * .4, .03, .42), '#ff6f7f')); } l.push(verf(new THREE.TorusGeometry(.1, .018, 8, 20, 2.4).rotateZ(-2.77).translate(0, .06, .47), '#a3473e')); dier[2].lijf = voeg(voegSamen(l), TG, 0, 0, 0, dier[2].g);
    dier[2].arm = Array.from({ length: 8 }, (_, i) => { const a = i * .785 + .39, pt = Array.from({ length: 9 }, (_, j) => { const f = j / 8; return V(.26 + f * 1.05, -.1 - .62 * Math.sin(f * 2.3) + f * f * .72, .12 * Math.sin(f * 5)); }), g = buis(pt, .16, .035, 26, 10), o = voeg(verf(g, (c, x, y) => c.set('#f57f70').lerp(C('#ffc7a8'), smooth(.4, 1.3, x) * .6)), TG, 0, 0, 0, dier[2].g); o.rotation.y = -a; o.a = a; return o; });
  }
  { // potvis
    const g = bol(1, 60, 36), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = x > 0 ? lerp(1, 1.25, smooth(0, .6, x)) : lerp(1, .32, Math.pow(-x, 1.3)); p.setXYZ(i, (x > .5 ? .5 + (x - .5) * .75 : x) * 3.6, p.getY(i) * .95 * k + (x < 0 ? x * x * .25 : 0), p.getZ(i) * .85 * k); } g.computeVertexNormals(); const l = [verf(g, (c, x, y, z) => c.set('#5f7fb5').lerp(C('#c9daf0'), smooth(-.25, -.75, y)).lerp(C('#86a4d4'), noise(x * 1.5, y * 3 + z) * .5))]; for (const q of [-1, 1]) { oog(l, 1.55, -.16, q * 1, .085, q); l.push(verf(bol(.5, 18, 10).scale(.6, .12, 1).rotateX(q * .5).translate(.5, -.75, q * .95), '#4f6da2')); } l.push(verf(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(2.45, -.62, .55), V(1.9, -.62, .87), V(1.45, -.5, .93)]), 14, .025, 6), '#3f5a8c')); dier[3].lijf = voeg(voegSamen(l), T, 0, 0, 0, dier[3].g);
    const s = new THREE.Shape(); s.moveTo(.35, 0); s.bezierCurveTo(-.1, .3, -.5, 1, -1, 1.35); s.bezierCurveTo(-.95, .7, -.75, .3, -.65, 0); s.bezierCurveTo(-.75, -.3, -.95, -.7, -1, -1.35); s.bezierCurveTo(-.5, -1, -.1, -.3, .35, 0); dier[3].staart = voeg(verf(new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .06, bevelThickness: .05, bevelSegments: 4, curveSegments: 16 }).rotateX(Math.PI / 2), '#5474aa'), T, -3.5, .28, 0, dier[3].g); dier[3].g.scale.setScalar(1.15);
  }
  const kwalM = (k1, k2) => new THREE.ShaderMaterial({ uniforms: { ...L, k1: { value: C(k1) }, k2: { value: C(k2) }, f: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'uniform float uT,f;varying vec3 n,w,q;void main(){q=position;vec3 p=position;float k=.5+.5*sin(uT*2.2+f);if(p.y<.05){float d=.05-p.y;p.x+=sin(uT*1.6+f+d*3.+p.z*4.)*.12*d;p.z+=cos(uT*1.3+f+d*2.6)*.1*d;p.xz*=1.+.12*k*smoothstep(1.,0.,d);}else{p.xz*=1.+.12*k*(1.-p.y);p.y*=1.05-.16*k;}n=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(p,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}', fragmentShader: 'uniform vec3 k1,k2;uniform float uT;varying vec3 n,w,q;void main(){float r=1.-abs(dot(normalize(n),normalize(cameraPosition-w)));vec3 c=mix(k1,k2,smoothstep(.1,.9,r));float s=.5+.5*sin(atan(q.z,q.x)*10.);c+=k2*s*.18;gl_FragColor=vec4(c*1.12,mix(.42,.95,r));}' });
  const kwalG = (() => { const l = [new THREE.LatheGeometry(Array.from({ length: 18 }, (_, i) => { const a = i / 17 * 1.62; return new THREE.Vector2(Math.max(.001, Math.sin(a) * .62), Math.cos(a) * .56 + .05); }), 48)]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, q = .5; l.push(buis([V(Math.cos(a) * q, .04, Math.sin(a) * q), V(Math.cos(a) * q * .9, -.6, Math.sin(a) * q * .9), V(Math.cos(a) * q * .75, -1.25 - (i % 3) * .25, Math.sin(a) * q * .75)], .028, .008, 12, 5)); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; l.push(buis([V(Math.cos(a) * .14, .15, Math.sin(a) * .14), V(Math.cos(a) * .2, -.4, Math.sin(a) * .2), V(Math.cos(a) * .1, -.95, Math.sin(a) * .1)], .085, .03, 12, 7)); } return voegSamen(l); })();
  dier[4].lijf = voeg(kwalG, kwalM('#b06fe8', '#ffc0f4'), 0, 0, 0, dier[4].g); dier[4].g.scale.setScalar(1.5);
  const kwallen = [[-4.6, .6, -3, .7, '#5f8fff', '#c0f0ff'], [4.7, .55, -4.5, .8, '#ff7fc0', '#ffe0f0'], [-6, .7, -5, .9, '#6fe0d8', '#e0fff4'], [5.4, .77, -4, .65, '#a07fff', '#ffd8ff'], [-4.4, .93, -4.4, .75, '#ff9f7f', '#ffe8c8'], [4.9, .97, -3.6, .7, '#5fc8ff', '#d8fbff'], [-6.4, .99, -6, .8, '#d07fff', '#ffe0ff']].map(([x, p, z, s, a, b], i) => { const m = kwalM(a, b); m.uniforms.f.value = i * 1.9; const o = voeg(kwalG, m, x, 0, z); o.scale.setScalar(s); o.y0 = diepte(p); o.i = i; return o; });
  { // hengelvis
    const l = [verf(bol(.75, 40, 30).scale(1.12, .98, .8), (c, x, y, z) => c.set('#7a5fa8').lerp(C('#b98fd0'), noise(x * 4 + 2, y * 4 + z * 3) * .6)), verf(bol(.52, 28, 16).scale(.6, .52, 1).translate(.62, -.22, 0), '#3a2050')]; for (const q of [-1, 1]) { oog(l, .5, .22, q * .52, .13, q); l.push(verf(bol(.3, 14, 8).scale(.9, .14, .6).rotateX(q * .7).translate(-.15, -.1, q * .68), '#9f7fc8')); } for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const a = (i - 4) * .27, g = new THREE.ConeGeometry(.045, .17, 8); if (s > 0) g.rotateX(Math.PI); l.push(verf(g.translate(.62 + Math.cos(a) * .27, -.22 + s * .2, Math.sin(a) * .5), '#fff6e0')); } l.push(verf(bol(.36, 18, 10).scale(.9, 1, .1).translate(-.98, .05, 0), '#9f7fc8'), verf(bol(.3, 16, 8).scale(1, .8, .1).translate(-.25, .75, 0), '#9f7fc8')); dier[5].lijf = voeg(voegSamen(l), TG, 0, 0, 0, dier[5].g);
    voeg(wit(buis([V(.2, .68, 0), V(.55, 1.35, 0), V(1.15, 1.35, 0), V(1.32, .98, 0)], .04, .02, 20, 7), 1), tekening(L, { kleur: '#9f7fc8', wolk: 0, sneeuw: false }), 0, 0, 0, dier[5].g); dier[5].lamp = voeg(bol(.14, 20, 16), gloeiM(1.5).clone(), 1.33, .86, 0, dier[5].g); dier[5].lamp.material = tekening(L, { kleur: '#fff0a0', licht: 1.3, wolk: 0, sneeuw: false }); dier[5].g.scale.setScalar(1.1);
  }
  const TB2 = tekening(L, { wolk: 0, sneeuw: false, glans: .7, rand: .5, licht: .34 }), gt = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const halo = (k, s, ouder, x, y, z) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: k, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.scale.setScalar(s); o.position.set(x, y, z); ouder.add(o); return o; };
  halo('#ffe890', 2.4, dier[5].g, 1.33, .86, .05);

  // --- de duikboot ---
  const boot = new THREE.Group(), KM = tekening(L, { wolk: 0, sneeuw: false }), BL = [TB2, KM]; scene.add(boot);
  {
    const l = [], v = (g, k) => l.push(verf(g, k)), geel = '#ffc531', rood = '#ff6f5b';
    v(new THREE.LatheGeometry(new THREE.SplineCurve([[.001, -1.75], [.32, -1.66], [.62, -1.3], [.86, -.7], [.95, -.05], [.95, .3], [.92, .42]].map(q => new THREE.Vector2(...q))).getPoints(60), 72).rotateZ(-Math.PI / 2), (c, x) => c.set(x < -1.18 ? rood : x < -1.08 ? '#fff3df' : geel)); // romp langs x, raam vooraan (+x)
    v(new THREE.TorusGeometry(.93, .1, 16, 72).rotateY(Math.PI / 2).translate(.42, 0, 0), '#fff3df'); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; v(bol(.04, 10, 8).translate(.52, Math.cos(a) * .93, Math.sin(a) * .93), '#d9a13c'); }
    v(new THREE.CapsuleGeometry(.3, .34, 10, 32).scale(1.35, 1, .8).translate(-.28, 1.04, 0), geel); v(new THREE.TorusGeometry(.33, .05, 10, 36).rotateX(Math.PI / 2).scale(1.25, 1, .8).translate(-.28, 1.42, 0), rood);
    v(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.42, 1.4, 0), V(-.42, 1.85, 0), V(-.36, 2.02, 0), V(-.14, 2.04, 0)]), 20, .06, 12), rood); v(cil(.1, .1, .1, 20).rotateZ(Math.PI / 2).translate(-.12, 2.04, 0), '#8fe0f0');
    for (const q of [-1, 1]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(-.2, .5, -.62, .56); s.quadraticCurveTo(-.7, .3, -.62, 0); s.closePath(); v(new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 4 }).translate(-1, .4, -.03).rotateX(q > 0 ? 0 : Math.PI), rood); v(new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 4 }).scale(.9, .8, 1).translate(-1, .4, -.03).rotateX(q * Math.PI / 2), rood);
      v(new THREE.TorusGeometry(.24, .055, 12, 36).translate(-.45, .05, .9).rotateY(q > 0 ? 0 : 0).scale(1, 1, q), '#fff3df'); v(new THREE.CircleGeometry(.23, 32).rotateY(q > 0 ? 0 : Math.PI).translate(-.45, .05, q * .905), (c, x, y) => c.set('#2f7fa8').lerp(C('#a8ecf6'), smooth(-.2, .3, y)));
      v(new THREE.CapsuleGeometry(.08, 1.5, 8, 16).rotateZ(Math.PI / 2).translate(-.2, -1.22, q * .55), '#8a6fb0'); for (const x of [-.65, .25]) v(cil(.045, .045, .5, 10).rotateX(-q * .3).translate(x, -1, q * .5), '#8a6fb0');
      v(cil(.13, .17, .2, 20).rotateZ(-Math.PI / 2).translate(.62, -.98, q * .42), rood); v(cil(.12, .12, .03, 20).rotateZ(-Math.PI / 2).translate(.73, -.98, q * .42), '#fff6c8'); }
    v(cil(.12, .2, .22, 20).rotateZ(Math.PI / 2).translate(-1.82, 0, 0), '#8a6fb0'); voeg(voegSamen(l), TB2, 0, 0, 0, boot);
    boot.schroef = voeg(voegSamen([0, 1, 2].map(i => verf(bol(.3, 16, 8).scale(.18, 1, .5).translate(0, .3, 0).rotateY(.5).rotateX(i * 2.094), '#fff3df')).concat(verf(bol(.1, 14, 10), rood))), TB2, -1.98, 0, 0, boot);
    voeg(verf(new THREE.CircleGeometry(.88, 48).rotateY(Math.PI / 2), (c, x, y) => c.set('#c9793f').lerp(C('#ffd68a'), smooth(-.8, .7, y))), gloeiM(.3), .1, 0, 0, boot);
    boot.kinderen = [[.42, -.3, { haar: 'krul', haarK: '#2f2428', trui: '#ff8a4a', huid: '#a86a45' }], [.45, .32, { haar: 'staart', haarK: '#d9913f', trui: '#b79bff' }]].map(([x, z, o]) => { const g = kind(KM, { ...o, benen: false }); g.scale.setScalar(.5); g.position.set(x + .12, -.98, z * 1.05); g.rotation.y = Math.PI / 2; boot.add(g); return g; });
    const glas = voeg(new THREE.SphereGeometry(.9, 56, 32, 0, 6.2832, 0, 1.62).rotateZ(-Math.PI / 2).scale(1.05, 1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: L, vertexShader: 'varying vec3 n,w;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 n,w;uniform vec3 zon,hemelK;void main(){vec3 v=normalize(cameraPosition-w),m=normalize(n);float f=pow(1.-max(dot(m,v),0.),2.6);vec3 r=reflect(-v,m);float raam=smoothstep(.1,.13,r.y)*smoothstep(.62,.58,r.y)*smoothstep(.75,.7,abs(r.x+.25))*step(0.,r.z)*smoothstep(.0,.03,abs(r.x+.2));gl_FragColor=vec4(mix(vec3(.75,.95,1.),vec3(1.),raam),clamp(.02+f*.6+raam*.2,0.,.9));}' }), .44, 0, 0, boot); glas.renderOrder = 8;
    // lichtbundel van de koplampen
    boot.bundel = voeg(new THREE.CylinderGeometry(.15, 2.3, 7.5, 40, 1, true).translate(0, -3.75, 0).rotateZ(Math.PI / 2 - .3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,w;uniform float a;void main(){float r=abs(dot(normalize(n),normalize(cameraPosition-w)));gl_FragColor=vec4(vec3(1.,.93,.66)*pow(u.y,1.8)*pow(r,1.3)*a,1.);}' }), .75, -.98, 0, boot); boot.bundel.renderOrder = 7;
    boot.gloed = halo('#ffe9a8', 1.5, boot, .82, -.98, .42);
  }

  // --- schatkist met parels en munten ---
  const kist = new THREE.Group(); kist.position.set(3.1, bodem(3.1, .7) + .02, .7); kist.rotation.y = -.5; scene.add(kist);
  {
    const hout = (c, x, y, z) => c.set('#a8623a').lerp(C('#7d4527'), noise(x * 2 + 5, y * 14 + z * 14)), l = [verf(doos(1.7, .78, 1.05).translate(0, .4, 0), hout)]; for (const x of [-.72, 0, .72]) l.push(verf(doos(.16, .82, 1.1).translate(x, .41, 0), '#f0b43c')); l.push(verf(doos(1.76, .1, 1.1).translate(0, .8, 0), '#f0b43c'), verf(doos(1.76, .1, 1.1).translate(0, .06, 0), '#d9962e')); voeg(voegSamen(l), T, 0, 0, 0, kist);
    kist.deksel = new THREE.Group(); kist.deksel.position.set(0, .84, -.52); kist.add(kist.deksel); const half = (r, b) => new THREE.CylinderGeometry(r, r, b, 32, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI); const dk = [verf(half(.52, 1.7).rotateX(-Math.PI / 2 * 0), hout)]; for (const x of [-.72, 0, .72]) dk.push(verf(half(.55, .16).translate(x, 0, 0), '#f0b43c')); dk.push(verf(doos(.28, .3, .08).translate(0, -.02, .54), '#ffd45e'), verf(bol(.05, 10, 8).translate(0, -.04, .59), '#6b3f22')); const dg = voegSamen(dk); dg.computeBoundingBox(); if (dg.boundingBox.max.y < .3) dg.rotateX(Math.PI); voeg(dg, T2, 0, 0, .52, kist.deksel);
    const q = rng(6), mu = []; for (let i = 0; i < 90; i++) { const a = q() * 6.28, r = Math.sqrt(q()); mu.push(verf(cil(.1, .1, .025, 18).rotateX((q() - .5) * 1.4).rotateZ((q() - .5) * 1.4).translate(Math.cos(a) * r * .72, .72 + .22 * (1 - r * r) + q() * .05, Math.sin(a) * r * .42), i % 3 ? '#ffd23f' : '#ffb52e')); } for (const [x, y, z, k, r] of [[-.35, .98, .2, '#ff5f7f', .12], [.3, 1, .22, '#5fe0c0', .13], [0, 1.04, .1, '#ffffff', .15], [.52, .92, .1, '#7f9fff', .1], [-.6, .9, .05, '#ffffff', .11]]) mu.push(verf(k === '#ffffff' ? bol(r, 18, 14).translate(x, y, z) : new THREE.OctahedronGeometry(r).translate(x, y, z), k)); voeg(voegSamen(mu), tekening(L, { licht: .55, glans: 1, rand: .5, wolk: 0, sneeuw: false }), 0, 0, 0, kist);
    kist.gloed = halo('#ffd978', 1, kist, 0, 1.2, .2);
  }
  const feest = confetti(['#ffd34e', '#ffffff', '#7fe8e0', '#ff9fd0', '#b79bff'], { n: 240, bron: [[3.1, YB + 1.1, .7]], kracht: 8, spreiding: .75, maat: .1 }); scene.add(feest);

  // --- luchtbellen en zwevende lichtjes ---
  const BN = 60, bel = new THREE.InstancedMesh(bol(.09, 14, 10), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,w;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;n=normalize(normal);gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 n,w;void main(){vec3 v=normalize(cameraPosition-w);float f=1.-max(dot(n,v),0.);float s=smoothstep(.9,.97,dot(n,normalize(vec3(-.4,.6,.7))));gl_FragColor=vec4(vec3(.85,.98,1.),.08+pow(f,2.)*.65+s*.8);}' }), BN), bd = Array.from({ length: BN }, () => [R(), R() * 6.28, R(), .4 + R()]); bel.frustumCulled = false; scene.add(bel);
  const plank = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 900 }, (_, i) => i % 3 === 1 ? R() * 18 : (R() - .5) * 20), 3)), new THREE.ShaderMaterial({ uniforms: W, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uT,cy;varying float a;void main(){vec3 p=position;p.y=mod(p.y-uT*.12-cy,18.)-9.+cy;p.x+=sin(uT*.3+position.y*3.)*.4;p.z-=2.;a=max(0.,.4+.6*sin(uT*1.2+position.x*7.));vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=46./-m.z;}', fragmentShader: 'varying float a;uniform float zicht;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.5,.95,1.),vec3(1.),zicht),smoothstep(.5,.05,d)*a*.55);}' })); plank.frustumCulled = false; scene.add(plank);

  const kijk = V(), p3 = V(); let dv = 12, e = 0, smal = 0, py = 0; const tmp = new THREE.Color(), et = V();
  return {
    scene, camera, gloed: .34, drempel: .92, vignet: .24, diepte: .14, warm: .2, scherpte: { op: 13, voor: 7, achter: 40, marge: 7, straal: .006 }, opzij: .08, omlaag: .03,
    status(p) { const m = Math.round(DIEP * Math.pow(p, 1.7) / 10) * 10; return `${m.toLocaleString('nl-BE')} m diep, ${m < 200 ? 'hier schijnt de zon' : m < 1000 ? 'de schemerzone' : 'altijd donker'}`; },
    etiket() {
      if (e > .3) return null;
      for (const d of dier) { const o = smooth(5.2, 3.4, Math.abs(d.y - py + .4)); if (o > 0) { et.copy(d.g.position); et.y -= d.hoog; et.project(camera); return { naam: d.naam, weetje: d.weetje, x: (et.x + 1) / 2, y: (1 - et.y) / 2, o }; } }
      return null;
    },
    maat(a) { smal = a < 1 ? 1 : 0; camera.fov = smal ? 52 : 38; dv = smal ? 12.4 : 12; },
    zet(p, t, klaar, dt = .016) {
      L.uT.value = t; e = klaar ? e + dt : 0;
      const land = smooth(0, 3, e), y = diepte(p) - land * (1.02), z = Math.min(2.999, p * 3.3), i = Math.min(2, z | 0), q = smooth(0, 1, z - i); py = y;
      for (const k of ['zonK', 'hemelK', 'grondK']) L[k].value.copy(ZONES[i][k]).lerp(tmp.copy(ZONES[i + 1][k]), q); L.mistK.value.copy(ZONES[i].mist).lerp(tmp.copy(ZONES[i + 1].mist), q); W.b.value.copy(ZONES[i].b).lerp(tmp.copy(ZONES[i + 1].b), q); W.o.value.copy(ZONES[i].o).lerp(tmp.copy(ZONES[i + 1].o), q); W.cy.value = y; W.zicht.value = smooth(.34, .02, p);
      L.mistD.value = lerp(.03, .034, smooth(0, .4, p)); L.zonK.value.multiplyScalar(lerp(1.12, 1, smooth(0, .3, p))); BL.forEach(m => { m.uniforms.eigen.value = lerp(.05, .42, smooth(0, .5, p)); }); const lamp = smooth(.18, .42, p), goud = smooth(3.4, 5, e); boot.bundel.material.uniforms.a.value = lamp * .34; boot.gloed.material.opacity = lamp * .8;
      boot.position.set(-.35 + Math.sin(t * .31) * .35 * (1 - land) + Math.sin(p * 19) * .3 * (1 - land), y + Math.sin(t * .8) * .1 * (1 - land), .2); boot.rotation.set(Math.sin(t * .5) * .03 * (1 - land), -.72 + Math.sin(t * .23) * .12 * (1 - land), Math.sin(t * .6) * .035 * (1 - land), 'YXZ'); boot.schroef.rotation.x = t * (e > 3 ? 0 : 7);
      L.lampP.value.set(lerp(3.4, 3.1, goud), lerp(y - 1.2, YB + 2, goud), lerp(1.5, 1.4, goud)); L.lampK.value.set(1.5, 1.25, .72).multiplyScalar(lamp * 1.1 + goud * 1.3);
      const juich = smooth(4, 4.8, e) * smooth(15, 13, e); boot.kinderen.forEach((g, j) => g.zwaai(Math.max(juich * .55, .5 * smooth(.6, .9, Math.sin(t * .37 + j * 2))), t + j));
      scholen.forEach(s => { const a = t * .16 + s.i * 1.7, dicht = Math.abs(s.y - y) < 12; s.o.visible = dicht; if (!dicht) return; const cx = Math.cos(a) * 6.2, cz = -4.6 + Math.sin(a) * 2.6, dx = -Math.sin(a) * 6.2, dz = Math.cos(a) * 2.6, r = Math.atan2(-dz, dx); s.l.forEach(([x, w, d, f], j) => { m4.compose(p3.set(cx + x + Math.sin(t * .7 + f) * .25, s.y + w + Math.sin(t * .9 + f) * .2, cz + d), q4.setFromEuler(eu.set(0, r + Math.sin(t * .6 + f) * .18, Math.sin(t * .8 + f) * .08)), V(s.s, s.s, s.s)); s.o.setMatrixAt(j, m4); }); s.o.instanceMatrix.needsUpdate = true; });
      // dieren
      const D = (j, x, w, d, r = 0, hoog = 1) => { const o = dier[j]; o.hoog = hoog; o.g.visible = Math.abs(o.y - y) < 13; o.g.position.set(smal ? x * .5 : x, o.y + w, d); o.g.rotation.y = r; };
      D(0, 3.9 + Math.sin(t * .5) * .5, Math.sin(t * .9) * .15, -.6, Math.sin(t * .5 + 1.4) > 0 ? .3 : 2.8, .75); D(1, 4.2 + Math.sin(t * .13) * 1, .3 + Math.sin(t * .6) * .15, -1.8, 2.7, 1.15); dier[1].vin.forEach((v, j) => { v.rotation.x = v.q * (.15 + .5 * Math.sin(t * 1.7 + (j > 1 ? 1 : 0))); v.rotation.y = -.35 * v.q; }); dier[1].g.rotation.z = .12;
      D(2, 4.1, Math.sin(t * .8) * .2, -1, -.35, 1.35); dier[2].arm.forEach((o, j) => { o.rotation.z = .12 + .2 * Math.sin(t * 1.3 + j * .9); o.rotation.y = -o.a + .15 * Math.sin(t * .9 + j); });
      D(3, 4.6 + Math.sin(t * .1) * .8, .3 + Math.sin(t * .4) * .2, -6.2, 2.85, 1.9); dier[3].staart.rotation.z = Math.sin(t * 1.1) * .28; dier[3].g.rotation.z = Math.sin(t * .4) * .04;
      D(4, 4, Math.sin(t * .55) * .35, -1.2, 0, 2.5); D(5, 4.4 + Math.sin(t * .3) * .3, Math.sin(t * .7) * .15, -1.2, 2.75, 1.25);
      kwallen.forEach(o => { o.position.y = o.y0 + Math.sin(t * .5 + o.i) * .45 + ((t * .02) % 1) * 0; o.visible = Math.abs(o.y0 - y) < 14; });
      // kist
      kist.deksel.rotation.x = -1.9 * smooth(2.8, 3.8, e) - (e > 3.8 ? Math.exp(-(e - 3.8) * 3) * Math.sin((e - 3.8) * 9) * .15 : 0); kist.gloed.scale.setScalar(.01 + goud * (6 + .4 * Math.sin(t * 2.2))); kist.gloed.material.opacity = goud * .75; feest.zet(e - 3.5);
      bd.forEach(([f0, a, r, s], j) => { const f = (t * .16 * s + f0) % 1, b = (.35 + r) * Math.min(1, f * 8) * (1 - smooth(.85, 1, f)); bel.setMatrixAt(j, m4.makeScale(b, b, b).setPosition(boot.position.x - 1.5 + Math.sin(a + f * 9) * .25 + (r - .5) * (j % 3 ? .6 : 9), y + .2 + f * 6.5 - (j % 3 ? 0 : 4), (j % 3 ? .1 : (r - .6) * 6))); }); bel.instanceMatrix.needsUpdate = true;
      camera.position.set(Math.sin(t * .1) * .3 + land * .7, Math.max(YB + 1.2, y + .7 - land * .1), dv + .2 - land * lerp(1.1, -3.2, smal)); camera.lookAt(kijk.set(.35 + land * (smal ? 1.4 : .75), y + .1, -1));
    },
  };
}
