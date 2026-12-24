// 3e graad. Filmische ruimtereis: een raket vliegt van de aarde langs alle planeten tot bij Neptunus.
import * as THREE from 'three';
import { V, C, RUIS, rng, clamp, lerp, smooth } from '../kern/hulp.js';

// d = afstand op de route, x/y = ligging naast de route, r = straal
const PLANETEN = [
  { naam: 'Aarde', d: 72, x: -34, y: -21, r: 27, soort: 0, k: ['#0b2a55', '#1f6aa8', '#4d7a45', '#b59c6a'], lucht: '#4f9dff', kantel: .4 },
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
  const doos = new THREE.WebGLCubeRenderTarget(Math.min(2048, innerWidth * (devicePixelRatio || 1) > 1000 ? 2048 : 1024), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  {
    const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;${RUIS}float rand(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){float n=1.-abs(n3(p)*2.-1.);s+=a*n*n;p=p*2.1+3.7;a*=.5;}return s;}
      float fijn(vec3 p){float a=.5,s=0.;for(int i=0;i<8;i++){s+=a*n3(p);p=p*2.07+vec3(7.1,3.3,1.7);a*=.52;}return s;}
      void main(){vec3 n=normalize(d);n.x=-n.x;vec3 q=n*1.7+vec3(3.,1.,7.);vec3 w=vec3(fijn(q+1.3),fijn(q+7.7),fijn(q+4.1))-.5;
        float as=n.y*.86-n.x*.42-.16+w.x*.34;float band=exp(-as*as*9.),kern=exp(-as*as*46.);
        float gas=fijn(q*2.2+w*2.4),stof=rand(q*2.4+w*1.8+11.),draad=rand(q*4.6+w*2.6+2.);
        vec3 c=vec3(.0035,.006,.016)+vec3(.006,.012,.03)*gas;
        c+=band*(1.-kern*.8)*vec3(.012,.036,.105)*smoothstep(.3,.75,gas)*1.1;
        c+=band*vec3(.02,.17,.21)*pow(smoothstep(.42,.78,w.y+.5),1.6)*(.2+draad)*.62;
        c+=band*vec3(.34,.05,.075)*pow(smoothstep(.46,.8,w.z+.5),1.5)*(.15+draad*1.1)*.5;
        c+=kern*vec3(.62,.34,.16)*pow(smoothstep(.36,.76,gas),2.)*(.35+.9*draad)*.4;
        c*=1.-.86*smoothstep(.42,.74,stof)*smoothstep(.1,.7,band);
        vec3 sp=n*230.;float f=h31(floor(sp));c+=vec3(.75,.85,1.)*step(1.-.012*(band+.12),f)*smoothstep(.5,.1,length(fract(sp)-.5))*.55*(.3+band);
        gl_FragColor=vec4(c,1.);}` }));
    s.add(m); const cc = new THREE.CubeCamera(.1, 50, doos); cc.update(r, s); m.geometry.dispose(); m.material.dispose();
  }
  scene.background = doos.texture; scene.backgroundRotation.set(0, 0, 0);

  // --- sterren ---
  {
    const n = 11000, P = [], K = [], c = new THREE.Color();
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u); const bx = Math.cos(a) * q, as = u * .86 - bx * .42 - .16; if (R() > .28 + Math.exp(-as * as * 9)) continue; P.push(bx, u, Math.sin(a) * q); c.set(['#cfe0ff', '#ffffff', '#ffe3c2', '#a9c6ff'][R() * 4 | 0]); const h = Math.pow(R(), 11); K.push(c.r, c.g, c.b, .06 + R() * .16 + h); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 4));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, px: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 k;varying vec4 c;uniform float uT,px;void main(){c=k;c.a*=.8+.2*sin(uT*(1.+k.a*2.)+position.x*90.);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_PointSize=(1.7+k.a*7.)*px;}',
      fragmentShader: 'varying vec4 c;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float s=smoothstep(.5,0.,d);s=s*s*s;s+=smoothstep(.5,.0,abs(p.x)+abs(p.y)*14.)*.6*step(.7,c.a)+smoothstep(.5,.0,abs(p.y)+abs(p.x)*14.)*.6*step(.7,c.a);gl_FragColor=vec4(c.rgb*1.5,s*min(.25+c.a*2.6,1.));}' }));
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
      `float h=fbm7(q*1.55+3.1+.5*fbm3(q*3.+2.));float land=smoothstep(.578,.585,h);float zee=1.-land;float dr=fbm7(q*4.+9.),br=abs(q.y);
       vec3 water=mix(vec3(.006,.03,.10),vec3(.02,.17,.27),smoothstep(.45,.584,h));vec3 g=mix(vec3(.035,.085,.022),vec3(.29,.19,.085),smoothstep(.47,.68,dr+.28*smoothstep(.5,.2,abs(br-.38))-.1));g=mix(g,vec3(.30,.25,.19),smoothstep(.64,.74,h));vec3 c=mix(water,g,land);
       c=mix(c,vec3(.86,.92,.97),smoothstep(.78,.84,br+.16*(dr-.5)));
       vec3 wq=q*vec3(2.1,3.2,2.1)+vec3(uT*.004,0.,uT*.002);vec3 wv=vec3(fbm3(wq),fbm3(wq+5.),fbm3(wq+9.))-.5;float w=fbm7(wq+wv*2.6);float wl=smoothstep(.47,.68,w)*(.55+.45*smoothstep(.3,.6,fbm3(q*1.4+7.)));float schw=smoothstep(.47,.68,fbm3(wq+wv*2.6+zon*.05));
       float d=licht(n);vec3 l=c*d*1.5*(1.-.45*schw*(1.-wl));l+=vec3(1.,.85,.62)*pow(max(dot(n,normalize(zon+v)),0.),38.)*zee*(1.-wl)*.28;l=mix(l,vec3(1.,.985,.96)*(d*1.18*(.72+.4*w)+.003),wl*.95);
       l+=vec3(1.,.55,.2)*land*(1.-wl)*smoothstep(.1,-.1,dot(n,zon))*pow(smoothstep(.55,.95,n3(q*34.)*.5+.6*n3(q*9.)),2.)*1.6;`,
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
        float fbm7(vec3 p){float a=.5,s=0.;for(int i=0;i<8;i++){s+=a*n3(p);p=p*2.03+vec3(7.1,3.3,1.7);a*=.5;}return s;}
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
  scene.add(zonlicht, new THREE.HemisphereLight('#7fa6e0', '#182238', .5));
  { const e = new THREE.Scene(), b = (x, y, z, w, h, k, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(k).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.background = C('#0a1026'); b(9, 5, 4, 5, 9, '#fff2de', 7); b(-8, 2, 3, 2, 12, '#7fb4ff', 1.5); b(0, 9, -2, 12, 2, '#d6e4ff', 1.8); b(0, -8, 0, 14, 8, '#1c2c4c', .5); const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(e, .02).texture; pm.dispose(); }
  const raket = new THREE.Group(), romp = new THREE.Group(); raket.add(romp); scene.add(raket); romp.rotation.x = -Math.PI / 2; // neus naar -z
  const huid = (() => { // huidplaten: kleur, naden, klinknagels, opschrift en hitteschild
    const W = 2048, H = 2048, a = document.createElement('canvas'), n = document.createElement('canvas'); a.width = n.width = W; a.height = n.height = H; const c = a.getContext('2d'), q = n.getContext('2d'), z = rng(12);
    c.fillStyle = '#eceae4'; c.fillRect(0, 0, W, H); q.fillStyle = '#999'; q.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 128) for (let i = 0; i < 12; i++) { const x = (i + (y / 128 % 2) * .5) * W / 12, g = 226 + z() * 18 | 0; c.fillStyle = `rgb(${g + 3},${g + 1},${g - 4})`; c.fillRect(x, y, W / 12, 128); c.strokeStyle = 'rgba(70,74,84,.42)'; c.lineWidth = 2.5; c.strokeRect(x, y, W / 12, 128); q.fillStyle = `rgb(${120 + z() * 60 | 0},${120 + z() * 60 | 0},0)`; q.fillRect(x, y, W / 12, 128); c.fillStyle = 'rgba(80,84,92,.4)'; for (let k = 10; k < W / 12; k += 20) c.fillRect(x + k, y + 8, 3, 3); }
    for (let i = 0; i < 90; i++) { const x = z() * W, y = H * (.55 + z() * .45), g = c.createLinearGradient(0, y, 0, y + 260); g.addColorStop(0, 'rgba(60,52,46,0)'); g.addColorStop(1, 'rgba(60,52,46,.16)'); c.fillStyle = g; c.fillRect(x, y, 4 + z() * 26, 260); }
    // zwarte tegels over één flank
    const s = 32; for (let y = 200; y < H; y += s) for (let x = W * .52; x < W * .86; x += s * .92) { const g = 20 + z() * 13 | 0; c.fillStyle = `rgb(${g},${g + 2},${g + 6})`; c.fillRect(x + 1.5, y + 1.5, s * .92 - 3, s - 3); c.fillStyle = 'rgba(6,8,12,.9)'; c.fillRect(x - 1, y - 1, s * .92 + 1, 2.5); }
    c.fillStyle = '#f0551f'; c.fillRect(0, 1290, W, 74); c.fillStyle = '#17202e'; c.fillRect(0, 1376, W, 20); c.fillRect(0, 300, W, 26);
    for (const x of [W * .12, W * .4]) { c.save(); c.translate(x, 850); c.rotate(-Math.PI / 2); c.fillStyle = '#17202e'; c.font = '800 150px "Figtree Variable",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KLAS 1', 0, 0); c.restore(); }
    const k = new THREE.CanvasTexture(a), ru = new THREE.CanvasTexture(n); k.colorSpace = THREE.SRGBColorSpace; k.anisotropy = 8; return new THREE.MeshPhysicalMaterial({ map: k, roughnessMap: ru, roughness: .75, metalness: .08, clearcoat: .35, clearcoatRoughness: .35 });
  })();
  const donker = new THREE.MeshStandardMaterial({ color: '#171c26', roughness: .45, metalness: .75 }), oranje = new THREE.MeshPhysicalMaterial({ color: '#ee4f1c', roughness: .42, clearcoat: .5 }), wit = new THREE.MeshPhysicalMaterial({ color: '#e6e3dc', roughness: .45, clearcoat: .3 }), staal = new THREE.MeshStandardMaterial({ color: '#8d949f', roughness: .3, metalness: 1, side: THREE.DoubleSide }), ruit = new THREE.MeshPhysicalMaterial({ color: '#060b12', roughness: .05, metalness: .5, clearcoat: 1, emissive: '#ffb45a', emissiveIntensity: .3 });
  const RR = .5, prof = [[.47, -2.25], [.5, -2.1], [RR, 1.35], [.492, 1.7], [.46, 2.1], [.4, 2.48], [.31, 2.83], [.2, 3.1], [.1, 3.25], [.001, 3.31]];
  { const p = []; for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 6; k++) p.push(new THREE.Vector2(lerp(prof[i][0], prof[i + 1][0], k / 6), lerp(prof[i][1], prof[i + 1][1], k / 6))); p.push(new THREE.Vector2(.001, 3.31)); const g = new THREE.LatheGeometry(p, 96), uv = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, (q.getY(i) + 2.25) / 5.56); voeg(g, huid, 0, 0, 0, romp); }
  for (const y of [-2.12, -.6, 1.36]) voeg(new THREE.TorusGeometry(.502, .014, 8, 96).rotateX(Math.PI / 2), donker, 0, y, 0, romp);
  // cockpitramen en patrijspoorten
  for (const a of [2.45, 2.85, 3.25]) { const g = new THREE.Group(); g.rotation.y = a + .55; romp.add(g); const w = voeg(new THREE.SphereGeometry(.12, 24, 16).scale(.95, 1.25, .35), ruit, 0, 2.28, .425, g); w.rotation.x = -.2; }
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.rotation.y = 3.4; romp.add(g); voeg(new THREE.TorusGeometry(.068, .014, 8, 28), staal, 0, 1.1 - i * .36, .5, g); voeg(new THREE.SphereGeometry(.06, 18, 12).scale(1, 1, .35), ruit, 0, 1.1 - i * .36, .492, g); }
  // vinnen: staartvlakken en kleine neusvleugels
  const vlak = (pts, d) => { const s = new THREE.Shape(pts.map(q => new THREE.Vector2(...q))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .018, bevelThickness: d * .7, bevelSegments: 3 }).translate(0, 0, -d / 2); };
  const staart = vlak([[0, .95], [.18, .72], [.78, -.38], [.8, -.72], [.62, -.74], [0, -.42]], .035), rand = vlak([[.18, .74], [.215, .74], [.815, -.38], [.835, -.74], [.8, -.74], [.78, -.38]], .045), neus = vlak([[0, .38], [.1, .3], [.36, -.12], [.36, -.26], [0, -.16]], .028);
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.rotation.y = i * Math.PI / 2 + .62; romp.add(g); voeg(staart, i % 2 ? wit : donker, .47, -1.55, 0, g); voeg(rand, oranje, .47, -1.55, 0, g); if (i % 2) voeg(neus, donker, .44, 1.95, 0, g); }
  // motorcompartiment met zeven straalpijpen
  voeg(new THREE.CylinderGeometry(.47, .44, .12, 64), donker, 0, -2.3, 0, romp);
  const mond = new THREE.LatheGeometry([[.05, .1], [.055, 0], [.085, -.08], [.118, -.19], [.135, -.3]].map(q => new THREE.Vector2(...q)), 32), heet = new THREE.MeshBasicMaterial({ color: C('#ffb066').multiplyScalar(2.2) });
  const plek = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.047) * .29, Math.sin(i * 1.047) * .29])]; for (const [x, z] of plek) { voeg(mond, staal, x, -2.36, z, romp); voeg(new THREE.CircleGeometry(.09, 20).rotateX(Math.PI / 2), heet, x, -2.5, z, romp); }
  // straal: heldere kern met schokruiten, warme mantel die uitwaaiert
  const vlamU = { ...U, kr: { value: 1 } }, vlam = kern => new THREE.ShaderMaterial({ uniforms: vlamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u;varying vec3 n,w;uniform float uT,kr;void main(){u=uv;vec3 p=position;p.y*=kr*(1.+.04*sin(uT*37.));n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec2 u;varying vec3 n,w;uniform float uT,kr;${RUIS}void main(){float y=1.-u.y;vec3 v=normalize(cameraPosition-w);float k=pow(abs(dot(normalize(n),v)),${kern ? '1.3' : '2.2'});float r=n2(vec2(u.x*12.,y*9.-uT*10.))*.6+n2(vec2(u.x*26.,y*22.-uT*19.))*.4;
      ${kern ? 'float schok=.65+.6*pow(.5+.5*cos(y*30.),3.)*(1.-y);float a=k*pow(1.-y,1.4)*schok;vec3 c=mix(vec3(3.2,2.7,2.1),vec3(2.4,1.1,.35),smoothstep(0.,.7,y));' : 'float a=k*smoothstep(0.,.04,y)*pow(1.-y,1.7)*(.4+.85*r);vec3 c=mix(vec3(1.9,.85,.28),vec3(.85,.16,.10),smoothstep(0.,.5,y));c=mix(c,vec3(.16,.08,.3),smoothstep(.45,1.,y));'}gl_FragColor=vec4(c*a*min(kr*1.5,1.),1.);}` });
  const mantel = vlam(false), kern = vlam(true); voeg(new THREE.CylinderGeometry(.4, .72, 5.6, 48, 30, true).translate(0, -2.8, 0), mantel, 0, -2.6, 0, romp); voeg(new THREE.CylinderGeometry(.34, .34, 3.4, 40, 24, true).translate(0, -1.7, 0), mantel, 0, -2.6, 0, romp);
  for (const [x, z] of plek) voeg(new THREE.CylinderGeometry(.115, .03, 2.1, 20, 20, true).translate(0, -1.05, 0), kern, x, -2.62, z, romp);
  const vuurlicht = new THREE.PointLight('#ff9a4a', 5, 5, 1.8); vuurlicht.position.set(0, -2.9, 0); romp.add(vuurlicht);
  const gt = document.createElement('canvas'); gt.width = gt.height = 128; { const c = gt.getContext('2d'), q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }
  const gloedT = new THREE.CanvasTexture(gt), gloed = new THREE.Sprite(new THREE.SpriteMaterial({ map: gloedT, color: '#ff9a55', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); gloed.position.set(0, 0, 3.6); raket.add(gloed);

  // --- ruimtestof: lichtstrepen die de snelheid voelbaar maken ---
  const SN = 260, stof = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); stof.instanceCount = SN; { const a = new Float32Array(SN * 4); for (let i = 0; i < SN; i++) { const h = R() * 6.283, q = 4.5 + Math.pow(R(), .7) * 34; a.set([Math.cos(h) * q, Math.sin(h) * q, R() * 160, R()], i * 4); } stof.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); }
  const stofU = { ...U, sn: { value: 1 }, weg: { value: 0 } }, strepen = voeg(stof, new THREE.ShaderMaterial({ uniforms: stofU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 a;varying vec2 u;varying float o;uniform float weg,sn;void main(){u=uv;float z=mod(a.z+weg,160.)-145.;vec3 c=vec3(a.xy,z);vec3 zij=normalize(cross(vec3(0.,0.,1.),c-cameraPosition));vec3 p=c+zij*position.x*.045+vec3(0.,0.,position.y*(.3+3.4*sn));o=smoothstep(-145.,-90.,z)*smoothstep(12.,2.,z)*(.25+.75*a.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'varying vec2 u;varying float o;void main(){float a=smoothstep(.5,.0,abs(u.x-.5))*smoothstep(0.,.5,u.y)*smoothstep(1.,.85,u.y);gl_FragColor=vec4(vec3(.62,.8,1.)*a*o*.85,1.);}' })); strepen.frustumCulled = false;

  // --- af en toe een vallende ster ---
  const komeet = voeg(new THREE.PlaneGeometry(1, 1).translate(-.5, 0, 0), new THREE.ShaderMaterial({ uniforms: { o: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float o;void main(){float d=abs(u.y-.5)*2.;float a=pow(u.x,3.)*smoothstep(u.x*.9+.1,0.,d);a+=smoothstep(.06,0.,length((u-vec2(.985,.5))*vec2(6.,.5)))*2.;gl_FragColor=vec4(vec3(.7,.88,1.4)*a*o,1.);}' })); komeet.scale.set(90, 2.2, 1);

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), p3 = V(), s3 = V(), kijk = V(); let dv = 9, weg = 0, kr = .35, staand = 0;
  return {
    scene, camera, donker: true, gloed: .42, drempel: .95, vignet: .5, diepte: .08, warm: .35, opzij: .1, omlaag: .1,
    status(p) { const s = p * REIS; const v = PLANETEN.find((q, i) => i && s < q.d - 8); return p <= 0 ? 'Vertrek: Aarde' : p >= 1 ? '' : `Volgende: ${v ? v.naam : 'Neptunus'}`; },
    maat(a) { staand = a < 1 ? 1 : 0; camera.fov = staand ? 62 : 46; raket.scale.setScalar(staand ? .72 : .8); dv = staand ? 10.5 : 9; },
    zet(p, t, klaar, dt = .016) {
      U.uT.value = t; const s = p * REIS, vaart = p > 0 && !klaar ? 1 : 0; kr += ((vaart ? 1 : klaar ? .12 : .3) - kr) * Math.min(1, dt * 1.6); vlamU.kr.value = kr; vuurlicht.intensity = 6 * kr * (1 + .12 * Math.sin(t * 31)); stofU.sn.value = kr; weg += dt * (2 + 46 * kr); stofU.weg.value = weg;
      planeten.forEach((q, i) => { q.g.position.set(q.x * (staand ? .55 : 1), q.y, -(q.d - s)); q.g.visible = q.d - s > -q.r - 14; q.g.scale.setScalar(q.r * Math.max(.001, smooth(640, 270, q.d - s))); q.u.draai.value = t * (q.soort === 2 ? .025 : .012) + i * 1.7; });
      const zicht = s > 140 && s < 520; gordel.visible = zicht; if (zicht) { gd.forEach((g, i) => { m4.compose(p3.set(g.x, g.y, -(g.d - s)), q4.setFromEuler(eu.set(g.a + t * g.w, g.b + t * g.w * .7, 0)), s3.setScalar(g.d - s < -6 ? 0 : g.s)); gordel.setMatrixAt(i, m4); }); gordel.instanceMatrix.needsUpdate = true; }
      raket.position.set(Math.sin(t * .37) * .22 + (staand ? -1.5 : .1), Math.sin(t * .53) * .16 + (staand ? .1 : .35), 0); raket.rotation.set(Math.sin(t * .53 + .6) * .03 + .13, Math.sin(t * .31) * .035 + .42, Math.sin(t * .23) * .14);
      gloed.scale.setScalar((3 + 2.6 * kr) * (1 + .03 * Math.sin(t * 29))); gloed.material.opacity = .12 + .26 * kr;
      const k = (t % 17) / 1.5; komeet.visible = k < 1; if (k < 1) { const z = Math.floor(t / 17) % 2; komeet.position.set(lerp(-260, 120, k) + z * 90, lerp(190, 80, k), -420); komeet.rotation.z = -.28; komeet.material.uniforms.o.value = Math.sin(k * 3.14) * .9; }
      camera.position.set(-4.1 + Math.sin(t * .13) * .3, 2.25 + Math.sin(t * .19) * .14, dv - 1.2); camera.lookAt(kijk.set(.5, .9, -9));
    },
  };
}
