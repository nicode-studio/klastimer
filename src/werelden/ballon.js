// 3e leerjaar. Geïllustreerde vallei: een luchtballon stijgt van de weide naar een berghut en landt daar bij zonsondergang.
import * as THREE from 'three';
import { V, C, RUIS, rng, clamp, lerp, smooth, noise, fbm, verf, voegSamen } from '../kern/hulp.js';
import { bakSchaduw, dennentros, gras, grond, kruinen, lucht, maakLicht, tekening, trossen, veldU } from '../kern/natuur.js';
import { bloem, bol, cil, huisje, kind, rots, schaap } from '../kern/decor.js';
import { confetti } from '../kern/feest.js';

// Het licht van de dag: heldere ochtend, warme middag, gouden avond.
const DAG = [
  { zonK: '#ffe7b8', hemelK: '#86aeea', mistK: '#c2e0ee', a: '#4a9be0', b: '#a6d8f0', h: '#fff0d2' },
  { zonK: '#ffe2a8', hemelK: '#86aeea', mistK: '#b9dcf0', a: '#3f92de', b: '#93cff1', h: '#fdf0cf' },
  { zonK: '#ffb873', hemelK: '#9c93d8', mistK: '#f0bfae', a: '#5a68c0', b: '#f2a895', h: '#ffd592' },
].map(d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, C(v)])));
// Bekende hoogtes in meter, om onderweg mee te vergelijken.
const HOOGTES = [[330, 'de Eiffeltoren'], [694, 'Signal de Botrange'], [828, 'de Burj Khalifa']];

