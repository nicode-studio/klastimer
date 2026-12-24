// 2e graad. Reisaffiche: een luchtballon stijgt van het meer tot de top, terwijl de dag voorbijtrekt.
import * as THREE from 'three';
import { V, C, RUIS, rng, clamp, lerp, smooth, noise, fbm, verf, voegSamen } from '../kern/hulp.js';

// Kleuren van de dag: ochtendmist, heldere middag, gouden avond.
const DAG = [
  { boven: '#3f7fa8', midden: '#a8cfd0', horizon: '#ffd9b0', zon: '#fff0cf', ver: '#b9c9cd', dicht: '#1f4a55', lichtk: '#ffd2a0', schaduw: '#5b7f95' },
  { boven: '#1f7fc4', midden: '#6fc0e4', horizon: '#e2f3ea', zon: '#fffbe6', ver: '#a9d4e2', dicht: '#1c5450', lichtk: '#fff0cc', schaduw: '#4d86a8' },
  { boven: '#3b3f86', midden: '#d9698a', horizon: '#ffb765', zon: '#ffe39a', ver: '#f09a78', dicht: '#2d2750', lichtk: '#ffb26b', schaduw: '#7a4a80' },
];
const SLEUTELS = Object.keys(DAG[0]), PAL = DAG.map(d => Object.fromEntries(SLEUTELS.map(k => [k, C(d[k])])));

