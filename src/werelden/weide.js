// 1e graad. Prentenboekweide: bijen vullen de honingpot terwijl de tijd verstrijkt.
import * as THREE from 'three';
import { V, C, RUIS, rng, clamp, lerp, smooth, noise, fbm, verf, voegSamen } from '../kern/hulp.js';
import { maakLicht, tekening, lucht, veldU, grond, gras, kruinen, trossen } from '../kern/natuur.js';

const bol = (r, a = 24, b = 18) => new THREE.SphereGeometry(r, a, b);
const cil = (a, b, h, n = 24, s = 1) => new THREE.CylinderGeometry(a, b, h, n, s);
const doos = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// Buis die onderweg dunner wordt, voor stammen en takken.
function tak(punten, r0, r1, n = 26, m = 12) {
  const c = new THREE.CatmullRomCurve3(punten.map(p => V(...p))), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position;
  for (let i = 0; i <= n; i++) {
    const o = c.getPointAt(i / n), t = i / n;
    for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j, a = j / m * 6.283, r = lerp(r0, r1, Math.pow(t, .7)) * (1 + .09 * Math.sin(a * 3 + t * 5) + .3 * smooth(.12, 0, t)); p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); }
  }
  g.computeVertexNormals();
  return verf(g, (k, x, y, z) => k.set('#7b5238').lerp(C('#a9794f'), noise(Math.atan2(z, x) * 4 + x * 5, y * 1.4)));
}

function huisje(dak, muur = '#fff3dd') {
  const l = [], v = (g, k, x, y, z) => l.push(verf(g.translate(x, y, z), k));
  const s = new THREE.Shape([[-.8, 0], [.8, 0], [.8, 1], [0, 2], [-.8, 1]].map(p => new THREE.Vector2(...p)));
  v(new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false }).rotateY(Math.PI / 2), muur, -1, 0, 0);
  for (const q of [-1, 1]) { // dakvlakken met rijen pannen
    for (let i = 0; i < 6; i++) {
      const t = (i + .5) / 6, g = doos(2.34, .07, .3); g.rotateX(q * (.896 + .1));
      v(g, c => c.set(dak).multiplyScalar(.9 + (i % 2) * .16), 0, 2.1 - t * 1.32, q * t * 1.05);
    }
  }
  v(cil(.05, .05, 2.36, 10).rotateZ(Math.PI / 2), c => c.set(dak).multiplyScalar(.8), 0, 2.13, 0);
  v(doos(.3, .8, .3), '#c98a68', .55, 1.98, -.3); v(doos(.38, .08, .38), '#fff3dd', .55, 2.4, -.3);
  v(doos(.42, .8, .06), '#4a8f96', 0, .4, .8); v(cil(.21, .21, .06, 20, 1).rotateX(Math.PI / 2), '#4a8f96', 0, .8, .8);
  v(bol(.03, 8, 6), '#ffe08a', .12, .42, .85);
  for (const x of [-.62, .62]) { v(doos(.4, .46, .04), '#ffffff', x, .66, .8); v(doos(.3, .36, .05), '#ffd98a', x, .66, .8); v(doos(.03, .36, .07), '#ffffff', x, .66, .8); v(doos(.3, .03, .07), '#ffffff', x, .66, .8); v(doos(.46, .1, .14), '#b3704c', x, .39, .87); for (let i = 0; i < 4; i++) v(bol(.055, 8, 6), ['#ff7f8a', '#ffc94d', '#ffffff', '#ff9fc0'][i], x - .16 + i * .11, .48, .88); }
  return voegSamen(l);
}

