// 3e graad. Filmische ruimtereis: een raket vliegt van de aarde langs alle planeten tot bij Neptunus.
import * as THREE from 'three';
import { V, C, RUIS, rng, clamp, lerp, smooth } from '../kern/hulp.js';

// d = afstand op de route, x/y = ligging naast de route, r = straal
const PLANETEN = [
  { naam: 'Aarde', d: 72, x: -34, y: -21, r: 27, soort: 0, k: ['#0b2a55', '#1f6aa8', '#4d7a45', '#b59c6a'], lucht: '#6db8ff', kantel: .4 },
  { naam: 'de maan', d: 175, x: 21, y: 9, r: 6, soort: 1, k: ['#55565c', '#8d8c8e', '#c6c2bb', '#e4e0d8'], lucht: '#000000', kantel: 0 },
  { naam: 'Mars', d: 300, x: -30, y: 8, r: 15, soort: 1, k: ['#5a2415', '#a8492a', '#d97f4c', '#f0b483'], lucht: '#ff9a66', kantel: .4 },
  { naam: 'Jupiter', d: 560, x: 60, y: 15, r: 44, soort: 2, k: ['#7a4a33', '#c98f63', '#ecd7b4', '#a85f3f'], lucht: '#ffcf9a', kantel: .12, banden: 15, vlek: 1 },
  { naam: 'Saturnus', d: 760, x: -58, y: 17, r: 27, soort: 2, k: ['#a8854f', '#d8bb82', '#f3e2b8', '#c79f68'], lucht: '#ffe3ad', kantel: .45, banden: 12, ring: 1 },
  { naam: 'Uranus', d: 905, x: 38, y: 2, r: 15, soort: 2, k: ['#5fa9b5', '#8fd3d8', '#c4f0ec', '#79bfc8'], lucht: '#b8fff6', kantel: 1.5, banden: 4 },
  { naam: 'Neptunus', d: 1105, x: 40, y: 17, r: 33, soort: 2, k: ['#10296b', '#2459b8', '#4f97ea', '#173c8c'], lucht: '#7fc0ff', kantel: .5, banden: 8 },
];
const REIS = 985;

