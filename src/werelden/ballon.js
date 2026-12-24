// 2e graad. Geïllustreerde vallei: een luchtballon stijgt van de weide naar een berghut en landt daar bij zonsondergang.
import * as THREE from 'three';
import { V, C, RUIS, rng, clamp, lerp, smooth, noise, fbm, verf, voegSamen } from '../kern/hulp.js';
import { bakSchaduw, dennentros, gras, grond, kruinen, lucht, maakLicht, tekening, trossen, veldU } from '../kern/natuur.js';
import { bloem, bol, cil, doos, huisje, schaap } from '../kern/decor.js';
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
  const h = (x, z) => {
    const dal = smooth(-5.5, -22, z), ver = smooth(-52, -80, z), berg = smooth(-84, -138, z);
    let y = (fbm(x * .1 + 5, z * .1 + 2) - .5) * lerp(.7, 5, dal) - dal * 4.6 + ver * 5 + Math.abs(x) * .035 * dal;
    y = lerp(WATER - 1.3, y, smooth(.82, 1.2, meer(x, z)));
    return y + berg * (8 + 38 * Math.pow(richel(x * .017 + 3.3, z * .012), 1.7) + 13 * richel(x * .05 + 9, z * .05)) * (.42 + .58 * smooth(6, 80, Math.abs(x + 12)));
  };
  const vlekken = [[TX - 1, TZ + 1.5, 5, .4]], veld = veldU({ g1: '#5c9c3c', g2: '#8cc04a', g3: '#cfd267', vlekken });
  const hemel = lucht(L, { dekking: .52 }), hU = hemel.material.uniforms; scene.add(hemel);
  scene.add(grond(L, veld, h, { x0: -190, x1: 190, z0: -215, z1: 14, nx: 230, nz: 210, akker: [-58, -72], extra: `
      {float hg=vP.y,st=1.-n.y,q=fbm2(vP.xz*.11+vP.y*.09),q2=n2(vP.xz*.7+vP.y*.6);float ber=smoothstep(3.,9.,hg-q*3.)*smoothstep(-70.,-92.,vP.z);
      vec3 ro=mix(vec3(.40,.42,.50),vec3(.66,.60,.56),smoothstep(.3,.7,q+.25*(q2-.5)));ro*=.86+.24*q2;vec3 al=mix(vec3(.30,.52,.22),vec3(.52,.66,.27),q);
      k=mix(k,mix(al,ro,smoothstep(.13,.3,st+(q-.5)*.35+hg*.006)),ber);k=mix(k,vec3(.93,.95,1.),smoothstep(24.,28.,hg+(q-.5)*16.-st*9.)*ber);
      float oe=smoothstep(.55,.0,abs(vP.y-(${WATER.toFixed(2)}))-.18)*smoothstep(-14.,-20.,vP.z)*step(-60.,vP.z);k=mix(k,vec3(.86,.75,.5),oe);}` }));
  scene.add(gras(L, veld, h, (x, z) => z > -26 || R() < .5, { n: 62000, hoog: .36, R: rng(8), plek: r => { const d = Math.pow(r(), 1.6) * 30, z = 8.5 - d; return [(r() * 2 - 1) * (5 + d * .85), z]; } }));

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

  // --- bossen, dorp en weide ---
  {
    const bomen = [], palet = [['#3f7d3c', '#93c455'], ['#4a8a45', '#a9d060'], ['#5d8f3c', '#c3cf5c']], naald = [['#285f52', '#67a86f'], ['#2f6a4c', '#7fb56a']], stam = [];
    const zet = (x, z, s, den, dicht, blad) => { const y = h(x, z) - .15, [donker, licht] = den ? naald[R() * 2 | 0] : palet[R() * 3 | 0]; bomen.push({ x, y, z, s, donker, licht, dicht, blad, trossen: den ? dennentros(R, .95) : trossen(R, 1.05) }); stam.push([x, y, z, s]); };
    for (const [x, z, s, d] of [[-9.5, -5, 1.5, 1], [-11.6, -7.6, 1.9, 1], [-7.8, -8.6, 1.4, 0], [-13.6, -4.6, 1.6, 0], [-14.8, -9.5, 2, 1], [13.6, -5.5, 1.7, 1], [15.2, -8, 1.6, 0], [3.2, -11.5, 1.2, 1], [-5.2, -12.5, 1.3, 1]]) zet(x, z, s, d, 100, .27);
    for (let i = 0, k = 0; i < 6000 && k < 330; i++) { const z = -13 - Math.pow(R(), .8) * 88, x = (R() * 2 - 1) * (16 - z * .8); if (meer(x, z) < 1.32 || noise(x * .055 + 2, z * .055) < .47 || h(x, z) > 13 || (x > 1 && x < 14 && z > -18)) continue; zet(x, z, 1.2 + R() * 1.1, R() < .62, 15, .62); k++; }
    const m = kruinen(L, bomen), o = new THREE.InstancedMesh(verf(cil(.09, .17, 1.7, 8).translate(0, .75, 0), '#8a6244'), T, stam.length), m4 = new THREE.Matrix4(); scene.add(m, o); stam.forEach(([x, y, z, s], i) => o.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, y, z))); o.frustumCulled = false; werpers.push(m, o);
    for (const [x, z, s, q, k] of [[6, -33, 1.5, .3, '#e2735b'], [10.5, -36, 1.5, -.3, '#e8a24a'], [14.5, -32, 1.6, .1, '#d9665f'], [18, -38, 1.5, -.5, '#5f93b5'], [-31, -30, 1.7, .6, '#e2735b']]) { const d = voeg(huisje(k, undefined, x | 0), T, x, h(x, z) - .1, z); d.scale.setScalar(s); d.rotation.y = q; werpers.push(d); }
    const M = tekening(L, { buig: .1, dubbel: true }), q = new THREE.Quaternion(), e = new THREE.Euler();
    [['#ffffff', '#ffc53d', 1], ['#ff8fa3', '#fff1b8', 9], ['#ffd34e', '#f09a2e', 17], ['#8fa8f5', '#fff1b8', 25]].forEach(([k, hart, zaad]) => { const l = []; for (let i = 0; i < 2600 && l.length < 120; i++) { const d = Math.pow(R(), 1.4) * 15, z = 6.8 - d, x = (R() * 2 - 1) * (4 + d * .85); if (noise(x * .5 + zaad, z * .5) > .64) l.push([x, z]); } const f = new THREE.InstancedMesh(bloem(k, hart), M, l.length); l.forEach(([x, z], i) => f.setMatrixAt(i, m4.compose(V(x, h(x, z) + .02, z), q.setFromEuler(e.set(.25 + R() * .3, R() * 6, 0)), V(1, 1, 1).multiplyScalar(.85 + R() * .65)))); f.frustumCulled = false; scene.add(f); });
  }
  const [lijf, kop] = schaap(), schapen = [[-5.4, -3.6, .95, .4], [-4, -5, .85, 2.5]].map(([x, z, s, q]) => { const g = new THREE.Group(); g.position.set(x, h(x, z), z); g.scale.setScalar(s); g.rotation.y = q; scene.add(g); voeg(lijf, T, 0, 0, 0, g); g.kop = voeg(kop, T, .46, .66, 0, g); werpers.push(g); return g; });

  // --- rots met de berghut: het doel van de reis ---
  const topH = (x, z) => TOP + .28 * (1 - Math.hypot(x - TX, z - TZ) / 3.6) + (noise(x * .9, z * .9) - .5) * .16;
  const rand = a => 3.55 * (1 + (noise(Math.cos(a) * 1.7 + 7, Math.sin(a) * 1.7 + 4) - .5) * .4);
  {
    const N = 120, M = 74, P = [], K = [], I = [], c = new THREE.Color(), y0 = -9;
    for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) {
      const a = j / N * 6.28319, f = i / M, y = lerp(y0, TOP, f), ca = Math.cos(a), sa = Math.sin(a), laag = Math.sin(y * 1.25 + noise(ca * 2 + 3, sa * 2) * 5);
      let q = rand(a) * (.8 + .75 * Math.pow(1 - f, 1.7)) + .2 * laag + (noise(ca * 3 + 5, sa * 3 + y * .34) - .5) * 1.25 + (noise(ca * 8, sa * 8 + y * 1.1) - .5) * .34; q = lerp(q, rand(a), smooth(.93, 1, f));
      P.push(TX + ca * q, y, TZ + sa * q);
      const ruis = noise(a * 3 + 2, y * .55), rib = smooth(.35, .8, laag); c.set('#a98f7d').lerp(C('#dcc3a2'), ruis * .85).lerp(C('#8a7a80'), (1 - rib) * .38).lerp(C('#6f9a45'), smooth(.42, .66, noise(ca * 4 + 1, sa * 4 + y * .7)) * smooth(.55, 1, rib) * .85 + 0).lerp(C('#6f9a45'), smooth(TOP - .5 - noise(ca * 5 + 3, sa * 5) * 1.5, TOP - .1, y)); K.push(c.r, c.g, c.b);
      if (i < M && j < N) { const o = i * (N + 1) + j; I.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); werpers.push(voeg(g, tekening(L, { rand: .15 })));
    const D = [], DK = [], DI = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= N; j++) { const a = j / N * 6.28319, q = rand(a) * i / 12, x = TX + Math.cos(a) * q, z = TZ + Math.sin(a) * q; D.push(x, i === 12 ? TOP : topH(x, z), z); c.set('#79b045'); DK.push(c.r, c.g, c.b); if (i < 12 && j < N) { const o = i * (N + 1) + j; DI.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } }
    const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); d.setAttribute('color', new THREE.Float32BufferAttribute(DK, 3)); d.setIndex(DI); d.computeVertexNormals(); werpers.push(voeg(d, T));
    scene.add(gras(L, veld, topH, (x, z) => Math.hypot(x - TX, z - TZ) < rand(Math.atan2(z - TZ, x - TX)) - .05 && Math.hypot(x - TX - 1, z - TZ + .7) > 1.2, { n: 5200, hoog: .3, R: rng(4), plek: q => [TX + (q() * 2 - 1) * 4.2, TZ + (q() * 2 - 1) * 4.2] }));
    const st = [], s2 = [[TX + 2.6, TZ - 1.2, .95, 1], [TX - .9, TZ - 2.4, .8, 1], [TX + 2.2, TZ + 1.5, .55, 0]]; for (const [x, z, s, n] of s2) st.push({ x, y: topH(x, z) - .15, z, s, donker: n ? '#2f6a4c' : '#4a8a45', licht: n ? '#7fb56a' : '#b4d65a', dicht: 100, blad: .27, trossen: n ? dennentros(R) : trossen(R) });
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, y = -3 + R() * 16.5, q = rand(a) * (.8 + .75 * Math.pow(1 - (y - y0) / 24, 1.7)) + .15; st.push({ x: TX + Math.cos(a) * q, y: y - .2, z: TZ + Math.sin(a) * q, s: .45 + R() * .5, donker: '#3d7f3f', licht: '#a5cf5c', dicht: 100, blad: .42, trossen: [[0, .3, 0, .6], [.5, .15, .1, .42], [-.45, .1, 0, .45]] }); }
    const b = kruinen(L, st, rng(9)); scene.add(b); werpers.push(b); const o = new THREE.InstancedMesh(verf(cil(.09, .15, 1.6, 8).translate(0, .7, 0), '#8a6244'), T, 3), m4 = new THREE.Matrix4(); s2.forEach(([x, z, s], i) => o.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, topH(x, z) - .1, z))); scene.add(o); werpers.push(o);
    const hut = voeg(huisje('#d9665f', '#fff1d8', 3), T, TX + 1, topH(TX + 1, TZ - .7) - .05, TZ - .7); hut.rotation.y = -.42; hut.scale.setScalar(.98); werpers.push(hut);
    werpers.push(voeg(verf(cil(.035, .05, 2.9, 10).translate(0, 1.45, 0), '#b98a5c'), T, TX - .55, topH(TX - .55, TZ - .5), TZ - .5));
  }
  const vlagG = new THREE.PlaneGeometry(1.1, .62, 18, 4).translate(.55, 0, 0), vlag = voeg(verf(vlagG, (c, x, y) => c.set(Math.abs(y) < .11 ? '#fff6ea' : '#ff6f5b')), tekening(L, { dubbel: true, rand: .1 }), TX - .52, TOP, TZ - .5);
  { // waterval van de rots
    const a = 2.05, P = [], U2 = [], I = []; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 4; j++) { const f = i / 40, y = lerp(TOP + .06, -6, f), q = rand(a) + .16 + Math.min(1, f * 5) * .28 + f * 1.5, br = (.34 + f * .5) * (j / 4 - .5) * 2, x = TX + Math.cos(a) * q - Math.sin(a) * br, z = TZ + Math.sin(a) * q + Math.cos(a) * br; P.push(x, y, z + .55); U2.push(j / 4, f); if (i < 40 && j < 4) { const o = i * 5 + j; I.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.setIndex(I);
    voeg(g, new THREE.ShaderMaterial({ uniforms: L, side: THREE.DoubleSide, transparent: true, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uT;uniform vec3 zonK,hemelK;varying vec2 u;${RUIS}void main(){float n=n2(vec2(u.x*7.,u.y*9.-uT*1.9))*.6+n2(vec2(u.x*17.,u.y*22.-uT*3.1))*.4;float e=smoothstep(0.,.16,u.x+(n-.5)*.18)*smoothstep(1.,.84,u.x+(n-.5)*.18);if(e<.3)discard;vec3 c=mix(vec3(.45,.78,.9),vec3(1.),smoothstep(.36,.62,n));gl_FragColor=vec4(c*(hemelK*.4+zonK*.72),.95);}` }));
  }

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
    const l = [], v = (g2, k, x, y, z) => l.push(verf(g2.translate(x, y, z), k)); v(cil(.29, .23, .34, 28), (k, x, y, z) => k.set((Math.floor((y + 9) * 20) + Math.floor((Math.atan2(z, x) + 4) * 4.5)) % 2 ? '#c08548' : '#dba45f'), 0, -2.1, 0); v(new THREE.TorusGeometry(.29, .04, 10, 32).rotateX(Math.PI / 2), '#96603a', 0, -1.92, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; v(new THREE.TubeGeometry(new THREE.LineCurve3(V(Math.cos(a) * .31, -1.4, Math.sin(a) * .31), V(Math.cos(a) * .28, -1.92, Math.sin(a) * .28)), 1, .011, 6), '#7b5238', 0, 0, 0); if (i % 2) v(bol(.07, 12, 10).scale(1, 1.25, 1), '#e8c590', Math.cos(a) * .33, -2.06, Math.sin(a) * .33); }
    for (const [x, k, hk] of [[-.11, '#45a8b0', '#6b4327'], [.12, '#ff6f5b', '#3a2a2c']]) { v(new THREE.CapsuleGeometry(.065, .12, 5, 12), k, x, -1.9, .06); v(bol(.075, 18, 14), '#f6cda6', x, -1.73, .06); v(new THREE.SphereGeometry(.083, 18, 10, 0, 6.3, 0, 1.55), hk, x, -1.72, .045); for (const q2 of [-1, 1]) v(bol(.011, 8, 6), '#3a2a2c', x + q2 * .026, -1.735, .131); }
    voeg(voegSamen(l), T, 0, 0, 0, ballon);
    ballon.vlam = voeg(verf(new THREE.ConeGeometry(.08, .42, 14).translate(0, .2, 0), (k, x, y) => k.set('#ff9a3a').lerp(C('#fff0a8'), smooth(.4, 0, y))), tekening(L, { licht: 1.2, wolk: 0 }), 0, -1.6, 0, ballon); ballon.scale.setScalar(1.1);
  }

  // --- vogels, lampionnen en confetti ---
  const vs = new THREE.Shape(); vs.moveTo(0, .05); vs.quadraticCurveTo(.25, .1, .56, -.04); vs.quadraticCurveTo(.25, 0, 0, -.06); const vogelG = verf(new THREE.ShapeGeometry(vs, 8).rotateX(-Math.PI / 2), '#ffffff'), vM = tekening(L, { dubbel: true, wolk: 0 });
  const vogels = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); voeg(verf(bol(.07, 10, 8).scale(.8, .7, 2.2), '#ffffff'), vM, 0, 0, 0, g); g.v = [1, -1].map(s => { const o = voeg(vogelG, vM, 0, 0, 0, g); o.scale.x = s; return o; }); g.i = i; scene.add(g); return g; });
  const LN = 22, lam = new THREE.InstancedMesh(voegSamen([verf(new THREE.CylinderGeometry(.17, .13, .36, 16, 4), (k, x, y) => k.set('#ff9d4a').lerp(C('#fff0b4'), smooth(.18, -.16, y))), verf(new THREE.TorusGeometry(.13, .012, 6, 18).rotateX(Math.PI / 2).translate(0, -.18, 0), '#a8622f')]), tekening(L, { licht: .95, wolk: 0 }), LN), ld = Array.from({ length: LN }, (_, i) => [TX - 9 + R() * 12, R() * 3.2, TZ + 1 - R() * 7, R() * 6.28, .7 + R() * .5]); lam.frustumCulled = false; scene.add(lam);
  const feest = confetti(['#ff6f5b', '#ffffff', '#ffc247', '#45a8b0'], { n: 220, bron: [[TX - 3.1, TOP + .3, TZ + 2.4], [TX + 2.2, TOP + .3, TZ + 2]], kracht: 6.5 }); scene.add(feest);

  const wegt = [lam, feest, ballon, ...vogels, ...wolken]; wegt.forEach(o => { o.visible = false; }); scene.updateMatrixWorld(true); bakSchaduw(r3, scene, L, werpers, { midden: V(0, 0, -14), straal: 34 }); wegt.forEach(o => { o.visible = true; });

  let dv = 13, x0 = 0, e = 0; const kijk = V(), tmp = new THREE.Color(), m4 = new THREE.Matrix4(), LX = TX - 1.75, LZ = TZ + 1.35;
  return {
    scene, camera, gloed: .16, drempel: 1.02, vignet: .2, diepte: .16, warm: .5, scherpte: { op: 14.5, voor: 8, achter: 60, marge: 14, straal: .007 }, opzij: .07, omlaag: .04,
    status(p) { const m = Math.round(p * 120) * 10, v = HOOGTES.findLast(([q]) => m >= q); return `${m.toLocaleString('nl-BE')} m hoog${v ? `, hoger dan ${v[1]}` : ''}`; },
    maat(a) { camera.fov = a < 1 ? 46 : 36; dv = a < 1 ? lerp(15.5, 13.6, smooth(.45, 1, a)) : 13.2; x0 = a < 1 ? 1 : 0; },
    zet(p, t, klaar, dt = .016) {
      L.uT.value = t; e = klaar ? e + dt : 0;
      const f = clamp(p) * 2, i = Math.min(1, f | 0), q = smooth(0, 1, f - i); for (const k of ['zonK', 'hemelK', 'mistK']) L[k].value.copy(DAG[i][k]).lerp(tmp.copy(DAG[i + 1][k]), q); for (const k of ['a', 'b', 'h']) hU[k].value.copy(DAG[i][k]).lerp(tmp.copy(DAG[i + 1][k]), q); L.zonK.value.multiplyScalar(1.12);
      // reis omhoog, daarna een zachte landing naast de hut
      const los = smooth(0, .03, p), land = smooth(0, 3.6, e), zak = smooth(1.2, 4.2, e), na = e > 4.2 ? Math.exp(-(e - 4.2) * 2.6) * Math.sin((e - 4.2) * 8) * .1 : 0, vrij = 1 - smooth(2.6, 4.2, e);
      const y0 = h(0, -2) + 2.62, hoog = lerp(y0, TOP + 3.9, p), yL = topH(LX, LZ) + 2.5;
      ballon.position.set(lerp((x0 ? .2 : .1) + Math.sin(p * 8) * .5 * los + Math.sin(t * .21) * .14 * los + p * p * 1.1, LX, land), lerp(hoog, yL, zak) + Math.sin(t * .5) * .1 * los * vrij, lerp(-2, LZ, land));
      ballon.rotation.set(0, .3 + p * 2.4 + Math.sin(t * .13) * .2 * vrij, Math.sin(t * .43) * .025 * los * vrij + na);
      const v = Math.sin(t * .9) > .1 && e < 1.2 ? .75 + .35 * Math.sin(t * 31) * Math.sin(t * 17) : .001; ballon.vlam.scale.setScalar(Math.max(.001, v));
      const vy = lerp(TOP + .75, TOP + 2.75, smooth(3.6, 5.4, e)); vlag.position.y = vy; { const a = vlagG.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j); a.setZ(j, Math.sin(t * 4 - x * 5) * .1 * x); } a.needsUpdate = true; }
      feest.zet(e - 4.2); for (let j = 0; j < LN; j++) { const [x, y, z, a, s] = ld[j], u = e - 4.4 - (j % 7) * .42; m4.makeScale(u > 0 ? s * smooth(0, 1, u) : 0, u > 0 ? s * smooth(0, 1, u) : 0, u > 0 ? s * smooth(0, 1, u) : 0).setPosition(x + Math.sin(t * .4 + a) * .4, TOP - 3.5 + y + (u > 0 ? 7 * (1 - Math.exp(-u * .13)) : 0), z); lam.setMatrixAt(j, m4); } lam.instanceMatrix.needsUpdate = true;
      wolken.forEach(w => { const b = 44 + Math.abs(w.p.z) * .5; w.material.uniforms.schuif.value.set(((w.p.x + t * w.s * 1.6 + b) % (2 * b) + 2 * b) % (2 * b) - b, w.p.y + Math.sin(t * .15 + w.p.x) * .15, w.p.z); });
      const cy = lerp(hoog, TOP + 2.6, smooth(0, 3.5, e)), cp = 1.35;
      vogels.forEach(g => { const k = Math.ceil(g.i / 2), z = g.i % 2 ? -1 : 1, x = ((t * .55 + 9) % 44) - 22; g.position.set(x - k * .9, cy + 2.2 + Math.sin(t * .4) * .3 + z * k * .28, -12 - z * k * .7); g.rotation.y = Math.PI / 2; g.v.forEach((w, j) => { w.rotation.z = (j ? -1 : 1) * (.15 + .5 * Math.sin(t * 5.5 + g.i)); }); });
      schapen.forEach((g, j) => { const a = smooth(.1, .5, Math.sin(t * .33 + j * 1.9)); g.kop.position.y = lerp(.68, .24, a); g.kop.rotation.z = -a * .7; });
      const na2 = smooth(0, 4, e); camera.position.set(Math.sin(t * .1) * .35 + na2 * 2.6 * (x0 ? 1.7 : 1), cy + cp + p * 1.4, dv - na2 * 1.6 * (x0 ? 0 : 1)); camera.lookAt(kijk.set(na2 * 3.4 * (x0 ? 1.55 : 1), cy + lerp(.15, -.5, p), -4));
    },
  };
}
