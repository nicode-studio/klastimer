// 6e leerjaar. Geïllustreerde ruimtereis: een raket vliegt van Neptunus langs alle planeten naar huis en landt op aarde.
import * as THREE from 'three';
import { V, C, RUIS, rng, clamp, lerp, smooth, noise, fbm, verf, voegSamen } from '../kern/hulp.js';
import { bakSchaduw, gras, grond, kruinen, lucht, maakLicht, tekening, trossen, dennentros, veldU } from '../kern/natuur.js';
import { bloem, bol, cil, huisje, kind, poppetje, schaap } from '../kern/decor.js';
import { confetti } from '../kern/feest.js';

// d = afstand op de route, x/y = ligging naast de route, r = straal,
// ruim = kleinste afstand tot de raket, zodat niets ooit door of voor de raket schuift, k = van donker naar licht
const PLANETEN = [
  { naam: 'Neptunus', weetje: 'De verste planeet van de zon', d: 78, x: -27, y: 3, r: 17, soort: 2, k: ['#2446b8', '#3f78e6', '#7db8ff', '#1f3796'], lucht: '#7fb4ff', kantel: .45, banden: 7, vlek: 2 },
  { naam: 'Uranus', weetje: 'Draait op zijn zij rond de zon', d: 215, x: 34, y: 10, r: 14, soort: 2, k: ['#58bcc4', '#86dcd8', '#c6f5ea', '#6bcbd0'], lucht: '#a8fff0', kantel: 1.45, banden: 5, ring: 2 },
  { naam: 'Saturnus', weetje: 'De ringen zijn van ijs en steen', d: 370, x: -46, y: 11, r: 21, soort: 2, k: ['#dc9a4c', '#f3c572', '#ffe7ac', '#e8ab63'], lucht: '#ffdf9a', kantel: .4, banden: 9, ring: 1 },
  { naam: 'Jupiter', weetje: 'De grootste planeet', d: 545, x: 60, y: 12, r: 37, soort: 2, k: ['#b8603f', '#ea9f68', '#ffe6c2', '#cf7550'], lucht: '#ffc79a', kantel: .14, banden: 12, vlek: 1 },
  { naam: 'Mars', weetje: 'Rood door roest', d: 885, x: -31, y: 7, r: 14, soort: 1, k: ['#c04a35', '#e8764a', '#ffa56c', '#ffd2a3'], lucht: '#ff9f70', kantel: .4, kap: 1 },
  { naam: 'de maan', weetje: 'Draait rond de aarde', d: 965, x: 25, y: 9, r: 9, soort: 1, k: ['#8f8db4', '#b9b7d2', '#dcdae8', '#f7f4f4'], lucht: '#b9b8ff', kantel: 0 },
  { naam: 'Aarde', weetje: 'Bijna thuis', d: 1105, x: -12, y: 7, r: 30, soort: 0, k: ['#1b6fc0', '#37b4d8', '#58b04c', '#f0d78e'], lucht: '#8fdcff', kantel: .4 },
];
const REIS = 1000;
const kleur = k => { const c = C(k); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

export default function maak(r) {
  const ruimte = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, .2, 1600), R = rng(52);
  // Licht dat de raket in de ruimte krijgt; bij de landing neemt het daglicht over.
  const RL = { zon: V(.42, .72, .55).normalize(), zonK: C('#ffeccb'), hemelK: C('#a9a4f5'), grondK: C('#c78fd0') };
  const L = maakLicht({ zon: RL.zon, zonK: '#ffeccb', hemelK: '#a9a4f5', grondK: '#c78fd0', mistD: 0 });
  const T = tekening(L, { rand: .55, wolk: 0 }), TG = tekening(L, { rand: .6, glans: .35, wolk: 0 });
  const voeg = (g, m, x = 0, y = 0, z = 0, ouder = ruimte) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); ouder.add(o); return o; };

  // --- geschilderde nevel: één keer berekend en als hemeldoos bewaard, zodat ook een gsm hem vlot toont ---
  const doos = new THREE.WebGLCubeRenderTarget(innerWidth * (devicePixelRatio || 1) > 1000 ? 2048 : 1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  {
    const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;${RUIS}
      float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
      float g3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);vec2 e=vec2(0.,1.);i+=40.;return mix(mix(mix(hs(i),hs(i+e.yxx),f.x),mix(hs(i+e.xyx),hs(i+e.yyx),f.x),f.y),mix(mix(hs(i+e.xxy),hs(i+e.yxy),f.x),mix(hs(i+e.xyy),hs(i+e.yyy),f.x),f.y),f.z);}
      const mat3 M=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
      float pluk(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*abs(g3(p)*2.-1.);p=M*p*2.05+vec3(3.1,7.3,1.9);a*=.5;}return 1.-s;}
      void main(){vec3 n=normalize(d);n.x=-n.x;float as=n.y*.9-n.x*.36-.1;
        vec3 c=mix(${kleur('#15154a')},${kleur('#2a2272')},smoothstep(-.7,.5,n.y+.3*fbm3(n*2.)));
        // wolkenbanken van achter naar voor, elk met een lichte kop en een donkere voet
        for(int i=0;i<5;i++){float f=float(i);vec3 q=M*n*(1.7+f*.42)+vec3(f*5.3,f*2.1,f*3.7);q+=.35*vec3(g3(q*1.3),g3(q*1.3+5.),g3(q*1.3+9.));
          float h=pluk(q)*.62+g3(q*.8+9.)*.5;float g=pluk(q+vec3(.05,.13,.04))*.62+g3(q*.8+9.+vec3(.04,.1,.03))*.5;
          float band=exp(-pow(as+.26-f*.13,2.)*(5.+f*2.));float v=h+band*.5-1.04-f*.012;float al=smoothstep(0.,.05,v)*(.42+.4*band);
          vec3 a=i==0?${kleur('#33298a')}:i==1?${kleur('#5a2f9e')}:i==2?${kleur('#8d3d9f')}:i==3?${kleur('#3a48b4')}:${kleur('#a94aa8')};
          vec3 b=i==0?${kleur('#4d44b8')}:i==1?${kleur('#8c4cc4')}:i==2?${kleur('#d766a8')}:i==3?${kleur('#5c86dc')}:${kleur('#f58cc0')};
          float li=clamp(.35+(h-g)*2.6+v*1.1,0.,1.);c=mix(c,mix(a,b,smoothstep(.1,.85,li)),al*.72);}
        c*=.62+.12*n3(n*40.);gl_FragColor=vec4(c,1.);}` }));
    s.add(m); new THREE.CubeCamera(.1, 50, doos).update(r, s); m.geometry.dispose(); m.material.dispose();
  }
  ruimte.background = doos.texture;

  // --- sterren: ronde stippen en getekende vierpuntsterren ---
  {
    const P = [], K = [], c = new THREE.Color();
    for (let i = 0; i < 2600; i++) { const u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u), h = Math.pow(R(), 7); P.push(Math.cos(a) * q, u, Math.sin(a) * q); c.set(['#dfe4ff', '#ffffff', '#ffe9b0', '#ffc6de'][R() * 4 | 0]); K.push(c.r, c.g, c.b, h); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 4));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: L.uT, px: { value: 1 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 k;varying vec4 c;uniform float uT,px;void main(){c=k;float f=.86+.14*sin(uT*(.7+k.a)+position.x*90.);vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_PointSize=(k.a>.42?9.+k.a*17.*f:2.4+k.a*8.)*px;}',
      fragmentShader: 'varying vec4 c;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float a=c.a>.42?smoothstep(1.,.86,pow(p.x,.55)+pow(p.y,.55)):smoothstep(1.,.5,length(p))*(.55+c.a);gl_FragColor=vec4(c.rgb*1.1,a);}' }));
    o.onBeforeRender = () => { o.material.uniforms.px.value = r.getPixelRatio() * Math.max(.8, innerHeight / 900); };
    o.frustumCulled = false; o.renderOrder = -5; ruimte.add(o);
  }

  // --- planeten: geschilderde bollen met zachte schaduw en gekleurde rand ---
  const bolG = new THREE.SphereGeometry(1, 128, 80), planeten = PLANETEN.map((p, i) => {
    const g = new THREE.Group(); ruimte.add(g);
    // Elke planeet krijgt licht vanaf de routekant, zodat je bij het passeren de verlichte zijde ziet.
    const u = { uT: L.uT, zon: { value: V(p.x > 0 ? -.5 : .55, .5, .68).normalize() }, k0: { value: C(p.k[0]) }, k1: { value: C(p.k[1]) }, k2: { value: C(p.k[2]) }, k3: { value: C(p.k[3]) }, lk: { value: C(p.lucht) }, draai: { value: 0 }, kantel: { value: p.kantel }, zaad: { value: i * 5.3 }, banden: { value: p.banden || 0 }, vlek: { value: p.vlek || 0 }, kap: { value: p.kap || 0 }, ring: { value: p.ring === 1 ? 1 : 0 } };
    const S = [
      // aarde: ronde continenten met een zandrand en bolle wolken
      `float h=fbm3(q*1.35+vec3(3.4,1.2,7.7))+.05*n3(q*9.);float land=smoothstep(.505,.515,h),strand=smoothstep(.485,.492,h);
       c=mix(k0,k1,smoothstep(.36,.49,h));c=mix(c,k3,strand);c=mix(c,mix(k2,${kleur('#a8cf58')},smoothstep(.35,.65,n3(q*4.+3.))),land);c=mix(c,${kleur('#3f9247')},smoothstep(.6,.62,h+.06*n3(q*14.)));
       c=mix(c,${kleur('#fbfdff')},smoothstep(.83,.845,abs(q.y)+.12*(n3(q*5.)-.5)));
       vec3 wq=q*vec3(2.1,3.3,2.1)+vec3(uT*.006,0.,0.);float w=1.-fbm3(wq+.5*abs(n3(wq*2.)-.5));float ws=1.-fbm3(wq+zon*.13+.5*abs(n3(wq*2.)-.5));
       c*=1.-.35*smoothstep(.62,.68,ws);float wl=smoothstep(.62,.64,w);c=mix(c,mix(${kleur('#b9d8f5')},vec3(1.02),smoothstep(.62,.72,w)),wl);`,
      // rots: ronde kraters met een lichte rand
      `float a=fbm3(q*1.7+zaad);c=mix(k0,k1,smoothstep(.3,.5,a));c=mix(c,k2,smoothstep(.5,.62,a+.08*n3(q*9.)));vec3 kr=krater(q*2.1+zaad)+krater(q*4.3+zaad+7.)*.7;
       c=mix(c,k0*.86,clamp(kr.x,0.,1.)*.62);c=mix(c,k3,clamp(kr.y,0.,1.)*.75);if(kap>.5)c=mix(c,${kleur('#fff6ee')},smoothstep(.87,.885,q.y+.07*n3(q*7.)));`,
      // gasreus: golvende banden met krullen
      `float y=q.y;float w=fbm3(vec3(q.x*1.5,y*5.,q.z*1.5)+zaad+vec3(uT*.008,0.,0.))-.5;float w2=n3(vec3(q.x*5.,y*20.,q.z*5.)+w*5.+zaad)-.5;float b=y*banden+w*1.7+w2*.3;
       float s1=.5+.5*sin(b),s2=.5+.5*sin(b*2.3+1.3+w*2.);c=mix(k0,k1,smoothstep(.18,.34,s1));c=mix(c,k2,smoothstep(.62,.76,s1));c=mix(c,k3,smoothstep(.78,.86,s2)*.5);
       if(vlek>.5){vec2 o=vec2(atan(q.z,q.x)-1.75,y+.3)*vec2(1.,2.1);float t=length(o)+w2*.03;vec3 vk=vlek>1.5?k3*.8:${kleur('#d2432f')};c=mix(c,k2,smoothstep(.4,.36,t));c=mix(c,vk,smoothstep(.32,.29,t));c=mix(c,mix(vk,k1,.45),smoothstep(.03,.0,abs(t-.17+.03*sin(atan(o.y,o.x)*2.)))*.8);}
       if(vlek>1.5)c=mix(c,vec3(1.),smoothstep(.68,.8,n3(vec3(q.x*1.8,y*21.+w*4.,q.z*1.8)+zaad)*.8+w2*.3+.1)*.6);`][p.soort];
    voeg(bolG, new THREE.ShaderMaterial({ uniforms: u,
      vertexShader: 'varying vec3 n,w;void main(){n=normalize(position);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 n,w;uniform vec3 zon,k0,k1,k2,k3,lk;uniform float uT,draai,kantel,zaad,banden,vlek,kap,ring;${RUIS}
        vec3 dr(vec3 p){float c=cos(kantel),s=sin(kantel);p.xy=mat2(c,-s,s,c)*p.xy;c=cos(draai);s=sin(draai);p.xz=mat2(c,-s,s,c)*p.xz;return p;}
        // x = bodem, y = verlichte rand
        vec3 krater(vec3 p){vec3 i=floor(p),f=fract(p),u=vec3(0.);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 o=vec3(a,b,c),z=i+o;if(h31(z)<.5)continue;vec3 m=o+vec3(h31(z+3.),h31(z+7.),h31(z+11.))*.6+.2-f;float R=.2+.24*h31(z+5.),d=length(m)/R;u.x+=smoothstep(1.,.9,d)*(.65+.35*smoothstep(.3,.9,length(m+vec3(.0,R*.35,0.))/R));u.y+=smoothstep(.16,.08,abs(d-1.04))*smoothstep(-.3,.6,dot(normalize(m),vec3(0.,.8,.2)));}return u;}
        void main(){vec3 N=normalize(n),v=normalize(cameraPosition-w),q=dr(N),c=vec3(0.);${S}
        float verfje=n3(q*vec3(14.,26.,14.))*.5+n3(q*vec3(34.,60.,34.))*.5;c*=.9+.2*verfje;
        float s=dot(N,zon)+(verfje-.5)*.09,d=smoothstep(-.12,.3,s)*.72+smoothstep(.3,.85,s)*.28;
        if(ring>.5){float t=-dot(N,normalize(vec3(.24,.93,.28)));d*=1.-.35*smoothstep(.07,.03,abs(t-.13));}
        vec3 l=c*mix(${kleur('#4a3c9c')}*1.05,vec3(1.08,1.04,.98),d);
        float f=pow(1.-max(dot(N,v),0.),2.6);l=mix(l,lk*1.05,f*(.22+.6*d));l+=vec3(1.)*pow(max(dot(N,normalize(zon+v)),0.),26.)*.1;gl_FragColor=vec4(l,1.);}` }), 0, 0, 0, g);
    // zachte gloed rond de rand
    voeg(bolG, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 n,w;void main(){n=normalize(position);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: 'varying vec3 n,w;uniform vec3 zon,lk;void main(){vec3 v=normalize(cameraPosition-w);float f=max(-dot(normalize(n),v),0.);gl_FragColor=vec4(lk*pow(smoothstep(0.,.5,f),2.)*(.08+.24*smoothstep(-.4,.7,dot(normalize(n),zon))),1.);}' }), 0, 0, 0, g).scale.setScalar(1.13);
    if (p.ring) {
      const smal = p.ring === 2, q = voeg(new THREE.RingGeometry(smal ? 1.5 : 1.3, smal ? 1.72 : 2.35, 200, 1), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 o;varying float r;void main(){r=length(position.xy);vec4 p=modelMatrix*vec4(position,1.);o=(p.xyz-modelMatrix[3].xyz)/length(modelMatrix[0].xyz);gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `varying vec3 o;varying float r;uniform vec3 zon;${RUIS}void main(){float t=dot(o,zon),sch=length(o-zon*t),s=t<0.?smoothstep(.97,1.03,sch):1.;float a=1.;vec3 c;
          ${smal ? `c=${kleur('#d8fff6')};a=.55*smoothstep(1.5,1.52,r)*smoothstep(1.72,1.7,r)*(1.-.8*smoothstep(.02,.01,abs(r-1.63)));` : `float b=n2(vec2(r*11.,2.)),b2=n2(vec2(r*31.,5.));c=mix(${kleur('#d98f5a')},${kleur('#ffe9b8')},smoothstep(.3,.7,b));c=mix(c,${kleur('#f0a8a0')},smoothstep(.6,.72,b2)*.6);
          a=smoothstep(1.3,1.33,r)*smoothstep(2.35,2.33,r)*(1.-.92*smoothstep(.035,.025,abs(r-1.98)))*(r<1.5?.6:.96);`}c*=mix(${kleur('#5a4aa8')},vec3(1.05),s);gl_FragColor=vec4(c,a);}` }), 0, 0, 0, g);
      q.rotation.set(...(smal ? [-.25, .82, .2] : [-1.27, .22, 0])); q.renderOrder = 2;
    }
    return { ...p, g, u };
  });

  // --- planetoïdengordel: ronde, geschilderde keien ---
  const N = 170, kei = (() => {
    const g = new THREE.SphereGeometry(1, 40, 28), q = g.attributes.position, z = [[.5, .6, .62, .42], [-.7, .1, .7, .34], [.1, -.65, .75, .3], [.75, -.1, -.65, .4], [-.4, .75, -.5, .36], [-.6, -.5, -.6, .3]].map(([x, y, w, s]) => [V(x, y, w).normalize(), s]), K = [], c = new THREE.Color(), v = V();
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); let f = 1 + .13 * Math.sin(v.x * 2.4 + 1) * Math.cos(v.y * 2.1) + .08 * Math.sin(v.z * 3.4 + v.x * 2), diep = 0, zoom = 0; for (const [m, s] of z) { const d = v.distanceTo(m) / s; diep = Math.max(diep, smooth(1, .7, d)); zoom = Math.max(zoom, smooth(.22, .05, Math.abs(d - 1.06))); } f += zoom * .035 - diep * .11; c.set('#b78fa8').lerp(C('#7d5f94'), diep * .8).lerp(C('#f0c9c0'), zoom * .75); K.push(c.r, c.g, c.b); q.setXYZ(i, v.x * f * 1.25, v.y * f * .88, v.z * f); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g;
  })();
  const gordel = new THREE.InstancedMesh(kei, T, N), gd = Array.from({ length: N }, (_, i) => {
    gordel.setColorAt(i, C(['#ffffff', '#ffe3cf', '#d9d0ff'][i % 3]));
    // Elke kei blijft ruim naast de lijn van camera naar raket, en trekt dus volledig voorbij zonder iets te raken.
    const s = .5 + Math.pow(R(), 3) * 3; let x, y; do { x = -2 + (R() * 2 - 1) * 46; y = 1.4 + (R() * 2 - 1) * 24; } while (Math.hypot(x + 2, y - 1.4) < 12 + s * 2);
    return { x, y, d: 675 + R() * 130, s, a: R() * 6, b: R() * 6, w: R() * .5 };
  });
  gordel.frustumCulled = false; ruimte.add(gordel);

  // --- raket: bol en vrolijk, met de vinnen als poten (voet op y = 0) ---
  const raket = new THREE.Group(), romp = new THREE.Group(); raket.add(romp); ruimte.add(raket);
  const RAAM = -.62; // richting van het grote raam rond de romp
  {
    const prof = new THREE.SplineCurve([[.44, .62], [.64, .86], [.83, 1.45], [.9, 2.15], [.85, 2.85], [.68, 3.5], [.42, 4.05], [.17, 4.42], [.001, 4.55]].map(q => new THREE.Vector2(...q))), straal = y => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; prof.getPoint(m).y < y ? a = m : b = m; } return prof.getPoint(a).x; };
    const pts = prof.getPoints(150); pts[pts.length - 1].x = .0005;
    voeg(verf(new THREE.LatheGeometry(pts, 96), (c, x, y) => c.set(y > 3.42 ? '#ff5f52' : y > 3.3 ? '#ffc94f' : y < 1.02 ? '#3aa7b8' : y < 1.12 ? '#ffc94f' : '#fff3df')), TG, 0, 0, 0, romp);
    const l = [], v = (g, k) => l.push(verf(g, k));
    v(new THREE.TorusGeometry(straal(3.36), .035, 10, 72).rotateX(Math.PI / 2).translate(0, 3.36, 0), '#f0a93a'); v(new THREE.TorusGeometry(straal(1.07), .035, 10, 72).rotateX(Math.PI / 2).translate(0, 1.07, 0), '#f0a93a');
    v(bol(.075, 18, 14).translate(0, 4.6, 0), '#ffc94f');
    v(cil(.36, .5, .34, 40).translate(0, .46, 0), (c, x, y) => c.set(y > .5 ? '#5b5f8c' : '#474a75')); v(new THREE.TorusGeometry(.5, .05, 10, 48).rotateX(Math.PI / 2).translate(0, .3, 0), '#7a7fb0');
    // vier afgeronde vinnen
    const s = new THREE.Shape(); s.moveTo(0, 1.15); s.bezierCurveTo(.42, 1.0, .82, .55, .8, -.62); s.quadraticCurveTo(.78, -.82, .6, -.74); s.bezierCurveTo(.5, -.3, .3, -.12, -.12, -.08); s.closePath();
    for (let i = 0; i < 4; i++) { const g = new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 6, curveSegments: 24 }); g.translate(.62, .82, -.05).rotateY(RAAM - Math.PI / 4 + i * Math.PI / 2); v(g, (c, x, y) => c.set(y < .32 ? '#e0463f' : '#ff5f52')); }
    // ramen: groot rond raam met ruimtereiziger, kleinere erboven en opzij
    const zetPop = (g, zet) => { g.scale(.4, .4, .26).translate(0, -.68, -.02); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.hypot(p.getX(i), p.getY(i)); if (q > .34) p.setXYZ(i, p.getX(i) * .34 / q, p.getY(i) * .34 / q, Math.min(p.getZ(i), .05)); } l.push(zet(g)); };
    const raam = (a, y, q) => { const o = straal(y), g = new THREE.Group(); g.position.set(Math.sin(a) * (o - .02), y, Math.cos(a) * (o - .02)); g.rotation.set(0, a, 0); g.updateMatrix(); const zet = (geo, k) => k ? v(geo.applyMatrix4(g.matrix), k) : geo.applyMatrix4(g.matrix); zet(new THREE.TorusGeometry(q, q * .2, 14, 44), '#ffc94f'); for (let i = 0; i < 8; i++) zet(bol(q * .07, 8, 6).translate(Math.cos(i * .785) * q, Math.sin(i * .785) * q, q * .2), '#d9912c'); zet(new THREE.CircleGeometry(q, 40).translate(0, 0, .012), (c, x, y2) => c.set('#1f5f8f').lerp(C('#6fd0e8'), smooth(y - q, y + q, y2))); return zet; };
    const zet = raam(RAAM, 2.32, .36);
    { const g = voegSamen(poppetje({ haar: 'kort', haarK: '#7a4a2c', trui: '#ff8a4a', benen: false, armen: false })); zetPop(g, zet); }
    raam(RAAM + Math.PI, 2.32, .3); raam(RAAM + 1.55, 2.5, .2); raam(RAAM - 1.55, 2.5, .2);
    voeg(voegSamen(l), TG, 0, 0, 0, romp);
    voeg(new THREE.CircleGeometry(.36, 40).scale(.94, .94, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=length(u);float a=smoothstep(.12,.05,abs(length(u-vec2(.12,-.12))-.86))*smoothstep(.1,.5,-u.x+u.y*.6)*.75;a+=smoothstep(.7,1.,d)*.18;gl_FragColor=vec4(1.,1.,1.,a);}' }), Math.sin(RAAM) * (straal(2.32) + .13), 2.32, Math.cos(RAAM) * (straal(2.32) + .13), romp).rotation.y = RAAM;
  }
  // getekende vlam in drie lagen, van koraal naar roomwit
  const vlamU = { uT: L.uT, kr: { value: .4 } }, vlammen = [['#ff6a4a', .5, 2.5, .86], ['#ffb13d', .37, 1.85, .95], ['#fff2c0', .23, 1.15, 1]].map(([k, b, h, a], i) => {
    const pr = Array.from({ length: 40 }, (_, j) => { const f = j / 39; return new THREE.Vector2(Math.max(.0005, b * Math.pow(Math.sin(Math.PI * Math.min(1, f * .8 + .2)), .8) * (1 - f * .25)), -f * h); }), o = voeg(new THREE.LatheGeometry(pr, 40), new THREE.ShaderMaterial({ uniforms: { ...vlamU, k: { value: C(k).multiplyScalar(1.12) }, a: { value: a } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'uniform float uT,kr;varying float y;void main(){vec3 p=position;y=uv.y;float g=max(0.,-p.y);p.x+=sin(g*3.4-uT*13.)*.07*g;p.z+=cos(g*3.-uT*11.)*.07*g;p.xz*=1.+.09*sin(g*7.-uT*21.);p.y*=kr*(1.+.07*sin(uT*17.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 k;uniform float a;varying float y;void main(){gl_FragColor=vec4(k,a);}' }), 0, .34, 0, romp); o.renderOrder = 4 + i; return o;
  });

  // --- rookpluimpjes: in de ruimte een staart van sterrenstof, bij de landing een stofwolk ---
  const PN = 46, pluim = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 4), tekening(L, { kleur: '#ffffff', rand: .5, wolk: 0 }), PN), pd = Array.from({ length: PN }, (_, i) => ({ a: R() * 6.283, q: R(), s: .5 + R() * .7, i })); const pluimKleur = k => { for (let i = 0; i < PN; i++) pluim.setColorAt(i, C(k[i % k.length])); pluim.instanceColor.needsUpdate = true; }; pluimKleur(['#ffd9e8', '#d9ccff', '#ffe9cf']); pluim.frustumCulled = false; ruimte.add(pluim);

  // --- strepen sterrenstof die de snelheid voelbaar maken ---
  const SN = 120, stof = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); stof.instanceCount = SN; { const a = new Float32Array(SN * 4); for (let i = 0; i < SN; i++) { const h = R() * 6.283, q = 5.5 + Math.pow(R(), .7) * 32; a.set([Math.cos(h) * q, Math.sin(h) * q, R() * 160, R()], i * 4); } stof.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); }
  const stofU = { sn: { value: 1 }, weg: { value: 0 } }; voeg(stof, new THREE.ShaderMaterial({ uniforms: stofU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 a;varying vec2 u;varying float o,k;uniform float weg,sn;void main(){u=uv;k=a.w;float z=mod(a.z+weg,160.)-145.;vec3 c=vec3(a.xy,z);vec3 zij=normalize(cross(vec3(0.,0.,1.),c-cameraPosition));vec3 p=c+zij*position.x*.085+vec3(0.,0.,position.y*(.3+3.2*sn));o=smoothstep(-145.,-90.,z)*smoothstep(8.,-6.,z)*(.3+.5*a.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'varying vec2 u;varying float o,k;void main(){float a=smoothstep(.5,.3,abs(u.x-.5))*smoothstep(0.,.6,u.y)*smoothstep(1.,.97,u.y);gl_FragColor=vec4(mix(vec3(.75,.82,1.),vec3(1.,.82,.9),step(.5,k)),a*o);}' })).frustumCulled = false;

  // --- thuiskomst: een landingsplaats in een bloemenweide ---
  const LD = { zon: V(-.55, .6, .5).normalize(), zonK: C('#fff0cc'), hemelK: C('#a9c8e8'), grondK: C('#6f8a4a') }, D = maakLicht({ zon: LD.zon, mistD: .009 }), aarde = new THREE.Scene();
  const TD = tekening(D), werpers = [], juichers = [], PZ = 1.05; // hoogte van het platform
  {
    const zet = (g, m, x = 0, y = 0, z = 0, o = aarde) => voeg(g, m, x, y, z, o);
    const h = (x, z) => { const ver = smooth(-14, -90, z), y = (fbm(x * .07 + 3, z * .07) - .5) * lerp(1.1, 9, ver) + ver * 4 + smooth(-95, -150, z) * (8 + 18 * fbm(x * .02, 4)); return lerp(-.02, y, smooth(3.2, 6.5, Math.hypot(x, z))); };
    const veld = veldU({ vlekken: [] }); aarde.add(lucht(D, { dekking: .47 }), grond(D, veld, h));
    aarde.add(gras(D, veld, h, (x, z) => Math.hypot(x, z) > 3.05, { n: 56000, hoog: .36, R: rng(8), plek: q => { const d = Math.pow(q(), 1.5) * 34, z = 9 - d; return [(q() * 2 - 1) * (5 + d * .8), z]; } }));
    // rond platform met een geschilderde ster
    const ster = (x, z) => { const a = Math.atan2(x, -z), q = Math.hypot(x, z), f = Math.abs(((a / 6.28319 * 5 + 5.5) % 1) - .5) * 2; return q < lerp(1.7, .78, f); };
    const blad = new THREE.RingGeometry(0, 2.72, 200, 60).rotateX(-Math.PI / 2);
    const l = [verf(blad.translate(0, PZ + .012, 0), (c, x, y, z) => { const q = Math.hypot(x, z); c.set(q > 2.42 ? (Math.floor((Math.atan2(z, x) + 4) * 12 / 6.28319 * 2) % 2 ? '#ff6f5b' : '#fff3df') : ster(x, z) ? '#ffc94f' : '#8fb7c9').multiplyScalar(.93 + .14 * noise(x * 3, z * 3)); }), verf(cil(2.72, 2.85, .3, 96).translate(0, PZ - .15, 0), '#e9d9bd')];
    for (let i = 0; i < 12; i++) { const a = i * .5236 + .26; l.push(verf(cil(.13, .16, 1.3, 12).translate(Math.cos(a) * 2.5, PZ - .85, Math.sin(a) * 2.5), '#9a6b45')); }
    for (let i = 0; i < 4; i++) l.push(verf(new THREE.BoxGeometry(1.3, .14, .42).translate(0, PZ - .12 - i * .25, 2.95 + i * .36), i % 2 ? '#b98a5c' : '#a97b50'));
    werpers.push(zet(voegSamen(l), TD));
    // bomen, dorp en schapen
    const bomen = [], z = rng(14), pal = [['#3f7d3c', '#93c455'], ['#4a8a45', '#b0d862'], ['#2f6a4c', '#7fb56a']], stam = []; const boom = (x, d, s, den, dicht, blad) => { const y = h(x, d) - .15, [donker, licht] = den ? pal[2] : pal[z() * 2 | 0]; bomen.push({ x, y, z: d, s, donker, licht, dicht, blad, trossen: den ? dennentros(z) : trossen(z, 1.05) }); stam.push([x, y, d, s]); };
    for (const [x, d, s, n] of [[9.5, -7, 2.3, 0], [12.5, -4.5, 2, 1], [-12.5, -9, 2.2, 0], [-15.5, -7, 2.3, 1], [6.4, -12, 1.7, 1]]) boom(x, d, s, n, 110, .29);
    for (let i = 0, k = 0; i < 3000 && k < 130; i++) { const d = -22 - Math.pow(z(), .8) * 75, x = (z() * 2 - 1) * (14 - d * .8); if (noise(x * .06 + 2, d * .06) < .5) continue; boom(x, d, 1.5 + z() * 1.1, z() < .5, 16, .62); k++; }
    const kr = kruinen(D, bomen), o = new THREE.InstancedMesh(verf(cil(.09, .17, 1.7, 8).translate(0, .75, 0), '#8a6244'), TD, stam.length), m = new THREE.Matrix4(); stam.forEach(([x, y, d, s], i) => o.setMatrixAt(i, m.makeScale(s, s, s).setPosition(x, y, d))); o.frustumCulled = false; aarde.add(kr, o); werpers.push(kr, o);
    for (const [x, d, s, q, k] of [[-7.4, -14, 1.35, .5, '#e2735b'], [-2.4, -18, 1.35, .1, '#e8a24a'], [11, -17, 1.4, -.5, '#d9665f']]) { const w = zet(huisje(k, undefined, x | 0), TD, x, h(x, d) - .1, d); w.scale.setScalar(s); w.rotation.y = q; werpers.push(w); }
    const [lijf, kop] = schaap(); for (const [x, d, q] of [[-6.6, -3, -.4], [-7.6, -1.2, -.2], [5.2, -3.4, 3.4]]) { const g = new THREE.Group(); g.position.set(x, h(x, d), d); g.rotation.y = q; aarde.add(g); zet(lijf, TD, 0, 0, 0, g); zet(kop, TD, .46, .72, 0, g); werpers.push(g); }
    const M = tekening(D, { buig: .1, dubbel: true }), q4 = new THREE.Quaternion(), eu = new THREE.Euler();
    [['#ffffff', '#ffc53d', 1], ['#ff8fa3', '#fff1b8', 9], ['#ffd34e', '#f09a2e', 17], ['#8fa8f5', '#fff1b8', 25]].forEach(([k, hart, zaad]) => { const p = []; for (let i = 0; i < 2600 && p.length < 120; i++) { const d = Math.pow(z(), 1.3) * 16, y = 7.5 - d, x = (z() * 2 - 1) * (4 + d * .8); if (Math.hypot(x, y) > 3.6 && noise(x * .5 + zaad, y * .5) > .62) p.push([x, y]); } const f = new THREE.InstancedMesh(bloem(k, hart), M, p.length); p.forEach(([x, y], i) => f.setMatrixAt(i, m.compose(V(x, h(x, y) + .02, y), q4.setFromEuler(eu.set(.25 + z() * .3, z() * 6, 0)), V(1, 1, 1).multiplyScalar(.85 + z() * .65)))); f.frustumCulled = false; aarde.add(f); });
    // drie kinderen wachten op de raket en juichen zodra ze landt
    for (const [x, d, q, o] of [[-3.6, .9, .75, { haar: 'staart', haarK: '#5a3324', trui: '#45a8b0', huid: '#d99a6c' }], [-5, .1, .95, { haar: 'krul', haarK: '#2f2428', trui: '#ffc247', huid: '#a86a45' }], [3.9, .3, -.8, { haar: 'kort', haarK: '#d9913f', trui: '#b79bff' }]]) { const g = kind(TD, o); g.position.set(x, h(x, d), d); g.rotation.y = q; g.y0 = g.position.y; g.scale.setScalar(.62); aarde.add(g); juichers.push(g); werpers.push(g); }
    // slinger met vlaggetjes tussen twee palen
    const s = [], A = V(-4.6, 3.5, -2.6), B = V(4.6, 3.5, -2.6), zak = f => A.clone().lerp(B, f).add(V(0, -1.1 * 4 * f * (1 - f) * .75, 0)); for (const p of [A, B]) { s.push(verf(cil(.07, .1, p.y + .8, 12).translate(p.x, (p.y - .6) / 2, p.z), '#b98a5c')); s.push(verf(bol(.13, 14, 10).translate(p.x, p.y + .1, p.z), '#ffc94f')); }
    s.push(verf(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => zak(i / 12))), 60, .018, 6), '#fff3df')); for (let i = 0; i < 17; i++) { const p = zak((i + .5) / 17), t = new THREE.Shape([new THREE.Vector2(-.19, 0), new THREE.Vector2(.19, 0), new THREE.Vector2(0, -.44)]); s.push(verf(new THREE.ShapeGeometry(t).translate(p.x, p.y, p.z), ['#ff6f5b', '#ffc94f', '#45a8b0', '#fff3df'][i % 4])); }
    werpers.push(zet(voegSamen(s), tekening(D, { dubbel: true })));
    aarde.updateMatrixWorld(true); bakSchaduw(r, aarde, D, werpers, { midden: V(0, 0, -6), straal: 24 });
  }
  const vlek = voeg(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float a;void main(){gl_FragColor=vec4(.05,.12,.22,a*smoothstep(1.,.25,length(u)));}' }), .3, PZ + .03, -.25, aarde);
  const feest = confetti(['#ff6f5b', '#ffffff', '#ffc94f', '#45a8b0', '#b79bff'], { n: 280, bron: [[-3.2, 1.2, 1], [3.2, 1.2, 1]], kracht: 8 }); aarde.add(feest);

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), p3 = V(), s3 = V(), kijk = V(), et = V();
  const DUIK = 2.5, LAND = 7.4; // seconden na het einde: door de wolken, wielen aan de grond
  let dv = 9, weg = 0, kr = .35, staand = 0, e = 0, thuis = false, flits = 0, s0 = 0;
  const wissel = naar => { thuis = naar; const d = naar ? LD : RL, s = naar ? aarde : ruimte; L.zon.value.copy(d.zon); for (const k of ['zonK', 'hemelK', 'grondK']) L[k].value.copy(d[k]); pluimKleur(naar ? ['#fffaf0', '#fff1dc'] : ['#ffd9e8', '#d9ccff', '#ffe9cf']); s.add(raket, pluim); };

  return {
    get scene() { return thuis ? aarde : ruimte; }, camera, wit: 0,
    get gloed() { return thuis ? .16 : .3; }, get drempel() { return thuis ? 1.02 : .92; }, vignet: .24, diepte: .14, warm: .3, opzij: .1, omlaag: .08,
    get scherpte() { return thuis ? { op: 10.5, voor: 6, achter: 40, marge: 5, straal: .007 } : null; },
    status(p) { const s = p * REIS, v = PLANETEN.find((q, i) => i && s < q.d - 10); return p <= 0 ? 'Vertrek: Neptunus' : `Volgende: ${v ? v.naam : 'Aarde'}`; },
    // Naam van de planeet die nu het best in beeld is, met de plek op het scherm.
    etiket() {
      if (thuis || e > .8) return null;
      let best = null, bz = 1e9;
      for (const q of planeten) { const u = q.d - s0; if (u > -6 && u < 165 && u < bz) { bz = u; best = q; } }
      if (!best) return null;
      et.copy(best.g.position); et.y += best.g.scale.x * (staand ? (best.ring === 2 ? 1.75 : 1.2) : best.ring === 1 ? -1.12 : -1.16); et.project(camera);
      return { naam: best.naam[0].toUpperCase() + best.naam.slice(1), weetje: best.weetje, x: (et.x + 1) / 2, y: (1 - et.y) / 2 - (staand ? .062 : 0), o: smooth(-6, 8, bz) * smooth(165, 140, bz) };
    },
    maat(a) { staand = a < 1 ? 1 : 0; dv = staand ? 11.5 : 9; },
    zet(p, t, klaar, dt = .016) {
      if (!klaar && thuis) { flits = 1; wissel(false); }
      e = klaar ? e + dt : 0; flits = Math.max(0, flits - dt * 1.1); if (e >= DUIK && !thuis) wissel(true);
      this.wit = Math.max(smooth(DUIK - 1, DUIK - .1, e) * smooth(DUIK + 1.3, DUIK + .1, e), smooth(0, 1, flits));
      L.uT.value = D.uT.value = t; camera.fov = thuis ? (staand ? 58 : 40) : staand ? 62 : 46; camera.updateProjectionMatrix();
      if (thuis) return this.landing(t);
      const duik = smooth(.2, DUIK, e), s = p * REIS + duik * duik * 50, vaart = p > 0 ? 1 : 0; s0 = s; kr += ((vaart ? 1 + duik * .6 : .42) - kr) * Math.min(1, dt * 1.6); vlamU.kr.value = kr; stofU.sn.value = kr; weg += dt * (2 + 40 * kr); stofU.weg.value = weg;
      planeten.forEach((q, i) => {
        const u = q.d - s, thuisreis = q.soort === 0, voorbij = thuisreis ? 0 : (Math.sqrt(u * u + 1600) - u) / 2, ruim = thuisreis ? 0 : q.r * (q.ring === 1 ? 3.6 : 2.1) + 16;
        // Tot bij de raket komt een planeet dichterbij; daarna schuift ze opzij het beeld uit, altijd achter de raket.
        const z = u + voorbij + ruim, x = (q.x * (1 + Math.max(0, u) / 420) + Math.sign(q.x) * voorbij * 1.7) * (staand ? .42 : 1) + (staand ? z * .2 : 0); // op een gsm schuift alles naar het midden
        q.g.position.set(thuisreis ? x * (1 - .8 * duik) : x, q.y * (thuisreis ? 1 - .7 * duik : 1), -z); q.g.visible = u > -230 && u < 640;
        q.g.scale.setScalar(q.r * (staand ? .85 : 1) * Math.max(.001, smooth(640, 130, u))); q.u.draai.value = t * (q.soort === 2 ? .03 : .018) + i * 1.7;
      });
      const zicht = s > 470 && s < 830; gordel.visible = zicht; if (zicht) { gd.forEach((g, i) => { const z = g.d - s; m4.compose(p3.set(g.x, g.y, -z), q4.setFromEuler(eu.set(g.a + t * g.w, g.b + t * g.w * .7, 0)), s3.setScalar(z < -16 ? .0001 : g.s * Math.max(.0001, smooth(210, 90, z)))); gordel.setMatrixAt(i, m4); }); gordel.instanceMatrix.needsUpdate = true; }
      const sch = staand ? .66 : .74, hx = (staand ? -1.1 : .2) - duik * .5, hy = (staand ? .1 : .5) + duik * .6;
      raket.position.set(hx + Math.sin(t * .37) * .2, hy + Math.sin(t * .53) * .16, -duik * duik * 16); raket.scale.setScalar(sch); raket.rotation.set(Math.sin(t * .53 + .6) * .04 + .2, Math.sin(t * .31) * .05 + lerp(.72, .3, duik), Math.sin(t * .23) * .12, 'YXZ');
      romp.rotation.x = -Math.PI / 2; romp.position.set(0, 0, 2.2);
      raket.updateMatrixWorld(); for (const o of pd) { const f = ((o.i / PN + t * .16) % 1), b = Math.max(.0001, .36 * Math.sin(Math.pow(f, .8) * Math.PI) * o.s * Math.min(1, kr)); p3.set(Math.cos(o.a) * (.1 + f * .75) * o.q, -1.1 - f * 7.5 * Math.min(1.1, kr), Math.sin(o.a) * (.1 + f * .75) * o.q).applyMatrix4(romp.matrixWorld); pluim.setMatrixAt(o.i, m4.makeScale(b, b, b).setPosition(p3)); } pluim.instanceMatrix.needsUpdate = true;
      camera.position.set(-4.3 + Math.sin(t * .13) * .3, 2.3 + Math.sin(t * .19) * .14, dv - 1.2); camera.lookAt(kijk.set(.5, .9, -9));
    },
    landing(t) {
      const f = clamp((e - DUIK) / (LAND - DUIK)), hoog = Math.pow(1 - f, 2.2) * 15, na = e - LAND, veer = na > 0 ? Math.exp(-na * 3.4) * Math.sin(na * 12) : 0, sch = .92;
      raket.position.set(Math.sin(t * 1.1) * .22 * (1 - f), PZ + hoog - Math.max(0, veer) * .05, 0); raket.scale.set(sch * (1 + veer * .05), sch * (1 - veer * .08), sch * (1 + veer * .05)); raket.rotation.set(0, -RAAM + .14 + (1 - f) * .9, Math.sin(t * 1.3) * .05 * (1 - f)); romp.rotation.x = 0; romp.position.set(0, 0, 0);
      vlamU.kr.value = Math.max(.001, na > 0 ? .5 * smooth(.35, 0, na) : lerp(1.1, .5, f)); vlammen.forEach(v => { v.visible = na < .35; });
      vlek.material.uniforms.a.value = .5 * smooth(9, 0, hoog); vlek.scale.setScalar(1.15 + hoog * .13);
      // stofwolk die over het platform uitrolt
      for (const o of pd) { const start = LAND - 1.1 + o.q * .55, u = clamp((e - start) / 1.5), q = 1 - Math.pow(1 - u, 2.4), b = Math.sin(Math.min(1, u * 1.02) * Math.PI) * .42 * o.s; pluim.setMatrixAt(o.i, m4.makeScale(b, b * .85, b).setPosition(Math.cos(o.a) * (.7 + q * 1.9), PZ + .08 + q * o.s * .3, Math.sin(o.a) * (.7 + q * 1.8))); } pluim.instanceMatrix.needsUpdate = true;
      feest.zet(na - .5); juichers.forEach((g, i) => { const blij = smooth(-1.5, .4, na) * smooth(9, 6, na), hop = Math.abs(Math.sin(t * 4.2 + i * 1.3)); g.position.y = g.y0 + hop * .3 * blij; g.zwaai(lerp(.25, 1, Math.max(blij, smooth(.3, 1, Math.sin(t * .5 + i * 2)) * .6)), t + i); });
      const rust = smooth(DUIK, LAND, e); camera.position.set(Math.sin(t * .1) * .3, lerp(4.2, 2.9, rust), staand ? 14 : 11.8); camera.lookAt(kijk.set(0, lerp(6.6, 3, rust) + (staand ? .4 : 0), 0));
    },
  };
}