export default function maak() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .3, 900), R = rng(31);
  const U = { uT: { value: 0 }, zonP: { value: V(-.34, .16, -1).normalize() } };
  for (const k of SLEUTELS) U[k] = { value: PAL[0][k].clone() };
  const KOP = `uniform float uT;uniform vec3 zonP,${SLEUTELS.join(',')};${RUIS}
    // hoekige ruis: rechte lijnstukken zoals in een zeefdruk
    float l1(float x,float z){float i=floor(x);return mix(h21(vec2(i,z)),h21(vec2(i+1.,z)),fract(x));}
    float lf(float x,float z){return l1(x,z)*.6+l1(x*2.7,z+3.)*.28+l1(x*6.1,z+7.)*.12-.5;}`;
  const HEMEL = `vec3 hemel(vec3 d){float y=max(d.y,0.);vec3 c=mix(horizon,midden,smoothstep(0.,.2,y));c=mix(c,boven,smoothstep(.12,.6,y));float s=max(dot(d,zonP),0.);
    c=mix(c,zon,pow(s,18.)*.35+pow(s,90.)*.3);return c;}`;
  const voeg = (g, m, x = 0, y = 0, z = 0, ouder = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); ouder.add(o); return o; };

  // --- lucht met zon en langgerekte affichewolken ---
  const koepel = voeg(new THREE.SphereGeometry(600, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 r;void main(){r=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `${KOP}${HEMEL}varying vec3 r;
      float sl(vec2 p,float b){return fbm2(p*vec2(1.,3.4)+vec2(uT*.01,0.))+.3*n2(p*vec2(.5,1.2)+vec2(uT*.006,4.))-b;}
      void main(){vec3 d=normalize(r);vec3 c=hemel(d);float s=dot(d,zonP);
      c=mix(c,zon*1.5,smoothstep(.9982,.9986,s));
      vec2 p=vec2(atan(d.x,-d.z)*2.6,d.y*2.6);
      for(int i=0;i<2;i++){float k=float(i);vec2 q=p*(1.+k*.6)+vec2(k*7.3,k*3.);float b=.64+.55*smoothstep(.25,1.5,d.y*2.6)-.06*k;float f=sl(q,b),g=sl(q+vec2(-.06,.09),b);
        float a=smoothstep(0.,.025,f)*smoothstep(.01,.08,d.y);float li=smoothstep(-.02,.07,f-g);vec3 w=mix(mix(midden,schaduw,.35),mix(vec3(1.),lichtk,.45),.35+.65*li);c=mix(c,w,a*(.85-.25*k));}
      gl_FragColor=vec4(c,1.);}` }));
  koepel.frustumCulled = false; koepel.renderOrder = -10;

  // --- bergketens: elke piek heeft een lichtkant, een schaduwkant en sneeuw ---
  const keten = (z, breed, y0, pieken, nevel, sneeuw, zaad, fijn = 1, waas = .8, hol = 1) => {
    const n = 14, pk = Array.from({ length: n }, (_, i) => new THREE.Vector4(...(pieken[i] || [0, -999, 1, 0])));
    const m = voeg(new THREE.PlaneGeometry(breed * 2, 130), new THREE.ShaderMaterial({
      uniforms: { ...U, pk: { value: pk }, nevel: { value: nevel }, sn: { value: sneeuw }, y0: { value: y0 }, zaad: { value: zaad }, fijn: { value: fijn }, waas: { value: waas }, hol: { value: hol } }, transparent: true,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `${KOP}varying vec3 w;uniform vec4 pk[${n}];uniform float nevel,sn,y0,zaad,fijn,waas,hol;
        float zig(float x,float s){return abs(fract(x*s)-.5)*2.;}
        void main(){vec2 p=w.xy;float best=-1e3,x0=0.,ph=0.,sc=1.;float ruw=lf(p.x*fijn*.3,zaad);
        for(int i=0;i<${n};i++){vec4 k=pk[i];float dx=p.x-k.x;float t=k.y-pow(abs(dx),hol)*k.z*(dx<0.?1.:k.w)+lf(p.x*fijn*.42+k.x,zaad)*4.2*smoothstep(0.,2.5,abs(dx)*fijn)/fijn*k.z;if(i==0||t>p.y||(best<p.y&&t>best)){best=t;x0=k.x;ph=k.y;sc=k.z;}}
        float d=best-p.y,aa=fwidth(p.y);float al=smoothstep(0.,aa*1.6,d);if(al<.01)discard;
        float af=ph-p.y;float rug=x0+lf(p.y*.3*fijn+zaad*3.,x0)*min(af,12./fijn)*1.1/sc;
        float kant=smoothstep(-.06,.06,p.x-rug);
        // zijribben
        float zij=p.x<rug?1.:-1.;
        // rotsvlakken: scheve driehoeken die met de helling meelopen, elk met een eigen tint
        vec2 fq=vec2((p.x-x0)*zij*.62*sc+p.y*.52,p.y*.4-(p.x-x0)*zij*.16)*fijn*.62+vec2(lf(p.y*fijn*.5,zaad+zij),lf(p.x*fijn*.5,zaad))*.9;vec2 fi=floor(fq),ff=fract(fq);float vlak=h21(fi+(ff.x+ff.y>1.?vec2(17.3,5.1):vec2(0.))+x0);
        float rib=smoothstep(.8,2.5,af*fijn)*(vlak>.72?1.:vlak>.4?.42:0.);
        float sch=clamp(kant+(kant>.5?-rib*.3:rib*.4),0.,1.);
        float grein=(n2(p*fijn*vec2(3.,9.))-.5)*.05;vec3 rots=(1.+grein)*mix(mix(ver,lichtk,.38)*.95,mix(schaduw,dicht,.28),sch);
        float lijn=sn*(.75+.5*n2(vec2(x0,3.)))*(1.+.62*(zig(p.x+ruw*3.,.17*fijn)-.5)+.3*(zig(p.x+ruw,.43*fijn)-.5));
        float s=smoothstep(.0,.08,lijn-af);vec3 wit=mix(mix(vec3(1.),lichtk,.3)*1.03,mix(vec3(.82,.88,1.),schaduw,.38),sch);
        vec3 c=mix(rots,wit,s);
        float h=clamp((p.y-y0)/16.,0.,1.);c=mix(c,mix(ver,horizon,.45),nevel+(1.-nevel)*pow(1.-h,2.2)*waas);
        gl_FragColor=vec4(c,al);}` }), 0, y0 + 40, z);
    m.renderOrder = z < -20 ? -9 + (200 + z) * .01 : 0; return m;
  };
  keten(-190, 190, 0, [[-92, 34, .62, 1], [-66, 42, .8, .9], [-40, 33, .7, 1.1], [-16, 39, .75, 1], [12, 34, .7, .9], [38, 46, .85, 1], [66, 37, .7, 1], [94, 43, .8, 1], [-122, 40, .7, 1], [122, 36, .7, 1]], .6, 9, 2);
  keten(-128, 150, 0, [[-60, 29, .72, 1], [-37, 36, .95, .85], [-17, 22, .6, 1], [4, 25, .8, .9], [30, 31, .8, 1.1], [55, 39, .95, .9], [80, 28, .7, 1], [-86, 33, .8, 1]], .34, 9, 5);
  keten(-84, 110, 0, [[-46, 23, .75, .9], [-29, 17, .6, 1], [-62, 28, .8, 1], [18, 13, .5, 1], [40, 24, .85, .8], [62, 30, .8, 1], [-12, 10, .45, 1]], .14, 6.5, 8);

  // --- beboste heuvels: vloeiende lijnen met dennen ---
  const den = (zaad, hoog = 1) => { // plat affichedennetje met lichte en donkere helft
    const r = rng(zaad), P = [], K = [], I = [], lagen = 6; let o = 0;
    const drie = (a, b, c, k) => { P.push(...a, 0, ...b, 0, ...c, 0); K.push(k, k, k); I.push(o, o + 1, o + 2); o += 3; };
    drie([-.035, 0], [.035, 0], [0, .5], 0);
    for (let i = 0; i < lagen; i++) { const f = i / lagen, y = .14 + f * .72, w = lerp(.27, .07, f) * (.9 + r() * .25), t = Math.min(1.02, y + .33 - f * .08), d = .035;
      drie([-w, y - d], [-w * .42, y + .012], [0, t], 1); drie([-w * .42, y + .012], [0, y - d * .7], [0, t], 1); drie([0, y - d * .7], [w * .45, y + .012], [0, t], 0); drie([w * .45, y + .012], [w, y - d], [0, t], 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('kant', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g.scale(1, hoog, 1);
  };
  const dennen = [den(1), den(4), den(9)];
  const bosM = nevel => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, nevel: { value: nevel } },
    vertexShader: `uniform float uT;attribute float kant;varying float k,y,r;${RUIS}void main(){k=kant;y=position.y;vec4 b=instanceMatrix*vec4(0.,0.,0.,1.);r=h21(b.xz);vec4 p=instanceMatrix*vec4(position,1.);p.x+=sin(uT*.9+b.x*.6)*.02*position.y*position.y*length(instanceMatrix[1].xyz);gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `${KOP}varying float k,y,r;uniform float nevel;void main(){vec3 d=mix(dicht,schaduw,.1+.16*r);vec3 l=mix(d,lichtk*vec3(.62,.86,.5),.3+.2*r);vec3 c=mix(d*.86,l,k*(.35+.65*y));c=mix(c,mix(ver,horizon,.35),clamp(nevel+(1.-y)*nevel*.7,0.,1.));gl_FragColor=vec4(c,1.);}` });
  const heuvel = (z, breed, f, nevel, n, sMin, sMax, open = () => true) => {
    const N = 160, P = [], I = []; for (let i = 0; i <= N; i++) { const x = lerp(-breed, breed, i / N); P.push(x, f(x), z, x, -14, z); if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(), top = []; for (let i = 0; i < P.length; i += 6) top.push(P[i + 1], P[i + 1]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('top', new THREE.Float32BufferAttribute(top, 1)); g.setIndex(I);
    voeg(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, nevel: { value: nevel } }, vertexShader: 'attribute float top;varying float t;varying vec3 w;void main(){t=top;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `${KOP}varying vec3 w;varying float t;uniform float nevel;void main(){float af=t-w.y;vec3 d=mix(dicht,schaduw,.1);vec3 gr=mix(d,lichtk*vec3(.6,.86,.46),.62);float g1=af+lf(w.x*.22,floor(w.z-.5))*1.4;vec3 c=mix(gr*1.12,gr*.8,smoothstep(0.,.16,g1));c=mix(c,mix(gr,d,.55),smoothstep(.55,.7,g1));c=mix(c,mix(gr,d,.82),smoothstep(1.5,1.7,g1+lf(w.x*.4,5.)*1.2));c=mix(c,d*.82,smoothstep(2.9,3.2,g1+lf(w.x*.3,8.)*1.6));
c=mix(c,mix(ver,horizon,.35),nevel);gl_FragColor=vec4(c,1.);}` }));
    const l = [[], [], []], m = new THREE.Matrix4();
    for (let i = 0; i < n * 3 && l[0].length + l[1].length + l[2].length < n; i++) { const x = (R() * 2 - 1) * breed; if (!open(x)) continue; const s = lerp(sMin, sMax, R() * R()), diep = R(); l[i % 3].push([x, f(x) - .15 * s - diep * sMin * 1.3, z + .1 + diep * 1.4, s]); }
    const M = bosM(nevel); l.forEach((q, i) => { const o = new THREE.InstancedMesh(dennen[i], M, q.length); q.forEach(([x, y, zz, s], j) => o.setMatrixAt(j, m.makeScale(s, s, s).setPosition(x, y, zz))); o.frustumCulled = false; scene.add(o); });
  };
  heuvel(-66, 80, x => 3.2 + 3.4 * noise(x * .05 + 2, 1) + Math.abs(x) * .06, .34, 420, 1.6, 3.2);
  heuvel(-50, 64, x => 1.2 + 3 * noise(x * .07 + 8, 3) + Math.abs(x + 4) * .09, .2, 330, 1.8, 3.8, x => Math.abs(x + 4) > 5 || R() < .3);
  heuvel(-37, 50, x => -.4 + 2.2 * noise(x * .1 + 4, 7) + Math.pow(Math.abs(x + 3) / 12, 2) * 1.1, .09, 230, 2, 4.4, x => Math.abs(x + 3) > 9);

  // --- meer met spiegeling ---
  voeg(new THREE.PlaneGeometry(170, 29, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `${KOP}${HEMEL}varying vec3 w;void main(){vec3 v=normalize(w-cameraPosition);float g=n2(vec2(w.x*.35,w.z*2.6+uT*.25))*.6+n2(vec2(w.x*1.1-uT*.1,w.z*6.))*.4;vec3 r=reflect(v,vec3(0.,1.,0.));r.y+=(g-.5)*.12;r=normalize(r);
      vec3 c=hemel(r)*.92;float berg=smoothstep(.2,.02,r.y+.11*(fbm2(vec2(r.x*9.,1.))-.5));c=mix(c,mix(schaduw,dicht,.35),berg*.62);c=mix(c,mix(vec3(1.),lichtk,.4),smoothstep(.74,.8,g)*.42);
      float pad=exp(-pow((r.x-zonP.x*1.02)*9.,2.));c+=zon*pad*smoothstep(.5,.75,g)*.5;c=mix(c,mix(ver,horizon,.4),smoothstep(-24.,-37.,w.z)*.4);gl_FragColor=vec4(c,1.);}` }), 0, -2.5, -23.5);

  // --- oever, kampeerplek en grote dennen vooraan ---
  heuvel(-9, 26, x => -2.15 + .7 * noise(x * .4 + 3, 2) + Math.pow(Math.max(0, Math.abs(x + .5) - 4.6), 1.35) * .36, 0, 74, 1.9, 4.2, x => Math.abs(x + .5) > 6.2);
  heuvel(-3.6, 14, x => -2.95 + .3 * noise(x * .7 + 9, 2) + Math.pow(Math.max(0, Math.abs(x) - 5), 1.4) * .3, 0, 26, 2.6, 4.6, x => Math.abs(x) > 6.4);

  // --- de top: rotsnaald met hut en vlag, het doel van de reis ---
  const TOP = 17.2, TX = 7.1, TZ = -13;
  const kleurM = o => new THREE.ShaderMaterial({ vertexColors: true, side: THREE.DoubleSide, uniforms: { ...U, eigen: { value: o?.eigen ?? 0 }, wap: { value: o?.wap ?? 0 } },
    vertexShader: 'uniform float uT,wap;varying vec3 n,k,w;void main(){n=normalize(mat3(modelMatrix)*normal);k=color;vec3 q=position;q.z+=sin(uT*4.-q.x*6.)*wap*q.x;vec4 p=modelMatrix*vec4(q,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `${KOP}uniform float eigen;varying vec3 n,k,w;void main(){vec3 m=normalize(n)*(gl_FrontFacing?1.:-1.);float d=dot(m,normalize(vec3(-.75,.5,.42)));float t=smoothstep(-.12,-.06,d)*.5+smoothstep(.42,.48,d)*.5;
      vec3 c=k*mix(mix(schaduw,vec3(1.),.22)*.82,mix(vec3(1.),lichtk,.5)*1.12,t);vec3 v=normalize(cameraPosition-w);c+=lichtk*pow(1.-max(dot(m,v),0.),4.)*.3;c=mix(c,k*1.5,eigen);gl_FragColor=vec4(c,1.);}` });
  {
    keten(TZ, 40, -3, [[TX + 7.5, TOP - 5, .75, 1], [TX + .3, TOP - .45, 1.15, 1], [TX - 3.4, TOP - 11, 1.1, 1], [TX + 3.8, TOP - 11.5, .9, 1]], 0, 3.4, 13, 2.2, .35, 1.6);
    const l = [], v = (g, k, x, y, z) => l.push(verf(g.translate(x, y, z), k)); const s = new THREE.Shape([[-.55, 0], [.55, 0], [.55, .55], [0, 1.2], [-.55, .55]].map(q => new THREE.Vector2(...q)));
    v(new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false }), '#a8623f', 0, 0, -.5); for (const q of [-1, 1]) { const d = new THREE.BoxGeometry(1.02, .09, 1.4); d.rotateZ(-q * .87); v(d, '#ffffff', q * .33, .92, .05); }
    v(new THREE.BoxGeometry(.24, .42, .05), '#5a3326', -.2, .21, .62); v(new THREE.CylinderGeometry(.018, .022, 1.9, 8), '#5a3326', -.95, .95, .3);
    const hut = new THREE.Group(); hut.position.set(TX + .3, TOP - .75, TZ + .5); hut.rotation.y = -.35; voeg(verf(new THREE.SphereGeometry(1, 24, 14).scale(.8, .62, .7), '#ffffff'), kleurM(), TX + .22, TOP - 1.22, TZ + .35); hut.scale.setScalar(.88); scene.add(hut); voeg(voegSamen(l), kleurM(), 0, 0, 0, hut);
    voeg(verf(new THREE.BoxGeometry(.26, .24, .05), '#ffd77a'), kleurM({ eigen: 1 }), .22, .36, .62, hut); voeg(verf(new THREE.PlaneGeometry(.85, .46, 14, 1).translate(.425, 0, 0), '#ef5a42'), kleurM({ wap: .1 }), -.93, 1.63, .3, hut);
  }
  { // tent en kampvuur
    const kamp = new THREE.Group(); kamp.position.set(-4.4, -2.0, -8.7); kamp.scale.setScalar(.8); scene.add(kamp); const l = [], s = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, .7, 0, 0, .9, -.05, 1.15, .6, 0, 0, .9, 1, 0, .5, -.05, 1.15, .6, 1, 0, .5, 1.3, 0, -.9, -.05, 1.15, .6], 3)); s.computeVertexNormals();
    l.push(verf(s, '#f2a13c')); const d = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-.42, 0, .84, .12, 0, .9, -.05, .85, .68], 3)); d.computeVertexNormals(); l.push(verf(d, '#7a3b2c')); voeg(voegSamen(l), kleurM(), 0, 0, 0, kamp);
    for (let i = 0; i < 3; i++) { const b = voeg(verf(new THREE.CylinderGeometry(.05, .05, .6, 7).rotateZ(1.35), '#5a3326'), kleurM(), 1.95, .08, .9, kamp); b.rotation.y = i * 1.05; }
    kamp.vuur = [['#ff8a2a', 1], ['#ffd24a', .6]].map(([k, q], i) => voeg(verf(new THREE.ConeGeometry(.17 * q, .55 * q, 9).translate(0, .28 * q, 0), k), kleurM({ eigen: 1 }), 1.95, .1, .95 + i * .1, kamp)); scene.kamp = kamp;
  }

  // --- zachte wolkenbanken waar de ballon doorheen stijgt ---
  const wolkM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec2 u;flat varying float z;uniform float uT;void main(){u=uv;z=instanceMatrix[3].x*.37+instanceMatrix[3].y;vec4 p=instanceMatrix*vec4(position,1.);p.x=mod(p.x+uT*(.1+.05*fract(z))+46.,92.)-46.;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `${KOP}varying vec2 u;flat varying float z;
      float vorm(vec2 p){float d=-1.;for(int i=0;i<8;i++){float k=float(i),t=k/7.*2.-1.;vec2 c=vec2(t*.72,-.32+.02*h21(vec2(k,z)));float r=(.2+.34*(1.-t*t))*(.72+.5*h21(vec2(k+3.,z)));d=max(d,r-length((p-c)*vec2(1.,.9)));}return min(d,p.y+.42);}
      void main(){vec2 p=(u-.5)*2.;p.x*=1.15;vec2 q=p+(vec2(n2(p*3.+z),n2(p*3.+z+9.))-.5)*.1;float d=vorm(q);float a=smoothstep(0.,.03,d);if(a<.01)discard;float li=smoothstep(-.03,.05,d-vorm(q+vec2(-.1,.13)));
      vec3 c=mix(mix(ver,schaduw,.22),mix(vec3(1.),lichtk,.35)*1.04,.3+.7*(1.-smoothstep(.02,.2,vorm(q+vec2(-.1,.13)))));c=mix(c,mix(ver,horizon,.4),smoothstep(.1,-.42,p.y)*.6);gl_FragColor=vec4(c,a*mix(.96,.0,smoothstep(-.1,-.42,p.y)));}` });
  const zetWolken = (lijst, orde) => { const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), wolkM, lijst.length), m = new THREE.Matrix4(); lijst.sort((a, b) => a[2] - b[2]).forEach(([x, y, z, w], i) => o.setMatrixAt(i, m.makeScale(w, w * .52, 1).setPosition(x, y, z))); o.frustumCulled = false; o.renderOrder = orde; scene.add(o); };
  zetWolken(Array.from({ length: 16 }, (_, i) => [-44 + i * 5.7 + R() * 3, 9.5 + (i * 5 % 8) * 1.5 + R(), -46 + R() * 20, 8 + R() * 9]), 1);
  zetWolken([[-13, 8.2, -7, 6.5], [15, 10.4, -6, 6], [-9, 14.6, -8, 5.2], [33, 6.6, -7, 6], [-31, 12, -7, 6]], 3);

  // --- de ballon ---
  const ballon = new THREE.Group(); scene.add(ballon);
  {
    const p = [[0, 1.62], [.35, 1.58], [.78, 1.36], [1.1, .98], [1.24, .5], [1.2, .05], [1.02, -.42], [.74, -.86], [.46, -1.22], [.3, -1.42]].reverse(), c = new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(48), g = new THREE.LatheGeometry(c, 96), q = g.attributes.position;
    const banen = ['#ef5a42', '#fff3dc', '#f7b53c', '#fff3dc', '#2f8f9d', '#fff3dc'];
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(z, x), b = 1 + .022 * Math.abs(Math.sin(a * 6)); q.setX(i, x * b); q.setZ(i, z * b); } g.computeVertexNormals();
    const n = g.toNonIndexed(); n.computeVertexNormals(); const nn = g.toNonIndexed(), po = nn.attributes.position, K = new Float32Array(po.count * 3), k = new THREE.Color();
    for (let i = 0; i < po.count; i += 3) { let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { x += po.getX(i + j); y += [Math.min, Math.max][0](po.getY(i), po.getY(i + 1), po.getY(i + 2)) / 3; z += po.getZ(i + j); } const s = Math.floor(((Math.atan2(z, x) / 6.28318 + 1) % 1) * 12); k.set(y > .26 && y < .5 ? (s % 2 ? '#24556b' : '#2f6b80') : y < -1.05 ? '#24556b' : banen[s % 6]); for (let j = 0; j < 3; j++) K.set([k.r, k.g, k.b], (i + j) * 3); }
    nn.setAttribute('color', new THREE.BufferAttribute(K, 3)); voeg(nn, kleurM(), 0, 0, 0, ballon);
    const l = [], v = (g, k, x, y, z) => l.push(verf(g.translate(x, y, z), k)); v(new THREE.CylinderGeometry(.27, .22, .32, 20, 1, true), (c, x, y, z) => c.set((Math.floor(y * 22) + Math.floor(Math.atan2(z, x) * 5)) % 2 ? '#b87a43' : '#d49a5c'), 0, -2.1, 0); v(new THREE.TorusGeometry(.275, .035, 8, 28).rotateX(Math.PI / 2), '#8a5230', 0, -1.94, 0); v(new THREE.CircleGeometry(.23, 20).rotateX(Math.PI / 2), '#8a5230', 0, -2.25, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; const t = new THREE.TubeGeometry(new THREE.LineCurve3(V(Math.cos(a) * .3, -1.4, Math.sin(a) * .3), V(Math.cos(a) * .26, -1.94, Math.sin(a) * .26)), 1, .009, 5); v(t, '#5a3326', 0, 0, 0); }
    // twee reizigers
    for (const [x, k, h] of [[-.1, '#2f8f9d', '#5a3326'], [.11, '#ef5a42', '#2c2430']]) { v(new THREE.CapsuleGeometry(.06, .12, 4, 10), k, x, -1.92, .05); v(new THREE.SphereGeometry(.062, 14, 10), '#f2c39b', x, -1.76, .05); v(new THREE.SphereGeometry(.068, 14, 8, 0, 6.3, 0, 1.5), h, x, -1.75, .04); }
    voeg(voegSamen(l), kleurM(), 0, 0, 0, ballon);
    ballon.vlam = voeg(verf(new THREE.ConeGeometry(.07, .4, 10).translate(0, .2, 0), '#ffcf5a'), kleurM({ eigen: 1 }), 0, -1.62, 0, ballon);
    ballon.scale.setScalar(1.12);
  }
  // --- vogels ---
  const vogelG = new THREE.BufferGeometry(); vogelG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .05, 0, 0, -.05, .28, .05, 0, .28, .05, 0, 0, 0, -.05, .56, 0, -.03], 3)); vogelG.computeVertexNormals();
  const vM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${KOP}void main(){gl_FragColor=vec4(mix(dicht,schaduw,.25),1.);}` });
  const vogels = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(); g.v = [1, -1].map(s => { const o = voeg(vogelG, vM, 0, 0, 0, g); o.scale.x = s; return o; }); g.i = i; scene.add(g); return g; });

  let dv = 13; const kijk = V(), tmp = C('#fff');
  return {
    scene, camera, gloed: .34, drempel: .98, vignet: .24, diepte: .14, warm: .3, stralen: { plek: new THREE.Vector2(.3, .8), drempel: 1.02, kracht: .5 }, opzij: .07, omlaag: .05,
    status: p => `${(Math.round(p * 240) * 10).toLocaleString('nl-BE')} m`,
    maat(a) { camera.fov = a < 1 ? 46 : 34; dv = a < 1 ? lerp(17, 14, smooth(.45, 1, a)) : 14; ballon.x0 = a < 1 ? -.3 : .2; },
    zet(p, t, klaar) {
      U.uT.value = t; const f = clamp(p) * 2, i = Math.min(1, f | 0), q = smooth(0, 1, f - i);
      for (const k of SLEUTELS) U[k].value.copy(PAL[i][k]).lerp(tmp.copy(PAL[i + 1][k]), q);
      U.zonP.value.set(lerp(-.44, -.2, p), .1 + .24 * Math.sin(Math.PI * clamp(.08 + p * .9)), -1).normalize();
      const los = smooth(0, .04, p), y = lerp(.2, TOP + .35, p) + Math.sin(t * .5) * .1 * los;
      const cy = lerp(-.55, TOP - 1.2, smooth(0, 1, p) * .35 + p * .65);
      ballon.position.set(ballon.x0 + Math.sin(p * 9) * .55 * los + Math.sin(t * .21) * .14, y, -2.2 + Math.cos(t * .17) * .1); ballon.rotation.set(0, t * .04 + p * 2, Math.sin(t * .43) * .025);
      const v = Math.sin(t * .9) > .1 && !klaar ? .75 + .4 * Math.sin(t * 31) * Math.sin(t * 17) : .001; ballon.vlam.scale.setScalar(Math.max(.001, v));
      scene.kamp.vuur.forEach((o, j) => o.scale.set(1, .85 + .25 * Math.sin(t * 9 + j * 2) * Math.sin(t * 5.3), 1));
      vogels.forEach(g => { const a = t * .06 + (g.i > 3 ? 2.6 : 0), k = g.i > 3 ? g.i - 4 : g.i; g.position.set(((a * 9 + 14) % 44) - 22 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * .8 - Math.ceil(k / 2) * .5, cy + 2.6 + (g.i > 3 ? 1.6 : 0) + Math.sin(t * .5 + g.i) * .25 - Math.ceil(k / 2) * .3, -15); g.v.forEach((w, j) => { w.rotation.z = (j ? -1 : 1) * (.25 + .45 * Math.sin(t * 5 + g.i * .9)); }); });
      camera.position.set(Math.sin(t * .1) * .5, cy + 1.1, dv); camera.lookAt(kijk.set(0, cy + .75, -4)); camera.updateMatrixWorld();
      const z = kijk.copy(U.zonP.value).multiplyScalar(500).add(camera.position).project(camera); this.stralen.plek.set(z.x * .5 + .5, z.y * .5 + .5);
    },
  };
}