export default function maak(r3) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .3, 700), R = rng(61);
  const L = maakLicht({ zon: V(-.64, .56, .44), zonK: '#ffe7b8', hemelK: '#86aeea', grondK: '#6f9444', mistK: '#c2e0ee', mistD: .0062 });
  const voeg = (g, m, x = 0, y = 0, z = 0, ouder = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); ouder.add(o); return o; };
  const T = tekening(L), werpers = [], WATER = -6.4, TOP = 15, TX = 8.2, TZ = -9.5;

  // --- vallei: weide vooraan, een meer in de diepte, beboste heuvels en bergen erachter ---
  const meer = (x, z) => Math.hypot((x + 7) / 23, (z + 40) / 13) + (noise(x * .13, z * .13) - .5) * .35;
  const richel = (x, z) => 1 - Math.abs(noise(x, z) * 2 - 1);
  const land = (x, z) => {
    const dal = smooth(-5.5, -22, z), ver = smooth(-52, -80, z), berg = smooth(-84, -138, z);
    let y = (fbm(x * .1 + 5, z * .1 + 2) - .5) * lerp(.7, 5, dal) - dal * 4.6 + ver * 5 + Math.abs(x) * .035 * dal;
    y = lerp(WATER - 1.3, y, smooth(.82, 1.2, meer(x, z)));
    return y + berg * (8 + 38 * Math.pow(richel(x * .017 + 3.3, z * .012), 1.7) + 13 * richel(x * .05 + 9, z * .05)) * (.42 + .58 * smooth(6, 80, Math.abs(x + 12)));
  };
  // --- de beek: van de poel onder de waterval, over de weide en de helling, tot in het meer ---
  const POEL = V(TX - 3.1, 0, TZ + 7.1), baan = new THREE.CatmullRomCurve3([[POEL.x + .5, POEL.z - 1.6], [POEL.x, POEL.z], [POEL.x - 1.9, POEL.z + .7], [1.1, -2.9], [-.9, -4.7], [-1.2, -8], [.6, -12.5], [-.6, -18], [-3.4, -24], [-5, -31]].map(([x, z]) => V(x, 0, z)), false, 'centripetal');
  const BN = 150, beek = baan.getSpacedPoints(BN), breed = beek.map((_, i) => { const f = i / BN; return lerp(lerp(1.75, .62, smooth(.03, .16, f)), 1.7, smooth(.55, 1, f)); });
  { let y = 1e9; beek.forEach(p => { y = Math.min(y - .004, land(p.x, p.z) - .16); p.y = Math.max(WATER, y); }); }
  // dichtstbijzijnde punt van de beek: [afstand gedeeld door halve breedte, waterhoogte]
  const bijBeek = (x, z) => { let d = 1e9, y = 0; if (z < -36 || Math.abs(x) > 18) return [99, 0]; for (let i = 0; i <= BN; i++) { const p = beek[i], q = Math.hypot(x - p.x, z - p.z) / breed[i]; if (q < d) { d = q; y = p.y; } } return [d, y]; };
  const h = (x, z) => { const y = land(x, z), [d, w] = bijBeek(x, z); return d > 3 ? y : lerp(Math.min(y, w - .42), Math.max(y, lerp(w + .1, y, smooth(1.2, 3, d))), smooth(.55, 1.25, d)); };
  const vlekken = [[TX - 1, TZ + 1.5, 5, .4]], veld = veldU({ g1: '#5c9c3c', g2: '#8cc04a', g3: '#cfd267', vlekken });
  const hemel = lucht(L, { dekking: .52 }), hU = hemel.material.uniforms; scene.add(hemel);
  scene.add(grond(L, veld, h, { x0: -190, x1: 190, z0: -215, z1: 14, nx: 340, nz: 320, mx: 2.1, mz: 2.1, akker: [-58, -72], extra: `
      {float hg=vP.y,st=1.-n.y,q=fbm2(vP.xz*.11+vP.y*.09),q2=n2(vP.xz*.7+vP.y*.6);float ber=smoothstep(3.,9.,hg-q*3.)*smoothstep(-70.,-92.,vP.z);
      vec3 ro=mix(vec3(.40,.42,.50),vec3(.66,.60,.56),smoothstep(.3,.7,q+.25*(q2-.5)));ro*=.86+.24*q2;vec3 al=mix(vec3(.30,.52,.22),vec3(.52,.66,.27),q);
      k=mix(k,mix(al,ro,smoothstep(.13,.3,st+(q-.5)*.35+hg*.006)),ber);k=mix(k,vec3(.93,.95,1.),smoothstep(24.,28.,hg+(q-.5)*16.-st*9.)*ber);
      float oe=smoothstep(.55,.0,abs(vP.y-(${WATER.toFixed(2)}))-.18)*smoothstep(-14.,-20.,vP.z)*step(-60.,vP.z);k=mix(k,vec3(.86,.75,.5),oe);}` }));
  const droog = (x, z, m = 1.15) => bijBeek(x, z)[0] > m;
  scene.add(gras(L, veld, h, (x, z) => droog(x, z) && (z > -26 || R() < .5), { n: 62000, hoog: .36, R: rng(8), plek: r => { const d = Math.pow(r(), 1.6) * 30, z = 8.5 - d; return [(r() * 2 - 1) * (5 + d * .85), z]; } }));

  // --- meer met zachte oeverlijn ---
  {
    const g = new THREE.PlaneGeometry(76, 48, 90, 60).rotateX(-Math.PI / 2).translate(-7, WATER, -40), p = g.attributes.position, d = new Float32Array(p.count); for (let i = 0; i < p.count; i++) d[i] = WATER - h(p.getX(i), p.getZ(i)); g.setAttribute('diep', new THREE.BufferAttribute(d, 1));
    voeg(g, new THREE.ShaderMaterial({ uniforms: { ...L, b: hU.b, h: hU.h }, transparent: true,
      vertexShader: 'attribute float diep;varying float d,vD;varying vec3 w;void main(){d=diep;w=position;vec4 m=viewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: `uniform float uT,mistD;uniform vec3 zon,zonK,hemelK,mistK,b,h;varying float d,vD;varying vec3 w;${RUIS}void main(){if(d<0.)discard;vec3 v=normalize(cameraPosition-w);float f=pow(1.-v.y,2.);float g=n2(vec2(w.x*.5+uT*.1,w.z*1.7-uT*.12))*.6+n2(vec2(w.x*1.3-uT*.14,w.z*4.))*.4;
        vec3 c=mix(vec3(.18,.62,.66),vec3(.06,.33,.52),smoothstep(0.,1.2,d));c=mix(c,mix(b,h,.3),f*.62);c*=.82+.3*zonK;c+=zonK*smoothstep(.71,.77,g)*.42;c*=1.-.1*smoothstep(.4,.3,g);
        float s=smoothstep(.10,.04,abs(d-.16-.07*sin(uT*.7+w.x*.8)))*.5+smoothstep(.12,.02,d)*.7;c=mix(c,vec3(1.),s);c=mix(c,mistK,1.-exp(-pow(vD*mistD,1.35)));gl_FragColor=vec4(c,.97);}` }));
    for (const [x, z, k, q] of [[-13, -36, '#ff7f6b', .5], [-2, -43, '#ffd34e', -.6]]) { const l = [verf(bol(1, 20, 12).scale(1.05, .34, .4), '#8a5a3c'), verf(cil(.03, .04, 2.1, 8).translate(0, 1.1, 0), '#7b5238')], s = new THREE.Shape(); s.moveTo(.06, .3); s.lineTo(.06, 2.1); s.quadraticCurveTo(.95, 1.1, 1, .3); l.push(verf(new THREE.ShapeGeometry(s, 10), k)); const o = voeg(voegSamen(l), tekening(L, { dubbel: true, rand: .2 }), x, WATER + .1, z); o.rotation.y = q; o.scale.setScalar(.95); }
  }

  // --- stromend water, stenen langs de oever en schuim onder de waterval ---
  const STROOM = `uniform float uT;uniform vec3 zonK,hemelK,mistK;uniform float mistD;${RUIS}
      vec3 waterK(vec3 diep,vec3 licht,float g,float schuim){vec3 c=mix(diep,licht,g);c=mix(c,vec3(1.),schuim);return c*(hemelK*.42+zonK*.72);}`;
  {
    const P = [], W = [], D = [], I = [], M = 10; beek.forEach((p, i) => { const q = beek[Math.min(BN, i + 1)], o = beek[Math.max(0, i - 1)], n = V(q.z - o.z, 0, o.x - q.x).normalize(), b = breed[i] * 1.35; for (let j = 0; j <= M; j++) { const u = j / M * 2 - 1, x = p.x + n.x * u * b, z = p.z + n.z * u * b; P.push(x, p.y, z); W.push(u * b, i / BN * 46, i / BN); D.push(p.y - h(x, z)); if (i < BN && j < M) { const k = i * (M + 1) + j; I.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(W, 3)); g.setAttribute('diep', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I);
    const beekM = new THREE.ShaderMaterial({ uniforms: { ...L, poel: { value: POEL } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 s;attribute float diep;varying vec3 v,w;varying float d,z;void main(){v=s;d=diep;w=position;vec4 m=viewMatrix*vec4(position,1.);z=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: `varying vec3 v,w;varying float d,z;uniform vec3 poel;${STROOM}void main(){if(d<-.01)discard;float pl=smoothstep(.13,.04,v.z);vec2 q=vec2(v.x*2.6,v.y*1.1-uT*1.25);q.x+=.5*n2(vec2(v.y*.8-uT*.5,v.x));float g=n2(q)*.6+n2(q*vec2(2.3,1.9)+4.)*.4;
        float r=length((w.xz-poel.xz-vec2(.35,-1.05))*vec2(1.,1.2));float kring=smoothstep(.62,.95,.5+.5*sin(r*9.-uT*4.5+2.*n2(w.xz*2.)))*smoothstep(2.3,.6,r);
        float sch=smoothstep(.62,.72,g)*(1.-pl)*.75+kring*pl*.7+smoothstep(.13,.03,d-.05*n2(vec2(v.y*3.-uT,v.x*4.)))*.8+pl*smoothstep(1.15,.35,r+.5*n2(w.xz*3.+vec2(uT*.7,-uT)));
        vec3 c=waterK(vec3(.05,.36,.50),vec3(.32,.76,.78),smoothstep(.1,.7,g)*.6+.25*smoothstep(.4,.05,d),clamp(sch,0.,1.));gl_FragColor=vec4(mix(c,mistK,1.-exp(-pow(z*mistD,1.35))),1.);}` }); voeg(g, beekM);
    const st = [], q = rng(33), steen = (x, z, r, dy = 0) => { const b = new THREE.SphereGeometry(1, 22, 16), p = b.attributes.position, a = q() * 9; for (let i = 0; i < p.count; i++) { const f = 1 + .22 * Math.sin(p.getX(i) * 2.3 + a) * Math.cos(p.getZ(i) * 2.1 + a) + .1 * Math.sin(p.getY(i) * 4 + a); p.setXYZ(i, p.getX(i) * f * r * 1.15, p.getY(i) * f * r * .72, p.getZ(i) * f * r); } b.computeVertexNormals(); const y = h(x, z) + r * .18 + dy, k = C(['#a79b9a', '#b9a893', '#94909b'][q() * 3 | 0]); st.push(verf(b.rotateY(q() * 6).translate(x, y, z), (c, X, Y) => c.copy(k).lerp(C('#7fa84c'), smooth(y + r * .25, y + r * .62, Y) * .8).lerp(C('#5d6470'), smooth(y - r * .1, y - r * .5, Y) * .6))); };
    beek.forEach((p, i) => { if (i % 3 || i > BN * .62) return; const o = beek[i + 1], n = V(o.z - p.z, 0, p.x - o.x).normalize(); for (const s of [-1, 1]) if (q() < .62 || i < 26) steen(p.x + n.x * s * breed[i] * (1.08 + q() * .3), p.z + n.z * s * breed[i] * (1.08 + q() * .3), .16 + q() * (i < 26 ? .3 : .2)); });
    for (const [x, z, r, d] of [[1.75, -1.5, .75, 0], [-1.4, -1.7, .7, 0], [2.3, -.3, .5, 0], [-.55, -.3, .26, .3], [1.05, .25, .2, .28]]) steen(POEL.x + x, POEL.z + z, r, d);
    werpers.push(voeg(voegSamen(st), T));
  }

  // --- bossen, dorp en weide ---
  {
    const bomen = [], palet = [['#3f7d3c', '#93c455'], ['#4a8a45', '#a9d060'], ['#5d8f3c', '#c3cf5c']], naald = [['#285f52', '#67a86f'], ['#2f6a4c', '#7fb56a']], stam = [];
    const zet = (x, z, s, den, dicht, blad) => { const y = h(x, z) - .15, [donker, licht] = den ? naald[R() * 2 | 0] : palet[R() * 3 | 0]; bomen.push({ x, y, z, s, donker, licht, dicht, blad, trossen: den ? dennentros(R, .95) : trossen(R, 1.05) }); stam.push([x, y, z, s]); };
    for (const [x, z, s, d] of [[-9.5, -5, 1.5, 1], [-11.6, -7.6, 1.9, 1], [-7.8, -8.6, 1.4, 0], [-13.6, -4.6, 1.6, 0], [-14.8, -9.5, 2, 1], [13.6, -5.5, 1.7, 1], [15.2, -8, 1.6, 0], [3.2, -11.5, 1.2, 1], [-5.2, -12.5, 1.3, 1]]) zet(x, z, s, d, 100, .27);
    for (let i = 0, k = 0; i < 6000 && k < 330; i++) { const z = -13 - Math.pow(R(), .8) * 88, x = (R() * 2 - 1) * (16 - z * .8); if (meer(x, z) < 1.32 || !droog(x, z, 2) || noise(x * .055 + 2, z * .055) < .47 || h(x, z) > 13 || (x > 1 && x < 14 && z > -18)) continue; zet(x, z, 1.2 + R() * 1.1, R() < .62, 15, .62); k++; }
    const m = kruinen(L, bomen), o = new THREE.InstancedMesh(verf(cil(.09, .17, 1.7, 8).translate(0, .75, 0), '#8a6244'), T, stam.length), m4 = new THREE.Matrix4(); scene.add(m, o); stam.forEach(([x, y, z, s], i) => o.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, y, z))); o.frustumCulled = false; werpers.push(m, o);
    for (const [x, z, s, q, k] of [[6, -33, 1.5, .3, '#e2735b'], [10.5, -36, 1.5, -.3, '#e8a24a'], [14.5, -32, 1.6, .1, '#d9665f'], [18, -38, 1.5, -.5, '#5f93b5'], [-31, -30, 1.7, .6, '#e2735b']]) { const d = voeg(huisje(k, undefined, x | 0), T, x, h(x, z) - .1, z); d.scale.setScalar(s); d.rotation.y = q; werpers.push(d); }
    const M = tekening(L, { buig: .1, dubbel: true }), q = new THREE.Quaternion(), e = new THREE.Euler();
    [['#ffffff', '#ffc53d', 1], ['#ff8fa3', '#fff1b8', 9], ['#ffd34e', '#f09a2e', 17], ['#8fa8f5', '#fff1b8', 25]].forEach(([k, hart, zaad]) => { const l = []; for (let i = 0; i < 2600 && l.length < 120; i++) { const d = Math.pow(R(), 1.4) * 15, z = 6.8 - d, x = (R() * 2 - 1) * (4 + d * .85); if (droog(x, z, 1.35) && noise(x * .5 + zaad, z * .5) > .64) l.push([x, z]); } const f = new THREE.InstancedMesh(bloem(k, hart), M, l.length); l.forEach(([x, z], i) => f.setMatrixAt(i, m4.compose(V(x, h(x, z) + .02, z), q.setFromEuler(e.set(.25 + R() * .3, R() * 6, 0)), V(1, 1, 1).multiplyScalar(.85 + R() * .65)))); f.frustumCulled = false; scene.add(f); });
  }
  const [lijf, kop] = schaap(), schapen = [[-6, -3.6, .95, .4], [-4.7, -5, .85, 2.5]].map(([x, z, s, q]) => { const g = new THREE.Group(); g.position.set(x, h(x, z), z); g.scale.setScalar(s); g.rotation.y = q; scene.add(g); voeg(lijf, T, 0, 0, 0, g); g.kop = voeg(kop, T, .46, .66, 0, g); werpers.push(g); return g; });

  // twee vriendjes zwaaien de ballon uit
  const zwaaiers = [[-2.5, -.9, .75, { haar: 'krul', haarK: '#2f2428', trui: '#ffc247', huid: '#a86a45' }], [-3.35, -1.5, .6, { haar: 'kort', haarK: '#d9913f', trui: '#b79bff' }]].map(([x, z, q, o]) => { const g = kind(T, o); g.position.set(x, h(x, z), z); g.rotation.y = q; g.scale.setScalar(.6); scene.add(g); werpers.push(g); return g; });

  // --- rots met de berghut: het doel van de reis ---
  const topH = (x, z) => TOP + .28 * (1 - Math.hypot(x - TX, z - TZ) / 3.6) + (noise(x * .9, z * .9) - .5) * .16;
  const GEUL = 1.98; // richting waarin de waterval valt
  const rand = a => 3.55 * (1 + (noise(Math.cos(a) * 1.7 + 7, Math.sin(a) * 1.7 + 4) - .5) * .4);
  const ri = V(Math.cos(GEUL), 0, Math.sin(GEUL)), zij = V(-ri.z, 0, ri.x), LIP = rand(GEUL) - .02;
  const bronPad = new THREE.CatmullRomCurve3([[-1.7, -2.5], [-1.25, -1.2], [-.5, .1], [ri.x * LIP * .55, ri.z * LIP * .55], [ri.x * (LIP - .7), ri.z * (LIP - .7)], [ri.x * LIP, ri.z * LIP]].map(([x, z]) => V(TX + x, 0, TZ + z))).getSpacedPoints(48), bijBron = (x, z) => Math.min(...bronPad.map(p => Math.hypot(x - p.x, z - p.z)));
  const topK = (x, z) => topH(x, z) - .36 * smooth(.66, .3, bijBron(x, z));
  {
    const N = 220, M = 110, P = [], K = [], I = [], c = new THREE.Color(), y0 = -9;
    for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) {
      const a = j / N * 6.28319, f = i / M, y = lerp(y0, TOP, f), ca = Math.cos(a), sa = Math.sin(a), laag = Math.sin(y * 1.25 + noise(ca * 2 + 3, sa * 2) * 5);
      let q = rand(a) * (.8 + .75 * Math.pow(1 - f, 1.7)) + .2 * laag + (noise(ca * 3 + 5, sa * 3 + y * .34) - .5) * 1.25 + (noise(ca * 8, sa * 8 + y * 1.1) - .5) * .34; q = lerp(q, rand(a), smooth(.93, 1, f)); { const da = Math.atan2(Math.sin(a - GEUL), Math.cos(a - GEUL)), onder = smooth(1, .9, f); q += onder * (-.62 * Math.exp(-((da / .17) ** 2)) + .3 * Math.exp(-(((Math.abs(da) - .36) / .14) ** 2)) * (.6 + .6 * noise(y * .8, da > 0 ? 3 : 8))); }
      P.push(TX + ca * q, y, TZ + sa * q);
      const ruis = noise(a * 3 + 2, y * .55), rib = smooth(.35, .8, laag); c.set('#a98f7d').lerp(C('#dcc3a2'), ruis * .85).lerp(C('#8a7a80'), (1 - rib) * .38).lerp(C('#6f9a45'), smooth(.42, .66, noise(ca * 4 + 1, sa * 4 + y * .7)) * smooth(.55, 1, rib) * .85 + 0).lerp(C('#6f9a45'), smooth(TOP - .5 - noise(ca * 5 + 3, sa * 5) * 1.5, TOP - .1, y)); { const da = Math.abs(Math.atan2(Math.sin(a - GEUL), Math.cos(a - GEUL))); c.lerp(C('#56606f'), .72 * smooth(.26, .1, da)); } K.push(c.r, c.g, c.b);
      if (i === M) P[P.length - 2] -= .36 * smooth(.66, .3, bijBron(TX + ca * q, TZ + sa * q));
      if (i < M && j < N) { const o = i * (N + 1) + j; I.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); werpers.push(voeg(g, tekening(L, { rand: .15 })));
    const D = [], DK = [], DI = []; for (let i = 0; i <= 26; i++) for (let j = 0; j <= N; j++) { const a = j / N * 6.28319, q = rand(a) * i / 26, x = TX + Math.cos(a) * q, z = TZ + Math.sin(a) * q; const nat = smooth(.6, .3, bijBron(x, z)); D.push(x, i === 26 ? TOP - .36 * smooth(.66, .3, bijBron(x, z)) : topK(x, z), z); c.set('#79b045').lerp(C('#7d6a58'), nat); DK.push(c.r, c.g, c.b); if (i < 26 && j < N) { const o = i * (N + 1) + j; DI.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } }
    const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); d.setAttribute('color', new THREE.Float32BufferAttribute(DK, 3)); d.setIndex(DI); d.computeVertexNormals(); werpers.push(voeg(d, T));
    scene.add(gras(L, veld, topH, (x, z) => Math.hypot(x - TX, z - TZ) < rand(Math.atan2(z - TZ, x - TX)) - .05 && Math.hypot(x - TX - 1, z - TZ + .7) > 1.2 && bijBron(x, z) > .6, { n: 5200, hoog: .3, R: rng(4), plek: q => [TX + (q() * 2 - 1) * 4.2, TZ + (q() * 2 - 1) * 4.2] }));
    const st = [], s2 = [[TX + 2.6, TZ - 1.2, .95, 1], [TX - .9, TZ - 2.4, .8, 1], [TX + 2.2, TZ + 1.5, .55, 0]]; for (const [x, z, s, n] of s2) st.push({ x, y: topH(x, z) - .15, z, s, donker: n ? '#2f6a4c' : '#4a8a45', licht: n ? '#7fb56a' : '#b4d65a', dicht: 100, blad: .27, trossen: n ? dennentros(R) : trossen(R) });
    for (let i = 0; i < 26; i++) { let a = R() * 6.28; const y = -3 + R() * 16.5; if (Math.abs(a - GEUL) < .42) a += .9; const q = rand(a) * (.8 + .75 * Math.pow(1 - (y - y0) / 24, 1.7)) + .15; st.push({ x: TX + Math.cos(a) * q, y: y - .2, z: TZ + Math.sin(a) * q, s: .45 + R() * .5, donker: '#3d7f3f', licht: '#a5cf5c', dicht: 100, blad: .42, trossen: [[0, .3, 0, .6], [.5, .15, .1, .42], [-.45, .1, 0, .45]] }); }
    const b = kruinen(L, st, rng(9)); scene.add(b); werpers.push(b); const o = new THREE.InstancedMesh(verf(cil(.09, .15, 1.6, 8).translate(0, .7, 0), '#8a6244'), T, 3), m4 = new THREE.Matrix4(); s2.forEach(([x, z, s], i) => o.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, topH(x, z) - .1, z))); scene.add(o); werpers.push(o);
    const hut = voeg(huisje('#d9665f', '#fff1d8', 3), T, TX + 1, topH(TX + 1, TZ - .7) - .05, TZ - .7); hut.rotation.y = -.42; hut.scale.setScalar(.98); werpers.push(hut);
    werpers.push(voeg(verf(cil(.035, .05, 2.9, 10).translate(0, 1.45, 0), '#b98a5c'), T, TX - .55, topH(TX - .55, TZ - .5), TZ - .5));
  }
  const vlagG = new THREE.PlaneGeometry(1.1, .62, 18, 4).translate(.55, 0, 0), vlag = voeg(verf(vlagG, (c, x, y) => c.set(Math.abs(y) < .11 ? '#fff6ea' : '#ff6f5b')), tekening(L, { dubbel: true, rand: .1 }), TX - .52, TOP, TZ - .5);
  // --- waterval: drie gebogen lagen in een geul, over een richel, tot in de poel ---
  const schuimM = tekening(L, { kleur: '#ffffff', rand: .35, wolk: 0 }), voet = V(POEL.x + .42, beek[2].y, POEL.z - 1.1), SPN = 80, schuim = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), schuimM, SPN), sd = Array.from({ length: SPN }, () => ({ a: R() * 6.283, q: Math.sqrt(R()), s: .6 + R() * .7, f: R() })); schuim.frustumCulled = false; scene.add(schuim);
  {
    const HT = TOP - .13, RICHEL = 6.2, eind = V(voet.x, voet.y - .1, voet.z), DIEP = HT - eind.y, lip = V(TX, 0, TZ).addScaledVector(ri, LIP);
    // middellijn na de rand: het water behoudt zijn vaart, buigt over de rand en valt dan steeds steiler, met een richel halverwege
    const mid = y => { const d = HT - y, t = d / DIEP, o = lip.clone().addScaledVector(ri, Math.min(1.05, Math.sqrt(Math.max(0, d)) * .62)); o.lerp(eind, smooth(.25, 1, t) * .96 + .04 * t); o.addScaledVector(ri, smooth(RICHEL + .35, RICHEL - .5, y) * .32 * (1 - smooth(.7, 1, t))); o.y = y; return o; };
    // Eén doorlopend vlies: eerst de beek over de top (negatieve afstand), daarna de val. De lagen 1 en 2 geven dikte.
    for (const [laag, wijd, uit] of [[0, 1, 0], [1, .76, .12], [2, .42, .22]]) {
      const P = [], U = [], I = [], m = 20, rij = []; if (!laag) bronPad.forEach((p, i) => { if (i === bronPad.length - 1) return; const f = i / (bronPad.length - 1), o = bronPad[Math.max(0, i - 1)], q = bronPad[i + 1], n = V(-(q.z - o.z), 0, q.x - o.x).normalize(); rij.push([V(p.x, lerp(topH(p.x, p.z) - .1, HT, smooth(.55, 1, f)), p.z), n, lerp(.14, .5, smooth(0, .8, f)), -(1 - f) * 6.6]); });
      for (let i = 0; i <= 110; i++) { const d = DIEP * Math.pow(i / 110, 1.9), y = HT - d; rij.push([mid(y), zij, .5 + .3 * smooth(0, DIEP, d) + .16 * smooth(RICHEL + .2, RICHEL - .8, y), d]); }
      rij.forEach(([c, n, b, d], i) => { for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1, val = smooth(0, 1.2, d), p = c.clone().addScaledVector(n, u * b * wijd + (noise(d * .5 + laag * 3, 2) - .5) * .22 * wijd * val).addScaledVector(ri, (uit + Math.sqrt(1 - u * u * .96) * .24 + (noise(u * 3 + laag * 5, d * .35) - .5) * .16) * val); if (d <= 0) p.y += .03 * (1 - u * u); P.push(p.x, p.y, p.z); U.push(u, d, d / DIEP); if (i < rij.length - 1 && j < m) { const k = i * (m + 1) + j; I.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(U, 3)); g.setIndex(I);
      const o = voeg(g, new THREE.ShaderMaterial({ uniforms: { ...L, laag: { value: laag }, ri: { value: HT - RICHEL } }, side: THREE.DoubleSide, transparent: true, vertexShader: 'attribute vec3 s;varying vec3 v;varying float z;void main(){v=s;vec4 m=viewMatrix*vec4(position,1.);z=-m.z;gl_Position=projectionMatrix*m;}',
        fragmentShader: `varying vec3 v;varying float z;uniform float laag,ri;uniform vec3 zon;${STROOM}
          // strengen: op de beek korte rimpels, voorbij de rand lange golven die versnellen naar beneden
          float streng(vec2 p){float y=(p.y>0.?pow(p.y+.35,.72)*2.2-1.033:p.y*2.)-uT*(1.55+laag*.25);p.x+=.16*sin(y*.9+laag*2.)+.1*n2(vec2(p.x*3.,y*.7));return n2(vec2(p.x*(5.+laag*1.5)+laag*7.,y*.75))*.62+n2(vec2(p.x*13.+laag*3.,y*1.6))*.38;}
          void main(){float k=streng(v.xy),k2=streng(v.xy+vec2(.07,0.)),val=smoothstep(-.15,1.3,v.y),rand=1.-abs(v.x);
          float gat=smoothstep(laag*.17+.2,laag*.17+.36,k+rand*.6-.12);float a=smoothstep(0.,.22,rand+(k-.5)*.42)*mix(1.,gat*smoothstep(.05,1.1,v.y+k*.5),step(.5,laag));if(a<.02)discard;
          float reli=mix(.62,clamp(.5+(k2-k)*3.4,0.,1.),val);float schuim=smoothstep(.56,.74,k+.16*laag)*.85*val;
          // op de beek: een lichte oever en hier en daar een glinstering; op de rand een glad, glazig randje dat in strengen breekt
          schuim=max(schuim,(1.-val)*max(smoothstep(.72,.8,k)*.7,smoothstep(.34,.08,rand+(k-.5)*.35)*.6));
          float glas=smoothstep(-.55,.02,v.y)*smoothstep(.75,.05,v.y);
          float r2=v.y-ri;schuim=max(schuim,smoothstep(.0,.25,r2)*smoothstep(1.5,.35,r2+.6*k)*.95);schuim=max(schuim,smoothstep(.86,1.,v.z+.12*k));
          float bol=mix(1.,.62+.38*sqrt(max(0.,1.-v.x*v.x)),val);vec3 c=waterK(vec3(.10,.42,.58),vec3(.50,.84,.90),mix(.35+.4*smoothstep(.3,.7,k),smoothstep(.2,.75,k)*.7+laag*.16,val)+glas*.3,schuim);c*=bol*mix(.76,1.08,reli);
          gl_FragColor=vec4(mix(c,mistK,1.-exp(-pow(z*mistD,1.35))),a*(laag<.5?.97:.9));}` })); o.renderOrder = 1 + laag;
    }
    // rotsblokken: twee grote houden de rand vast, kleinere volgen de beek, een groep draagt de richel
    const q = rng(71), kl = [], blok = (p, r, k) => kl.push(rots(r, q, k).translate(p.x, p.y, p.z)), bijLip = (s, d, y) => lip.clone().addScaledVector(zij, s).addScaledVector(ri, d).setY(HT + y);
    for (const s of [-1, 1]) {
      blok(bijLip(s * .92, -.18, .02), .52, '#a58e7c'); blok(bijLip(s * .8, .16, -.34), .36, '#8f7f78'); blok(bijLip(s * 1.42, -.1, -.1), .4, '#b39c86'); blok(bijLip(s * .74, -.75, .04), .24, '#b9a48e'); blok(bijLip(s * 1.12, .12, -.75), .42, '#98877c');
      for (let i = 6; i < 38; i += 4) { const p = bronPad[i], o = bronPad[i + 1], n = V(-(o.z - p.z), 0, o.x - p.x).normalize(), d = s * (.34 + .3 * i / 38 + q() * .12); if (q() < .8) blok(V(p.x + n.x * d, topH(p.x, p.z) - .03, p.z + n.z * d), .1 + q() * .11, ['#a79b9a', '#b9a893'][i % 2]); }
      const p = mid(RICHEL); for (const [d, z, y, k] of [[.74, .55, -.35, .52], [1.15, .8, -.5, .5], [1, .7, .12, .32]]) blok(p.clone().addScaledVector(zij, s * d).addScaledVector(ri, -z).setY(RICHEL + y), k, '#a08a7c');
    }
    blok(mid(RICHEL).addScaledVector(ri, -.45).setY(RICHEL - .5), .62, '#7d7f8c'); blok(bijLip(.06, -.02, -.3), .3, '#6f7680');
    werpers.push(voeg(voegSamen(kl), T));
    // varens en struikjes die over de rand hangen
    const gr = kruinen(L, [[-1.5, .02, -.05, .34], [1.75, 0, .05, .3], [-1.05, .2, -.62, .24], [1.28, .22, -.7, .26], [-1.95, -.1, -.3, .3]].map(([a, b, y, s]) => { const p = bijLip(a, b, y); return { x: p.x, y: p.y, z: p.z, s, donker: '#3d7f3f', licht: '#a5cf5c', dicht: 130, blad: .5, trossen: [[0, .35, 0, .7], [.6, .15, .15, .5], [-.55, .1, .1, .52], [.1, -.35, .3, .4]] }; }), rng(15)); scene.add(gr); werpers.push(gr);
  }
  // fijne nevel boven de poel
  const nevel = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return Array.from({ length: 5 }, (_, i) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); o.i = i; scene.add(o); return o; }); })();

  // --- stapelwolken die langzaam voorbijdrijven ---
  const wolken = [[-17, 11, -30, 2.7], [22, 8.5, -44, 3.2], [-34, 17, -52, 4.4], [2, 21, -62, 4.6], [-9, 5.8, -21, 1.6], [34, 19, -58, 4.2], [-13, 17.5, -17, 1.5], [15.5, 11.5, -5.5, .95]].map(([x, y, z, s], i) => {
    const l = [], q = rng(i + 90); for (let j = 0; j < 9; j++) { const u = j / 8 * 2 - 1; l.push([u * 2.1, .42 * (1 - u * u) + q() * .32, (q() - .5) * .9, .5 + .62 * (1 - u * u) * (.7 + q() * .5)]); }
    const m = kruinen(L, [{ x: 0, y: 0, z: 0, s, donker: '#dfe6f6', licht: '#ffffff', dicht: 60, blad: .62, trossen: l }], q, { wolk: true }); m.p = V(x, y, z); m.s = .1 + .07 * q(); scene.add(m); return m;
  });

  // --- de ballon ---
  const ballon = new THREE.Group(); scene.add(ballon);
  {
    const p = [[0, 1.62], [.36, 1.57], [.8, 1.34], [1.13, .95], [1.27, .48], [1.23, .02], [1.05, -.45], [.76, -.88], [.47, -1.22], [.31, -1.42]].reverse(), c = new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(90), g = new THREE.LatheGeometry(c, 192), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), b = 1 + .035 * Math.abs(Math.sin(a * 6)); q.setX(i, q.getX(i) * b); q.setZ(i, q.getZ(i) * b); } g.computeVertexNormals();
    const banen = ['#ff6f5b', '#fff3dc', '#ffc247', '#fff3dc', '#45a8b0', '#fff3dc'];
    // kleurbanen in de shader: scherpe randen, golvende sierband
    const m = tekening(L, { kleur: '#ffffff', rand: .5, glans: .12 }); banen.forEach((k, i) => { m.uniforms['k' + i] = { value: C(k) }; }); m.uniforms.band = { value: C('#2f6f8a') };
    m.vertexShader = 'varying vec3 vL;' + m.vertexShader.replace('void main(){', 'void main(){vL=position;'); m.fragmentShader = 'varying vec3 vL;uniform vec3 k0,k1,k2,k3,k4,k5,band;' + m.fragmentShader.replace('vec3 k=vK*(', `float ba=fract(atan(vL.z,vL.x)/6.28318+1.)*12.;int bi=int(mod(floor(ba),6.));vec3 bk=bi==0?k0:bi==1?k1:bi==2?k2:bi==3?k3:bi==4?k4:k5;float bf=fract(ba);bk*=1.-.16*(smoothstep(.05,0.,bf)+smoothstep(.95,1.,bf));
        float sch=.1*abs(sin(ba*3.14159));if(vL.y>.2-sch&&vL.y<.46+sch)bk=band;if(vL.y>.3&&vL.y<.36)bk=k2;if(vL.y<-1.02-sch*.8)bk=band;vec3 k=bk*vK*(`);
    voeg(g, m, 0, 0, 0, ballon);
    const l = [], v = (g2, k, x = 0, y = 0, z = 0) => l.push(verf(g2.translate(x, y, z), k)), MB = -2.32; // midden van de mand
    v(new THREE.LatheGeometry([[.0, -.22], [.34, -.22], [.37, -.16], [.42, .06], [.44, .22], [.38, .22], [.36, 0], [.0, -.1]].map(q => new THREE.Vector2(...q)), 56), '#c98d50'); 
    // gevlochten wilgentenen
    for (let i = 0; i < 6; i++) { const y = -.17 + i * .066, r = .372 + (y + .17) * .175, P = Array.from({ length: 73 }, (_, j) => { const a = j / 72 * 6.28319, o = r + .014 * Math.sin(a * 14 + (i % 2) * Math.PI); return V(Math.cos(a) * o, y, Math.sin(a) * o); }); v(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 110, .032, 6, true), i % 2 ? '#dca866' : '#bd8046', 0, MB); }
    l[0].translate(0, MB, 0); v(new THREE.TorusGeometry(.435, .05, 12, 48).rotateX(Math.PI / 2), '#8f5a36', 0, MB + .24);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + .52; v(new THREE.TubeGeometry(new THREE.LineCurve3(V(Math.cos(a) * .31, -1.4, Math.sin(a) * .31), V(Math.cos(a) * .43, MB + .24, Math.sin(a) * .43)), 1, .012, 6), '#7b5238'); if (i % 2) { v(bol(.095, 16, 12).scale(1, 1.25, .9), '#ecd0a0', Math.cos(a) * .5, MB - .02, Math.sin(a) * .5); v(new THREE.TorusGeometry(.03, .014, 6, 14), '#d9694f', Math.cos(a) * .5, MB + .11, Math.sin(a) * .5); } }
    v(cil(.085, .11, .1, 20), '#8a8fa6', 0, -1.5);
    voeg(voegSamen(l), T, 0, 0, 0, ballon);
    // dezelfde kinderen als in de ruimtereis
    ballon.reizigers = [[-.17, .05, .1, { haar: 'staart', haarK: '#5a3324', trui: '#45a8b0', huid: '#d99a6c' }], [.18, .02, -.12, { haar: 'kort', haarK: '#7a4a2c', trui: '#ff8a4a' }]].map(([x, z, q, o]) => { const g = kind(T, { ...o, benen: false }); g.scale.setScalar(.3); g.position.set(x, MB + .04, z); g.rotation.y = q; ballon.add(g); return g; });
    ballon.vlam = voeg(verf(new THREE.ConeGeometry(.08, .42, 14).translate(0, .2, 0), (k, x, y) => k.set('#ff9a3a').lerp(C('#fff0a8'), smooth(.4, 0, y))), tekening(L, { licht: 1.2, wolk: 0 }), 0, -1.48, 0, ballon); ballon.scale.setScalar(1.1);
  }

  // --- vogels, lampionnen en confetti ---
  const vs = new THREE.Shape(); vs.moveTo(0, .05); vs.quadraticCurveTo(.25, .1, .56, -.04); vs.quadraticCurveTo(.25, 0, 0, -.06); const vogelG = verf(new THREE.ShapeGeometry(vs, 8).rotateX(-Math.PI / 2), '#ffffff'), vM = tekening(L, { dubbel: true, wolk: 0 });
  const vogels = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); voeg(verf(bol(.07, 10, 8).scale(.8, .7, 2.2), '#ffffff'), vM, 0, 0, 0, g); g.v = [1, -1].map(s => { const o = voeg(vogelG, vM, 0, 0, 0, g); o.scale.x = s; return o; }); g.i = i; scene.add(g); return g; });
  const LN = 22, lam = new THREE.InstancedMesh(voegSamen([verf(new THREE.CylinderGeometry(.17, .13, .36, 16, 4), (k, x, y) => k.set('#ff9d4a').lerp(C('#fff0b4'), smooth(.18, -.16, y))), verf(new THREE.TorusGeometry(.13, .012, 6, 18).rotateX(Math.PI / 2).translate(0, -.18, 0), '#a8622f')]), tekening(L, { licht: .95, wolk: 0 }), LN), ld = Array.from({ length: LN }, (_, i) => [TX - 9 + R() * 12, R() * 3.2, TZ + 1 - R() * 7, R() * 6.28, .7 + R() * .5]); lam.frustumCulled = false; scene.add(lam);
  const feest = confetti(['#ff6f5b', '#ffffff', '#ffc247', '#45a8b0'], { n: 220, bron: [[TX - 3.1, TOP + .3, TZ + 2.4], [TX + 2.2, TOP + .3, TZ + 2]], kracht: 6.5 }); scene.add(feest);

  const wegt = [lam, feest, ballon, schuim, ...nevel, ...vogels, ...wolken]; wegt.forEach(o => { o.visible = false; }); scene.updateMatrixWorld(true); bakSchaduw(r3, scene, L, werpers, { midden: V(0, 0, -14), straal: 34 }); wegt.forEach(o => { o.visible = true; });

  let dv = 13, x0 = 0, e = 0; const kijk = V(), tmp = new THREE.Color(), m4 = new THREE.Matrix4(), LX = TX - 2.05, LZ = TZ + .7;
  return {
    scene, camera, gloed: .16, drempel: 1.02, vignet: .2, diepte: .16, warm: .5, scherpte: { op: 14.5, voor: 8, achter: 60, marge: 14, straal: .007 }, opzij: .07, omlaag: .04,
    status(p) { const m = Math.round(p * 120) * 10, v = HOOGTES.findLast(([q]) => m >= q); return `${m.toLocaleString('nl-BE')} m hoog${v ? `, hoger dan ${v[1]}` : ''}`; },
    maat(a) { camera.fov = a < 1 ? 46 : 36; dv = a < 1 ? lerp(15.5, 13.6, smooth(.45, 1, a)) : 13.2; x0 = a < 1 ? 1 : 0; },
    zet(p, t, klaar, dt = .016) {
      L.uT.value = t; e = klaar ? e + dt : 0;
      const f = clamp(p) * 2, i = Math.min(1, f | 0), q = smooth(0, 1, f - i); for (const k of ['zonK', 'hemelK', 'mistK']) L[k].value.copy(DAG[i][k]).lerp(tmp.copy(DAG[i + 1][k]), q); for (const k of ['a', 'b', 'h']) hU[k].value.copy(DAG[i][k]).lerp(tmp.copy(DAG[i + 1][k]), q); L.zonK.value.multiplyScalar(1.12);
      // reis omhoog, daarna een zachte landing naast de hut
      const los = smooth(0, .03, p), land = smooth(0, 3.6, e), zak = smooth(1.2, 4.2, e), na = e > 4.2 ? Math.exp(-(e - 4.2) * 2.6) * Math.sin((e - 4.2) * 8) * .1 : 0, vrij = 1 - smooth(2.6, 4.2, e);
      const y0 = h(0, -2) + 2.79, hoog = lerp(y0, TOP + 4.1, p), yL = topH(LX, LZ) + 2.77;
      ballon.position.set(lerp((x0 ? .2 : .1) + Math.sin(p * 8) * .5 * los + Math.sin(t * .21) * .14 * los + p * p * 1.1, LX, land), lerp(hoog, yL, zak) + Math.sin(t * .5) * .1 * los * vrij, lerp(-2, LZ, land));
      ballon.rotation.set(0, -.1 + Math.sin(p * 7) * .4 * (1 - land) + Math.sin(t * .13) * .15 * vrij, Math.sin(t * .43) * .025 * los * vrij + na);
      const v = Math.sin(t * .9) > .1 && e < 1.2 ? .75 + .35 * Math.sin(t * 31) * Math.sin(t * 17) : .001; ballon.vlam.scale.setScalar(Math.max(.001, v));
      const vy = lerp(TOP + .75, TOP + 2.75, smooth(3.6, 5.4, e)); vlag.position.y = vy; { const a = vlagG.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j); a.setZ(j, Math.sin(t * 4 - x * 5) * .1 * x); } a.needsUpdate = true; }
      feest.zet(e - 4.2); for (let j = 0; j < LN; j++) { const [x, y, z, a, s] = ld[j], u = e - 4.4 - (j % 7) * .42; m4.makeScale(u > 0 ? s * smooth(0, 1, u) : 0, u > 0 ? s * smooth(0, 1, u) : 0, u > 0 ? s * smooth(0, 1, u) : 0).setPosition(x + Math.sin(t * .4 + a) * .4, TOP - 3.5 + y + (u > 0 ? 7 * (1 - Math.exp(-u * .13)) : 0), z); lam.setMatrixAt(j, m4); } lam.instanceMatrix.needsUpdate = true;
      sd.forEach((o, j) => { const u = (t * .55 + o.f) % 1, b = Math.sin(u * Math.PI) * .125 * o.s, q = .15 + o.q * (.3 + u * .6); schuim.setMatrixAt(j, m4.makeScale(b * 1.2, b, b * 1.2).setPosition(voet.x + Math.cos(o.a) * q * 1.25, voet.y + Math.sin(u * Math.PI) * .22 * o.s, voet.z + .1 + Math.sin(o.a) * q)); }); schuim.instanceMatrix.needsUpdate = true;
      nevel.forEach(o => { const u = (t * .16 + o.i / 5) % 1; o.position.set(voet.x + Math.sin(o.i * 2.4) * .5, voet.y + .2 + u * 1.5, voet.z + .35); o.scale.setScalar(1.2 + u * 1.6); o.material.opacity = Math.sin(u * Math.PI) * .4; });
      zwaaiers.forEach((g, j) => { g.zwaai(lerp(.05, .85, smooth(-.2, .4, Math.sin(t * .45 + j * 1.2)) * (p < .3 ? 1 : 0)), t + j); }); ballon.reizigers.forEach((g, j) => { const juich = smooth(4.2, 5, e) * smooth(13, 11, e); g.zwaai(Math.max(juich, .75 * smooth(.55, .9, Math.sin(t * .4 + j * 2.4))), t + j * .7); });
      wolken.forEach(w => { const b = 44 + Math.abs(w.p.z) * .5; w.material.uniforms.schuif.value.set(((w.p.x + t * w.s * 1.6 + b) % (2 * b) + 2 * b) % (2 * b) - b, w.p.y + Math.sin(t * .15 + w.p.x) * .15, w.p.z); });
      const cy = lerp(hoog, TOP + 2.6, smooth(0, 3.5, e)), cp = 1.35;
      vogels.forEach(g => { const k = Math.ceil(g.i / 2), z = g.i % 2 ? -1 : 1, x = ((t * .55 + 9) % 44) - 22; g.position.set(x - k * .9, cy + 2.2 + Math.sin(t * .4) * .3 + z * k * .28, -12 - z * k * .7); g.rotation.y = Math.PI / 2; g.v.forEach((w, j) => { w.rotation.z = (j ? -1 : 1) * (.15 + .5 * Math.sin(t * 5.5 + g.i)); }); });
      schapen.forEach((g, j) => { const a = smooth(.1, .5, Math.sin(t * .33 + j * 1.9)); g.kop.position.y = lerp(.68, .24, a); g.kop.rotation.z = -a * .7; });
      const na2 = smooth(0, 4, e); camera.position.set(Math.sin(t * .1) * .35 + na2 * 2.6 * (x0 ? 1.7 : 1), cy + cp + p * 1.4, dv - na2 * 1.6 * (x0 ? 0 : 1)); camera.lookAt(kijk.set(na2 * 3.4 * (x0 ? 1.55 : 1), cy + lerp(.15, -.5, p), -4));
    },
  };
}