export default function maak(r) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, .2, 3000), R = rng(52);
  const U = { uT: { value: 0 }, zon: { value: V(.5, .42, .76).normalize() } };
  const voeg = (g, m, x = 0, y = 0, z = 0, ouder = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); ouder.add(o); return o; };

  // --- nevel: één keer berekend en als hemeldoos bewaard, zodat ook een gsm hem vlot toont ---
  const doos = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  {
    const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;${RUIS}void main(){vec3 n=normalize(d);n.x=-n.x;vec3 q=n*2.1+vec3(3.,1.,7.);vec3 w=vec3(fbm3(q+1.3),fbm3(q+7.7),fbm3(q+4.1));float a=fbm3(q+w*2.1),b=fbm3(q*1.9+w*1.6+9.),st=fbm3(q*3.1+w*3.+20.);
        float band=exp(-pow((n.y-.18-n.x*.42+(a-.5)*.7)*2.1,2.));
        vec3 c=mix(vec3(.004,.007,.02),vec3(.012,.026,.07),a);
        c+=band*(vec3(.035,.05,.21)*smoothstep(.35,.75,a)*1.3+vec3(.42,.10,.22)*pow(smoothstep(.5,.82,b),1.8)*.4+vec3(.03,.30,.44)*pow(smoothstep(.42,.78,w.y),2.)*.9);
        c+=vec3(1.,.62,.38)*pow(max(band*smoothstep(.55,.9,a*b*2.1),0.),2.)*.4;
        c*=1.-.72*smoothstep(.48,.72,st)*band;
        gl_FragColor=vec4(c,1.);}` }));
    s.add(m); const cc = new THREE.CubeCamera(.1, 50, doos); cc.update(r, s); m.geometry.dispose(); m.material.dispose();
  }
  scene.background = doos.texture; scene.backgroundRotation.set(0, 0, 0);

  // --- sterren ---
  {
    const n = 4200, P = [], K = [], c = new THREE.Color();
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u); P.push(Math.cos(a) * q, u, Math.sin(a) * q); c.set(['#cfe0ff', '#ffffff', '#ffe3c2', '#a9c6ff'][R() * 4 | 0]); const h = Math.pow(R(), 7); K.push(c.r, c.g, c.b, .25 + h); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 4));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 k;varying vec4 c;uniform float uT,px;void main(){c=k;c.a*=.8+.2*sin(uT*(1.+k.a*2.)+position.x*90.);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_PointSize=(1.6+k.a*5.5)*px;}',
      fragmentShader: 'varying vec4 c;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float s=smoothstep(.5,0.,d);s=s*s*s;s+=smoothstep(.5,.0,abs(p.x)+abs(p.y)*14.)*.6*step(.7,c.a)+smoothstep(.5,.0,abs(p.y)+abs(p.x)*14.)*.6*step(.7,c.a);gl_FragColor=vec4(c.rgb*1.5,s*min(c.a*1.6,1.));}' }));
    o.onBeforeRender = () => { o.material.uniforms.px.value = r.getPixelRatio() * Math.max(.8, innerHeight / 900); };
    o.frustumCulled = false; scene.add(o);
  }

  // --- planeten ---
  const bolG = new THREE.SphereGeometry(1, 128, 80), planeten = PLANETEN.map((p, i) => {
    const g = new THREE.Group(); g.scale.setScalar(p.r); scene.add(g);
    // Elke planeet krijgt licht vanaf de routekant, zodat je bij het passeren de verlichte zijde ziet.
    const u = { ...U, zon: { value: V(p.x > 0 ? -.5 : .5, .42, .72).normalize() }, k0: { value: C(p.k[0]) }, k1: { value: C(p.k[1]) }, k2: { value: C(p.k[2]) }, k3: { value: C(p.k[3]) }, lk: { value: C(p.lucht) }, draai: { value: 0 }, kantel: { value: p.kantel }, zaad: { value: i * 5.3 }, banden: { value: p.banden || 0 }, vlek: { value: p.vlek || 0 }, ring: { value: p.ring || 0 } };
    const DRAAI = 'vec3 dr(vec3 p){float c=cos(kantel),s=sin(kantel);p.xy=mat2(c,-s,s,c)*p.xy;c=cos(draai);s=sin(draai);p.xz=mat2(c,-s,s,c)*p.xz;return p;}';
    const S = [
      // aarde: zeeën, continenten, wolken en stadslichten aan de nachtkant
      `float h=fbm3(q*1.7+zaad+.6*fbm3(q*3.+2.));float land=smoothstep(.505,.53,h);float zee=1.-land;vec3 c=mix(mix(k0,k1,smoothstep(.36,.51,h)),mix(k2,k3,smoothstep(.54,.68,h+.25*n3(q*6.)-.1)),land);
       float ijs=smoothstep(.8,.88,abs(q.y)+.12*n3(q*7.));c=mix(c,vec3(.92,.96,1.),ijs);
       float w=fbm3(q*vec3(3.6,6.4,3.6)+vec3(uT*.006,0.,0.)+2.2*fbm3(q*3.4+vec3(0.,uT*.004,0.)));w=smoothstep(.47,.72,w);float d=licht(n);
       vec3 l=c*d*1.35;l+=vec3(1.,.9,.75)*pow(max(dot(n,normalize(zon+v)),0.),60.)*zee*(1.-w)*.9;l=mix(l,vec3(1.,.99,.97)*(d*1.25+.004),w*.92);
       l+=vec3(1.,.62,.25)*land*(1.-w)*smoothstep(.12,-.12,dot(n,zon))*pow(smoothstep(.55,.95,n3(q*26.)*.5+.6*n3(q*9.)),2.)*1.6;`,
      // rots: hoogtereliëf met kraters
      `vec3 e=vec3(.012,0.,0.);float h=hoogte(q);vec3 gr=vec3(hoogte(q+e.xyy)-h,hoogte(q+e.yxy)-h,hoogte(q+e.yyx)-h)/.012;vec3 b=normalize(n-.17*(gr-n*dot(gr,n)));float d=licht(b)*smoothstep(-.12,.2,dot(n,zon));
       float a=fbm3(q*1.5+zaad);vec3 c=mix(mix(k0,k1,smoothstep(.3,.55,a)),mix(k2,k3,smoothstep(.55,.75,h)),smoothstep(.38,.66,h*.6+a*.45));vec3 l=c*d*1.45;`,
      // gasreus: gekrulde wolkenbanden
      `float y=q.y;vec3 z=vec3(q.x*1.6,y*7.,q.z*1.6);float w=fbm3(z+zaad+vec3(uT*.01,0.,0.))-.5;float w2=fbm3(vec3(q.x*4.,y*22.,q.z*4.)+w*3.+zaad)-.5;float b=y*banden+w*1.5+w2*.55;
       float s1=.5+.5*sin(b),s2=.5+.5*sin(b*2.7+1.3+w*3.);vec3 c=mix(mix(k0,k1,smoothstep(0.,.5,s1)),k2,smoothstep(.45,1.,s1));c=mix(c,k3,s2*.35);c*=.9+.35*w2;
       if(vlek>.5){vec2 o=vec2(atan(q.z,q.x)-1.9,y+.32)*vec2(1.,2.1);float t=length(o);c=mix(c,vec3(.72,.24,.12),smoothstep(.3,.2,t+w2*.08));c=mix(c,k2,smoothstep(.05,.0,abs(t-.31))*.6);}
       float d=licht(n);vec3 l=c*d*1.3;`][p.soort];
    voeg(bolG, new THREE.ShaderMaterial({ uniforms: u,
      vertexShader: 'varying vec3 n,w;void main(){n=normalize(position);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 n,w;uniform vec3 zon,k0,k1,k2,k3,lk;uniform float uT,draai,kantel,zaad,banden,vlek,ring;${RUIS}${DRAAI}
        float licht(vec3 n){float d=dot(n,zon);return smoothstep(-.06,.95,d)*1.05;}
        float krater(vec3 p){vec3 i=floor(p),f=fract(p);float s=0.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 o=vec3(a,b,c);vec3 z=i+o;float h=h31(z);if(h<.45)continue;vec3 m=o+vec3(h31(z+3.),h31(z+7.),h31(z+11.))*.7+.15-f;float d=length(m)/(.2+.28*h31(z+5.));s+=smoothstep(1.,.0,abs(d-.85)*3.)*.3-smoothstep(.85,.25,d)*.42;}return s;}
        float hoogte(vec3 q){return fbm3(q*3.2+zaad)+krater(q*3.+zaad)*.16+krater(q*7.+zaad)*.07;}
        void main(){vec3 N=normalize(n),v=normalize(cameraPosition-w),q=dr(N);vec3 n=N;${S}
        float f=pow(1.-max(dot(n,v),0.),3.2);l+=lk*f*smoothstep(-.25,.7,dot(n,zon))*.95;l+=vec3(.012,.018,.04)*k1;gl_FragColor=vec4(l,1.);}` }), 0, 0, 0, g);
    if (p.lucht !== '#000000') { // dunne dampkring buiten de rand
      const h = voeg(bolG, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec3 n,w;void main(){n=normalize(position);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: 'varying vec3 n,w;uniform vec3 zon,lk;void main(){vec3 v=normalize(cameraPosition-w);float f=max(-dot(normalize(n),v),0.);float a=pow(smoothstep(0.,.42,f),2.6);gl_FragColor=vec4(lk*a*smoothstep(-.35,.6,dot(normalize(n),zon))*.8,1.);}' }), 0, 0, 0, g); h.scale.setScalar(1.075);
    }
    if (p.ring) {
      const q = voeg(new THREE.RingGeometry(1.28, 2.45, 200, 1), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 o,w;varying float r;uniform vec3 zon;varying float sch;void main(){r=length(position.xy);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec3 c=modelMatrix[3].xyz;o=(p.xyz-c)/length(modelMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `varying vec3 o,w;varying float r;uniform vec3 zon;${RUIS}void main(){float a=.35+.65*n2(vec2(r*26.,1.));a*=.55+.45*n2(vec2(r*90.,4.));a*=smoothstep(1.28,1.42,r)*smoothstep(2.45,2.38,r);a*=1.-.93*smoothstep(.035,.02,abs(r-2.03));a*=mix(.55,1.,smoothstep(1.45,1.62,r));
          float t=dot(o,zon);float sch=length(o-zon*t);float s=t<0.?smoothstep(.96,1.04,sch):1.;vec3 c=mix(vec3(.78,.62,.42),vec3(1.,.92,.76),n2(vec2(r*13.,8.)));gl_FragColor=vec4(c*(.04+1.05*s),a*.95);}` }), 0, 0, 0, g); q.rotation.set(-1.28, .24, 0); q.renderOrder = 2;
    }
    return { ...p, g, u };
  });

  // --- planetoïdengordel ---
  const N = 260, rots = new THREE.IcosahedronGeometry(1, 3); { const q = rots.attributes.position; for (let i = 0; i < q.count; i++) { const v = V(q.getX(i), q.getY(i), q.getZ(i)); const f = .72 + .28 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.y * 2.7) + .16 * Math.sin(v.z * 6 + v.x * 4) + .08 * Math.sin(v.y * 13 + v.x * 9); q.setXYZ(i, v.x * f * 1.25, v.y * f * .85, v.z * f); } rots.computeVertexNormals(); }
  const gordel = new THREE.InstancedMesh(rots, new THREE.MeshStandardMaterial({ color: '#8a7768', roughness: 1, flatShading: true }), N), gd = Array.from({ length: N }, () => { const a = R() * 6.283, q = 7 + Math.pow(R(), .8) * 80; return { x: Math.cos(a) * q, y: Math.sin(a) * q * .5, d: 345 + R() * 150, s: .3 + Math.pow(R(), 5) * 4.4, a: R() * 6, b: R() * 6, w: R() * .5 }; });
  gordel.frustumCulled = false; scene.add(gordel);

  // --- raket ---
  const zonlicht = new THREE.DirectionalLight('#fff1dc', 4.2); zonlicht.position.copy(U.zon.value).multiplyScalar(10);
  scene.add(zonlicht, new THREE.HemisphereLight('#6f8fff', '#ff7fae', .55));
  { const e = new THREE.Scene(), b = (x, y, z, w, h, k, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(k).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.background = C('#0a1026'); b(9, 5, 4, 5, 9, '#fff2de', 7); b(-8, 2, 3, 3, 12, '#5f8cff', 1.6); b(0, 9, -2, 12, 3, '#c2d4ff', 1.8); b(0, -8, 0, 14, 8, '#7a3f8f', .5); const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(e, .02).texture; pm.dispose(); }
  const raket = new THREE.Group(), romp = new THREE.Group(); raket.add(romp); scene.add(raket); romp.rotation.x = -Math.PI / 2; // neus naar -z
  const wit = new THREE.MeshPhysicalMaterial({ color: '#e9edf3', roughness: .32, metalness: .15, clearcoat: .7, clearcoatRoughness: .2 }), donker = new THREE.MeshStandardMaterial({ color: '#1a2030', roughness: .38, metalness: .7 }), rood = new THREE.MeshPhysicalMaterial({ color: '#ff5a2c', roughness: .35, clearcoat: .7 }), staal = new THREE.MeshStandardMaterial({ color: '#9aa4b5', roughness: .28, metalness: 1 }), ruit = new THREE.MeshPhysicalMaterial({ color: '#07121f', roughness: .06, metalness: .4, clearcoat: 1, emissive: '#2f9fff', emissiveIntensity: .16 });
  const draai = (l, m, n = 64) => voeg(new THREE.LatheGeometry(new THREE.SplineCurve(l.map(q => new THREE.Vector2(...q))).getPoints(60), n), m, 0, 0, 0, romp);
  draai([[.44, -1.5], [.53, -1.2], [.57, -.6], [.57, .2], [.54, .85], [.46, 1.4]], wit); draai([[.463, 1.4], [.38, 1.78], [.26, 2.12], [.12, 2.38], [.002, 2.5]], rood);
  for (const [y, q] of [[-1.05, .551], [.55, .563], [1.4, .468]]) voeg(new THREE.CylinderGeometry(q + .008, q + .008, .035, 64), donker, 0, y, 0, romp);
  voeg(new THREE.CylinderGeometry(.579, .577, .16, 64, 1, true), rood, 0, -.72, 0, romp);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .52; // patrijspoorten
    for (const y of [.95, .2]) { const g = new THREE.Group(); g.rotation.y = a; romp.add(g); voeg(new THREE.CylinderGeometry(.15, .15, .1, 36).rotateX(Math.PI / 2), staal, 0, y, y > .5 ? .495 : .535, g); voeg(new THREE.SphereGeometry(.115, 28, 18).scale(1, 1, .4), ruit, 0, y, y > .5 ? .54 : .58, g); } }
  const vin = new THREE.Shape(); vin.moveTo(0, .35); vin.bezierCurveTo(.35, .1, .74, -.35, .8, -1.05); vin.lineTo(.62, -1.12); vin.bezierCurveTo(.5, -.75, .3, -.62, 0, -.6); const vinG = new THREE.ExtrudeGeometry(vin, { depth: .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .02, bevelSegments: 3, curveSegments: 20 }).translate(.5, -.72, -.025);
  for (let i = 0; i < 4; i++) { const f = voeg(vinG, rood, 0, 0, 0, romp); f.rotation.y = i * Math.PI / 2 + .6; const g = new THREE.Group(); g.rotation.y = f.rotation.y + Math.PI / 4; romp.add(g); voeg(new THREE.CapsuleGeometry(.1, .95, 8, 20), wit, .6, -.95, 0, g); voeg(new THREE.CylinderGeometry(.075, .11, .16, 20), donker, .6, -1.6, 0, g); }
  voeg(new THREE.CylinderGeometry(.4, .46, .14, 48), donker, 0, -1.55, 0, romp); const mond = new THREE.LatheGeometry([[.2, 0], [.24, -.12], [.33, -.3], [.38, -.42]].map(q => new THREE.Vector2(...q)), 40); const mM = staal.clone(); mM.side = THREE.DoubleSide; voeg(mond, mM, 0, -1.58, 0, romp);
  const vlamU = { ...U, kr: { value: 1 } }, vlamM = new THREE.ShaderMaterial({ uniforms: vlamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u;varying vec3 n,w;uniform float uT,kr;void main(){u=uv;vec3 p=position;p.y*=kr*(1.+.05*sin(uT*37.));n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec2 u;varying vec3 n,w;uniform float uT,kr;${RUIS}void main(){float y=1.-u.y;vec3 v=normalize(cameraPosition-w);float k=pow(abs(dot(normalize(n),v)),1.6);float r=n2(vec2(u.x*14.,y*7.-uT*9.))*.6+n2(vec2(u.x*30.,y*16.-uT*16.))*.4;float a=k*pow(1.-y,1.5)*(.55+.75*r)*min(kr*1.5,1.);vec3 c=mix(vec3(1.9,2.2,2.8),vec3(.16,.42,1.9),smoothstep(0.,.45,y));c=mix(c,vec3(.55,.12,1.2),smoothstep(.45,1.,y));gl_FragColor=vec4(c*a*1.25,1.);}` });
  voeg(new THREE.CylinderGeometry(.31, .1, 4.2, 40, 24, true).translate(0, -2.1, 0), vlamM, 0, -1.85, 0, romp); voeg(new THREE.CylinderGeometry(.17, .02, 1.9, 32, 12, true).translate(0, -.95, 0), vlamM, 0, -1.85, 0, romp);
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.rotation.y = i * Math.PI / 2 + .6 + Math.PI / 4; romp.add(g); voeg(new THREE.CylinderGeometry(.085, .015, 1.3, 20, 8, true).translate(0, -.65, 0), vlamM, .6, -1.66, 0, g); }
  const gt = document.createElement('canvas'); gt.width = gt.height = 128; { const c = gt.getContext('2d'), q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }
  const gloedT = new THREE.CanvasTexture(gt), gloed = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedT, color: '#5f9bff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gloed.position.set(0, 0, 2.9); raket.add(gloed);

  // --- ruimtestof: lichtstrepen die de snelheid voelbaar maken ---
  const SN = 260, stof = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); stof.instanceCount = SN; { const a = new Float32Array(SN * 4); for (let i = 0; i < SN; i++) { const h = R() * 6.283, q = 4.5 + Math.pow(R(), .7) * 34; a.set([Math.cos(h) * q, Math.sin(h) * q, R() * 160, R()], i * 4); } stof.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); }
  const stofU = { ...U, sn: { value: 1 }, weg: { value: 0 } }, strepen = voeg(stof, new THREE.ShaderMaterial({ uniforms: stofU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 a;varying vec2 u;varying float o;uniform float weg,sn;void main(){u=uv;float z=mod(a.z+weg,160.)-145.;vec3 c=vec3(a.xy,z);vec3 zij=normalize(cross(vec3(0.,0.,1.),c-cameraPosition));vec3 p=c+zij*position.x*.045+vec3(0.,0.,position.y*(.3+3.4*sn));o=smoothstep(-145.,-90.,z)*smoothstep(12.,2.,z)*(.25+.75*a.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'varying vec2 u;varying float o;void main(){float a=smoothstep(.5,.0,abs(u.x-.5))*smoothstep(0.,.5,u.y)*smoothstep(1.,.85,u.y);gl_FragColor=vec4(vec3(.62,.8,1.)*a*o*.85,1.);}' })); strepen.frustumCulled = false;

  // --- af en toe een vallende ster ---
  const komeet = voeg(new THREE.PlaneGeometry(1, 1).translate(-.5, 0, 0), new THREE.ShaderMaterial({ uniforms: { o: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float o;void main(){float d=abs(u.y-.5)*2.;float a=pow(u.x,3.)*smoothstep(u.x*.9+.1,0.,d);a+=smoothstep(.06,0.,length((u-vec2(.985,.5))*vec2(6.,.5)))*2.;gl_FragColor=vec4(vec3(.7,.88,1.4)*a*o,1.);}' })); komeet.scale.set(90, 2.2, 1);

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), p3 = V(), s3 = V(), kijk = V(); let dv = 9, weg = 0, kr = .35, staand = 0;
  return {
    scene, camera, donker: true, sfeer: 140, gloed: .5, drempel: .85, vignet: .42, opzij: .1, omlaag: .1,
    status(p) { const s = p * REIS; const v = PLANETEN.find((q, i) => i && s < q.d - 8); return p <= 0 ? 'Vertrek: Aarde' : p >= 1 ? '' : `Volgende: ${v ? v.naam : 'Neptunus'}`; },
    maat(a) { staand = a < 1 ? 1 : 0; camera.fov = staand ? 62 : 46; raket.scale.setScalar(staand ? .8 : .82); dv = staand ? 10.5 : 9; },
    zet(p, t, klaar, dt = .016) {
      U.uT.value = t; const s = p * REIS, vaart = p > 0 && !klaar ? 1 : 0; kr += ((vaart ? 1 : klaar ? .12 : .3) - kr) * Math.min(1, dt * 1.6); vlamU.kr.value = kr; stofU.sn.value = kr; weg += dt * (2 + 46 * kr); stofU.weg.value = weg;
      planeten.forEach((q, i) => { q.g.position.set(q.x * (staand ? .55 : 1), q.y, -(q.d - s)); q.g.visible = q.d - s > -q.r - 14; q.g.scale.setScalar(q.r * Math.max(.001, smooth(640, 270, q.d - s))); q.u.draai.value = t * (q.soort === 2 ? .025 : .012) + i * 1.7; });
      const zicht = s > 140 && s < 520; gordel.visible = zicht; if (zicht) { gd.forEach((g, i) => { m4.compose(p3.set(g.x, g.y, -(g.d - s)), q4.setFromEuler(eu.set(g.a + t * g.w, g.b + t * g.w * .7, 0)), s3.setScalar(g.d - s < -6 ? 0 : g.s)); gordel.setMatrixAt(i, m4); }); gordel.instanceMatrix.needsUpdate = true; }
      raket.position.set(Math.sin(t * .37) * .22 + (staand ? -1.5 : .1), Math.sin(t * .53) * .16 + (staand ? .1 : .35), 0); raket.rotation.set(Math.sin(t * .53 + .6) * .03 + .13, Math.sin(t * .31) * .035 + .42, Math.sin(t * .23) * .14);
      gloed.scale.setScalar((3 + 2.6 * kr) * (1 + .03 * Math.sin(t * 29))); gloed.material.opacity = .12 + .26 * kr;
      const k = (t % 17) / 1.5; komeet.visible = k < 1; if (k < 1) { const z = Math.floor(t / 17) % 2; komeet.position.set(lerp(-260, 120, k) + z * 90, lerp(190, 80, k), -420); komeet.rotation.z = -.28; komeet.material.uniforms.o.value = Math.sin(k * 3.14) * .9; }
      camera.position.set(-4.1 + Math.sin(t * .13) * .3, 2.25 + Math.sin(t * .19) * .14, dv - 1.2); camera.lookAt(kijk.set(.5, .9, -9));
    },
  };
}