function schaap() {
  const l = [], R = rng(6), v = (g, k, x, y, z) => l.push(verf(g.translate(x, y, z), k));
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, u = R() * 2 - 1, q = Math.sqrt(1 - u * u); v(bol(.17, 10, 8), '#fffaf0', Math.cos(a) * q * .36, .55 + u * .2, Math.sin(a) * q * .23); }
  v(bol(.3, 14, 10), '#fffaf0', 0, .55, 0);
  for (const [x, z] of [[-.22, -.12], [-.22, .12], [.22, -.12], [.22, .12]]) v(cil(.04, .035, .35, 8), '#5b4a47', x, .17, z);
  const kop = [verf(bol(.15, 14, 10).scale(1.25, 1, .85), '#5b4a47'), verf(bol(.13, 10, 8).translate(-.08, .12, 0), '#fffaf0')];
  for (const z of [-1, 1]) kop.push(verf(bol(.06, 8, 6).scale(.6, .5, 1.5).translate(-.05, .05, z * .16), '#5b4a47'), verf(bol(.022, 8, 6).translate(.1, .05, z * .1), '#ffffff'));
  return [voegSamen(l), voegSamen(kop)];
}

export default function maak() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .3, 500), R = rng(21);
  const L = maakLicht({ zon: V(-.62, .6, .38), zonK: '#ffe9bd', hemelK: '#8fb4e6', grondK: '#6f9444', mistK: '#c3dfec', mistD: .0112 });
  const voeg = (g, m, x = 0, y = 0, z = 0, ouder = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); ouder.add(o); return o; };
  const T = tekening(L), beek = x => x;

  // --- land ---
  const h = (x, z) => {
    const ver = smooth(3, -26, z);
    return (fbm(x * .1 + 5, z * .1 + 2) - .5) * lerp(.5, 4.2, ver) + ver * 1.3 + Math.pow(Math.max(0, -z - 38) / 60, 1.5) * 13 * (.55 + .7 * noise(x * .035 + 3, z * .02)) + smooth(5, 14, Math.abs(x)) * .5;
  };
  const padX = z => -3.6 + Math.sin(z * .19 + .6) * 2.6 + (z + 6) * .05;
  const huizen = [[-5.4, -12, 1.25, .5, '#e2735b'], [-10.3, -16.5, 1.3, .75, '#e8a24a'], [-1.9, -21, 1.3, -.15, '#5f93b5'], [9.5, -25, 1.35, -.55, '#d9665f']];
  const boom = [5.0, -1.4];
  const bos = [];
  for (let i = 0; i < 420 && bos.length < 74; i++) {
    const z = -13 - R() * 42, x = (R() * 2 - 1) * (12 - z * .75);
    const open = Math.abs(x - padX(z)) < 2.2 || huizen.some(([a, b]) => Math.hypot(x - a, z - b) < 3.4 || (Math.abs(x - a) < 2 && z > b && z < b + 7));
    if (open || (z > -27 && Math.abs(x) < 8.5) || noise(x * .11 + 2, z * .11) < .38) continue;
    if (bos.some(b => Math.hypot(b.x - x, b.z - z) < 2)) continue;
    bos.push({ x, z });
  }
  bos.push({ x: -8.2, z: -10.2 }, { x: -13.4, z: -13 }, { x: 11.8, z: -11 }, { x: 4.6, z: -20 }, { x: 14.8, z: -15 });
  const vlekken = [[-.0 + .55, -.5, 1.75, .62], [boom[0] + .3, boom[1] - .6, 3.7, .5], ...huizen.map(([x, z, s]) => [x + .9, z - .5, 2.1 * s, .55])];
  const veld = veldU({ g1: '#5c9c3c', g2: '#8cc04a', g3: '#cfd267', vlekken });
  scene.add(lucht(L, { boven: '#4a9be0', midden: '#9fd5f2', horizon: '#fff1cf', dekking: .5 }));
  scene.add(grond(L, veld, h, { pad: 'smoothstep(.75,.45,abs(p.x-(-3.6+sin(p.y*.19+.6)*2.6+(p.y+6.)*.05))+.3*(n2(p*2.)-.5))' }));
  const vrij = (x, z) => Math.hypot(x, z) > 1.12 && Math.abs(x - padX(z)) > .5 + noise(x * 3, z * 3) * .25 && !huizen.some(([a, b]) => Math.hypot(x - a, z - b) < 1.5);
  scene.add(gras(L, veld, h, vrij, { n: 78000, hoog: .36, plek: r => { const d = Math.pow(r(), 1.75) * 33, z = 8.2 - d; return [(r() * 2 - 1) * (4.2 + d * .82), z]; } }));

  // --- bloemen ---
  {
    const bloem = (kleur, hart) => { const l = [verf(cil(.007, .01, .3, 5).translate(0, .15, 0), '#6da044')]; for (let i = 0; i < 6; i++) l.push(verf(bol(.045, 8, 5).scale(1.25, .35, .75).translate(.06, 0, 0).rotateZ(.25).rotateY(i * 1.047).translate(0, .31, 0), kleur)); l.push(verf(bol(.034, 8, 6).translate(0, .325, 0), hart)); return voegSamen(l); };
    const M = tekening(L, { buig: .1, dubbel: true }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    [['#ffffff', '#ffc53d', 1], ['#ff8fa3', '#fff1b8', 9], ['#ffd34e', '#f09a2e', 17], ['#8fa8f5', '#fff1b8', 25]].forEach(([k, hart, zaad]) => {
      const l = [];
      for (let i = 0; i < 2600 && l.length < 150; i++) { const d = Math.pow(R(), 1.5) * 17, z = 6.6 - d, x = (R() * 2 - 1) * (3.4 + d * .8); if (!vrij(x, z) || noise(x * .55 + zaad, z * .55) < .66) continue; l.push([x, z]); }
      const o = new THREE.InstancedMesh(bloem(k, hart), M, l.length);
      l.forEach(([x, z], i) => o.setMatrixAt(i, m4.compose(V(x, h(x, z) + .02, z), q.setFromEuler(e.set(.25 + R() * .3, R() * 6, 0)), V(1, 1, 1).multiplyScalar(.85 + R() * .65))));
      o.frustumCulled = false; scene.add(o);
    });
  }

  // --- bomen, huisjes, schapen ---
  const palet = [['#3f7d3c', '#93c455'], ['#4a8a45', '#a9d060'], ['#5d8f3c', '#c3cf5c'], ['#3a7350', '#83bd69']];
  scene.add(kruinen(L, bos.map((b, i) => { const s = 1.05 + R() * .75, [donker, licht] = palet[i % 4]; b.s = s; return { ...b, y: h(b.x, b.z) - .15, donker, licht, trossen: trossen(R, 1.05), dicht: b.z > -18 ? 60 : 32, blad: b.z > -18 ? .34 : .46 }; })));
  { const o = new THREE.InstancedMesh(verf(cil(.09, .17, 1.7, 9).translate(0, .75, 0), '#8a6244'), T, bos.length), m = new THREE.Matrix4(); bos.forEach((b, i) => o.setMatrixAt(i, m.makeScale(b.s, b.s, b.s).setPosition(b.x, h(b.x, b.z) - .1, b.z))); o.frustumCulled = false; scene.add(o); }
  for (const [x, z, s, r, dak] of huizen) { const o = voeg(huisje(dak), T, x, h(x, z) - .06, z); o.scale.setScalar(s); o.rotation.y = r; }
  const [lijf, kop] = schaap(), schapen = [[-7.4, -6.6, .8, .5], [-6.1, -7.6, .72, 2.6], [8.2, -9.6, .85, 3.5], [9.8, -8.6, .7, .3]].map(([x, z, s, r]) => { const g = new THREE.Group(); g.position.set(x, h(x, z), z); g.scale.setScalar(s * 1.15); g.rotation.y = r; scene.add(g); voeg(lijf, T, 0, 0, 0, g); g.kop = voeg(kop, T, .46, .66, 0, g); return g; });

  // --- grote boom met de bijenkorf ---
  const [bx, bz] = boom, by = h(bx, bz);
  const stam = voegSamen([
    tak([[bx + .1, by - .3, bz], [bx - .05, by + 1.6, bz], [bx + .15, by + 3.4, bz], [bx + .1, by + 5.4, bz - .1]], .46, .2),
    tak([[bx, by + 2.9, bz], [bx - 1.5, by + 4.3, bz + .5], [2, 5.15, -.55], [.0, 5.12, 0], [-.55, 5.25, .05]], .27, .05),
    tak([[bx, by + 3.4, bz], [bx + 1.3, by + 4.7, bz + .3], [bx + 2.4, by + 5.4, bz]], .22, .06)]);
  voeg(stam, tekening(L, { rand: .15 }));
  const kruin = [[bx, 6.4, bz, 1.7], [bx - 1.6, 6.3, bz + .3, 1.25], [bx + 1.7, 6.1, bz, 1.35], [bx + .3, 7.5, bz - .3, 1.5], [bx - 2.7, 6.15, bz + .5, .85], [bx + 2.7, 5.4, bz + .2, .9], [bx + .9, 5.3, bz + .8, .8], [-.62, 5.45, .05, .3], [1.2, 5.55, -.3, .42]];
  scene.add(kruinen(L, [{ x: 0, y: 0, z: 0, s: 1, donker: '#3f8a3a', licht: '#b4d65a', dicht: 105, blad: .36, trossen: kruin }], rng(12)));
  const korf = new THREE.Group(); korf.position.set(0, 5.08, 0); scene.add(korf);
  {
    const l = [verf(cil(.02, .02, .3, 8).translate(0, -.12, 0), '#d9b26b')];
    for (let i = 0; i < 9; i++) { const f = i / 8, r = .5 * Math.sqrt(1 - Math.pow(1 - f * .95, 2.6)) * (1 - .22 * smooth(.7, 1, f)) + .06; l.push(verf(new THREE.TorusGeometry(r, .075, 12, 40).rotateX(Math.PI / 2).translate(0, -.3 - f * .84, 0), (c, x, y, z) => c.set('#e0a63f').lerp(C('#ffd886'), noise(Math.atan2(z, x) * 12, y * 7)))); }
    l.push(verf(bol(.46, 24, 16).scale(1, .95, 1).translate(0, -.76, 0), '#c98d30'), verf(cil(.12, .12, .08, 20).rotateX(Math.PI / 2).translate(0, -.8, .55), '#4d2f18'), verf(new THREE.TorusGeometry(.125, .035, 10, 24).translate(0, -.8, .59), '#f2c265'));
    voeg(voegSamen(l), tekening(L, { rand: .35 }), 0, 0, 0, korf);
  }

  // --- boomstronk en honingpot ---
  const y0 = h(0, 0) - .1, SH = .62;
  {
    const s = cil(1.32, 1.5, SH + .2, 48, 4); const p = s.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + (noise(Math.cos(a) * 4 + 9, Math.sin(a) * 4 + 9) - .5) * .13 + .1 * smooth(.1, -.4, p.getY(i)) * Math.sin(a * 6); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } s.computeVertexNormals();
    voeg(verf(s, (c, x, y, z, n) => { const r = Math.hypot(x, z); if (n > .9) c.set('#e9c48e').lerp(C('#c89557'), .5 + .5 * Math.sin(r * 30 + noise(x * 3, z * 3) * 4) > .7 ? .6 : 0); else c.set('#7d5338').lerp(C('#a87850'), noise(Math.atan2(z, x) * 9, y * 1.5)); }), T, 0, y0 + SH / 2, 0);
    const ring = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 512, height: 512 })), g = ring.image.getContext('2d');
    g.fillStyle = '#edca94'; g.fillRect(0, 0, 512, 512); g.lineWidth = 3; for (let r = 8; r < 250; r += 11) { g.strokeStyle = r > 232 ? '#8a5a38' : `rgba(176,118,62,${.35 + .25 * Math.sin(r)})`; g.beginPath(); for (let a = 0; a <= 6.3; a += .1) { const q = r * (1 + .05 * (noise(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5) - .5)); g.lineTo(256 + Math.cos(a) * q, 256 + Math.sin(a) * q); } g.stroke(); }
    ring.colorSpace = THREE.SRGBColorSpace; voeg(new THREE.CircleGeometry(1.29, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ring, color: '#e8dcc4' }), 0, y0 + SH + .105, 0);
  }
  const pot = new THREE.Group(); pot.position.set(0, y0 + SH + .12, 0); scene.add(pot);
  const HP = 2.55, RP = 1.06, profiel = [[0, .04], [.7, .02], [.94, .06], [1.04, .2], [RP, .42], [RP, 1.95], [1.02, 2.14], [.88, 2.3], [.8, 2.38], [.8, HP]];
  const curve = new THREE.CatmullRomCurve3(profiel.map(([x, y]) => V(x, y, 0)), false, 'centripetal'), straal = [];
  { const p = curve.getPoints(300); for (let i = 0; i <= 100; i++) { const y = i / 100 * HP; straal.push(p.reduce((a, b) => Math.abs(b.y - y) < Math.abs(a.y - y) && b.x > .3 ? b : a).x); } }
  const rBij = y => straal[Math.round(clamp(y / HP) * 100)];
  const honingU = { ...L, vul: { value: 0 }, golf: { value: 0 } };
  { // honing: het deel boven het peil wordt niet getekend, het vlak sluit de vorm af
    const p = curve.getPoints(80).map(v => new THREE.Vector2(Math.max(0, v.x - .055), v.y + .03));
    const HK = `vec3 honing(float y,float r,vec3 n,vec3 v,vec3 p){float top=smoothstep(0.,1.6,y);vec3 c=mix(vec3(.72,.2,.012),vec3(1.,.55,.05),top);c=mix(c,vec3(1.,.74,.2),pow(1.-abs(dot(n,v)),1.7)*.75);
      c+=vec3(1.,.5,.06)*pow(max(dot(-v,normalize(zon*vec3(1.,.2,1.))),0.),3.)*.35;c*=.92+.2*n3(p*1.7+vec3(0.,-uT*.06,0.));return c;}`;
    voeg(new THREE.LatheGeometry(p, 64), new THREE.ShaderMaterial({ uniforms: honingU, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 q,n,w;void main(){q=position;n=normal;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 q,n,w;uniform float vul,uT;uniform vec3 zon,zonK;${RUIS}${HK}void main(){if(q.y>vul)discard;vec3 v=normalize(cameraPosition-w),m=normalize(n);vec3 c=honing(q.y,1.,m,v,w);
        float rand=smoothstep(.055,.0,vul-q.y);c+=vec3(.4,.25,.05)*rand;c+=vec3(1.,.8,.4)*pow(max(dot(m,normalize(zon+v)),0.),24.)*.35;
        vec2 a=vec2(atan(q.z,q.x)*5.,q.y*4.-uT*.05);vec2 id=floor(a),f=fract(a)-.5;float k=h21(id);if(k>.72){vec2 o=(vec2(h21(id+3.),h21(id+7.))-.5)*.5;float s=.04+.1*h21(id+1.);float d=length(f-o);c+=vec3(1.,.72,.25)*(smoothstep(s,s*.75,d)*.18+smoothstep(s*.35,0.,length(f-o-s*vec2(-.3,.35)))*.5);}
        gl_FragColor=vec4(c,1.);}` }), 0, 0, 0, pot);
    pot.vlak = voeg(new THREE.CircleGeometry(1, 64, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: honingU, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 q;varying vec3 w;void main(){q=position.xz;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec2 q;varying vec3 w;uniform float uT,golf;uniform vec3 zon;${RUIS}void main(){float r=length(q);float g=sin(r*20.-uT*4.5)*exp(-r*4.)*golf;vec3 n=normalize(vec3(q.x/max(r,.01)*g*.5+(n2(q*3.+uT*.2)-.5)*.12,1.,q.y/max(r,.01)*g*.5));vec3 v=normalize(cameraPosition-w);
        vec3 c=mix(vec3(1.,.62,.08),vec3(1.,.82,.34),smoothstep(.5,1.,r)*.8+g*.4);c+=vec3(1.,.9,.6)*pow(max(dot(n,normalize(zon+v)),0.),50.)*.6;c+=vec3(.5,.55,.5)*pow(1.-max(dot(n,v),0.),4.)*.5;gl_FragColor=vec4(c,1.);}` }), 0, 0, 0, pot);
    pot.straal = voeg(cil(1, 1, 1, 14, 20).translate(0, -.5, 0), new THREE.ShaderMaterial({ uniforms: honingU,
      vertexShader: 'uniform float uT;varying vec3 n,w;void main(){vec4 a=modelMatrix*vec4(0.,position.y,0.,1.);float d=.045+.012*sin(a.y*5.+uT*5.)+.03*smoothstep(-.12,0.,position.y)+.035*smoothstep(-.92,-1.,position.y);n=normal;vec4 p=a+vec4(position.x*d+sin(a.y*2.+uT)*.012,0.,position.z*d,0.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: 'varying vec3 n,w;uniform vec3 zon;void main(){vec3 v=normalize(cameraPosition-w),m=normalize(n);vec3 c=mix(vec3(1.,.5,.04),vec3(1.,.8,.32),pow(1.-abs(dot(m,v)),1.5));c+=vec3(1.,.9,.6)*pow(max(dot(m,normalize(zon+v)),0.),30.)*.8;gl_FragColor=vec4(c,1.);}' }));
  }
  { // glas
    const G = binnen => new THREE.ShaderMaterial({ uniforms: L, transparent: true, depthWrite: false, side: binnen ? THREE.BackSide : THREE.FrontSide,
      vertexShader: 'varying vec3 n,w,q;void main(){q=position;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 n,w,q;uniform vec3 zon,hemelK;void main(){vec3 v=normalize(cameraPosition-w),m=normalize(n)*(gl_FrontFacing?1.:-1.);float f=pow(1.-max(dot(m,v),0.),2.4);
        vec3 r=reflect(-v,m);float raam=smoothstep(.0,.03,.17-abs(r.x+.62))*smoothstep(0.,.04,.36-abs(r.y-.32))*step(0.,r.z)*(1.-smoothstep(.02,.0,abs(r.x+.62))*.8)*(1.-smoothstep(.02,.0,abs(r.y-.32))*.8);
        float s=pow(max(dot(m,normalize(zon+v)),0.),90.);float a=${binnen ? '.05+f*.25' : '.06+f*.5+raam*.42+s*.8'};vec3 c=mix(vec3(.86,.96,1.),vec3(1.12),raam+s);gl_FragColor=vec4(c,clamp(a,0.,.95));}` });
    const p = curve.getPoints(90).map(v => new THREE.Vector2(v.x, v.y)), g = new THREE.LatheGeometry(p, 80);
    const a = voeg(g, G(true), 0, 0, 0, pot), b = voeg(g, G(false), 0, 0, 0, pot), c = voeg(new THREE.TorusGeometry(.83, .06, 14, 64).rotateX(Math.PI / 2), G(false), 0, HP - .02, 0, pot);
    a.renderOrder = 2; b.renderOrder = c.renderOrder = 5;
    // etiket en touw
    const e = document.createElement('canvas'); e.width = 512; e.height = 300; const k = e.getContext('2d');
    k.fillStyle = '#fff6e0'; k.beginPath(); k.roundRect(8, 8, 496, 284, 60); k.fill(); k.lineWidth = 9; k.strokeStyle = '#e9a23b'; k.beginPath(); k.roundRect(26, 26, 460, 248, 46); k.stroke();
    k.save(); k.translate(256, 158); k.rotate(-.12); k.fillStyle = 'rgba(180,215,235,.95)'; k.strokeStyle = '#4d3726'; k.lineWidth = 7; for (const [x, r] of [[-26, -.5], [30, .4]]) { k.save(); k.translate(x, -58); k.rotate(r); k.beginPath(); k.ellipse(0, 0, 30, 46, 0, 0, 7); k.fill(); k.stroke(); k.restore(); }
    k.beginPath(); k.ellipse(0, 12, 92, 58, 0, 0, 7); k.fillStyle = '#ffc53d'; k.fill(); k.save(); k.clip(); k.fillStyle = '#4d3726'; k.fillRect(-30, -60, 24, 140); k.fillRect(18, -60, 24, 140); k.restore(); k.stroke(); k.fillStyle = '#4d3726'; k.beginPath(); k.arc(-62, 0, 8, 0, 7); k.fill(); k.beginPath(); k.arc(-58, 18, 13, .2, 2.4); k.stroke(); k.restore();
    const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const et = voeg(new THREE.CylinderGeometry(RP + .012, RP + .012, .74, 40, 1, true, -.62, 1.24), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: '#f4ece0' }), 0, .82, 0, pot); et.renderOrder = 6; et.rotation.y = .28;
    const touw = voegSamen([0, 1, 2].map(i => verf(new THREE.TorusGeometry(.885 - i * .012, .03, 8, 60).rotateX(Math.PI / 2).translate(0, 2.3 + i * .05, 0), '#d8a860')));
    voeg(touw, T, 0, 0, 0, pot).renderOrder = 6;
  }

  // --- bijen ---
  const lijfG = voegSamen([verf(bol(.13, 18, 14).scale(1.35, 1, 1), (c, x) => c.set(x < -.02 && x > -.075 || x > .035 && x < .09 ? '#4a3020' : '#ffc233')), verf(bol(.088, 14, 10).translate(.19, .015, 0), '#4a3020'), verf(bol(.02, 8, 6).translate(.25, .05, .045), '#ffffff'), verf(bol(.02, 8, 6).translate(.25, .05, -.045), '#ffffff')]);
  const vM = new THREE.MeshBasicMaterial({ color: '#f2fbff', transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false }), vG = new THREE.CircleGeometry(.12, 16).scale(.72, 1.1, 1).translate(0, .11, 0);
  const bijen = Array.from({ length: 13 }, (_, i) => { const g = new THREE.Group(); scene.add(g); voeg(lijfG, tekening(L, { rand: .5, wolk: 0 }), 0, 0, 0, g); const w = [-1, 1].map(s => { const o = voeg(vG, vM, -.02, .08, s * .03, g); o.s = s; return o; }); g.scale.setScalar(i < 9 ? .62 + R() * .22 : 1.05);
    return { g, w, a: R() * 6.28, f: .05 + R() * .04, bl: [(R() * 2 - 1) * 4.6, 0, 1.5 + R() * 3.6], v: R() * 6.28, vorig: V(0, 0, 0) }; });
  for (const b of bijen) b.bl[1] = h(b.bl[0], b.bl[2]) + .55;
  const baan = (b, t, i, o) => {
    const u = ((t * b.f + b.a) % 1 + 1) % 1; // korf -> bloem -> korf, met een pauze bij de bloem
    if (i % 3 === 0) { const a = t * (.5 + b.f * 4) + b.a; return o.set(Math.cos(a) * (1.1 + .4 * Math.sin(t * .4 + b.v)), 4.25 + Math.sin(a * 1.7) * .45, Math.sin(a) * 1.1 + .4); }
    const k = u < .4 ? smooth(0, 1, u / .4) : u < .6 ? 1 : 1 - smooth(0, 1, (u - .6) / .4), z = u < .5 ? 1 : -1;
    o.set(lerp(.0, b.bl[0], k), lerp(4.3, b.bl[1], k) + Math.sin(k * Math.PI) * .7, lerp(.7, b.bl[2], k));
    o.x += Math.sin(t * 1.3 + b.v) * .22 + Math.sin(k * 3.14) * z * .9; o.y += Math.sin(t * 2.3 + b.v) * .13; o.z += Math.cos(t * 1.1 + b.v) * .2; return o;
  };

  // --- vlinders, stuifmeel, rook ---
  const vlinders = ['#ff9a6b', '#8fb4ff', '#ffe07a'].map((k, i) => { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.05, .16, .24, .2, .2, .04); s.bezierCurveTo(.2, -.04, .16, -.16, .04, -.1); s.closePath(); const m = tekening(L, { kleur: k, dubbel: true, licht: .15 }); g.v = [1, -1].map(q => { const o = voeg(new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2), m, 0, 0, 0, g); o.scale.x = q; o.q = q; return o; }); g.i = i; scene.add(g); return g; });
  const stof = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 90; i++) sp.push((R() * 2 - 1) * 8, R() * 5, R() * 9 - 4); stof.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const pS = new THREE.Points(stof, new THREE.ShaderMaterial({ uniforms: L, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uT;varying float a;void main(){vec3 p=position;p.x+=mod(p.x+uT*.16+8.,16.)-8.-p.x+sin(uT*.5+p.z*3.)*.3;p.y+=sin(uT*.35+p.x*2.)*.35;a=.35+.35*sin(uT*1.1+position.x*9.);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=38./-m.z;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.93,.66,smoothstep(.5,.0,d)*a*.7);}' })); pS.frustumCulled = false; scene.add(pS);
  const rookM = new THREE.ShaderMaterial({ uniforms: L, transparent: true, depthWrite: false, vertexShader: 'uniform float uT;varying vec2 u;varying float a;void main(){u=uv-.5;float f=fract(uT*.07+instanceMatrix[3].w*0.+float(gl_InstanceID)*.2);a=smoothstep(0.,.12,f)*(1.-f);vec4 c=instanceMatrix*vec4(0.,0.,0.,1.);c.y+=f*3.2;c.x+=f*f*2.2+sin(uT*.6+f*6.)*.12;vec4 m=viewMatrix*c;m.xy+=position.xy*(.35+f*1.5);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 u;varying float a;void main(){gl_FragColor=vec4(1.,.98,.95,smoothstep(.5,.1,length(u))*a*.6);}' });
  huizen.slice(0, 3).forEach(([x, z, s, r]) => { const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), rookM, 5), m = new THREE.Matrix4(), px = x + (.55 * Math.cos(r) - .3 * Math.sin(r)) * s, pz = z + (-.55 * Math.sin(r) - .3 * Math.cos(r)) * s; for (let i = 0; i < 5; i++) o.setMatrixAt(i, m.makeTranslation(px, h(x, z) + 2.5 * s, pz)); o.frustumCulled = false; scene.add(o); });

  const o = V(), kijk = V(); let dv = 11;
  return {
    scene, camera, sfeer: 480, gloed: .16, drempel: 1.02, vignet: .2, diepte: .16, opzij: .11, omlaag: .05,
    status: () => '',
    maat(a) { camera.fov = a < 1 ? 47 : 36; dv = a < 1 ? lerp(12.6, 10.6, smooth(.45, 1, a)) : 10.8; },
    zet(p, t, klaar) {
      L.uT.value = t;
      camera.position.set(Math.sin(t * .11) * .35, 2.9 + Math.sin(t * .17) * .08, dv); camera.lookAt(kijk.set(0, 2.75, 0));
      const y = lerp(.06, 2.2, p), Y = pot.position.y + y; honingU.vul.value = y; honingU.golf.value = klaar || p === 0 ? 0 : 1; pot.vlak.position.y = y; const r = rBij(y) - .058; pot.vlak.scale.set(r, 1, r);
      const top = 3.95; pot.straal.visible = p > 0 && !klaar; pot.straal.position.set(0, top, 0); pot.straal.scale.set(1, top - Y, 1);
      korf.rotation.z = Math.sin(t * .8) * .022;
      bijen.forEach((b, i) => { baan(b, t, i, o); b.g.position.copy(o); const dx = o.x - b.vorig.x; if (Math.abs(dx) > 1e-4) { b.r = lerp(b.r ?? 0, dx > 0 ? 0 : Math.PI, .12); } b.vorig.copy(o); b.g.rotation.set(0, b.r || 0, Math.sin(t * 3 + b.v) * .12); b.w.forEach(w => { w.rotation.x = w.s * (.5 + .55 * Math.sin(t * 46 + b.v)); }); });
      vlinders.forEach(g => { const a = t * .23 + g.i * 2.1; g.position.set(Math.sin(a) * 3.6 - 1.2 + g.i * .8, 1.5 + Math.sin(t * .9 + g.i * 2) * .4 + g.i * .2, 3.2 + Math.cos(a * 1.3) * 1.4); g.rotation.set(.5, -a, 0); g.v.forEach(v => { v.rotation.z = v.q * (.35 + .75 * Math.sin(t * 9 + g.i)); }); });
      schapen.forEach((g, i) => { const e = smooth(.1, .5, Math.sin(t * .33 + i * 1.9)); g.kop.position.y = lerp(.68, .24, e); g.kop.position.x = lerp(.46, .5, e); g.kop.rotation.z = -e * .7 + Math.sin(t * 5 + i) * .04 * e; });
    },
  };
}
