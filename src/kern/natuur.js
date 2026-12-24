// Bouwstenen voor geschilderde landschappen: licht, lucht, gras en bladerbomen.
import * as THREE from 'three';
import { V, C, RUIS, rng, lerp, clamp } from './hulp.js';

// Alle materialen van één wereld delen deze lichtinstelling.
export const maakLicht = o => ({
  uT: { value: 0 }, zon: { value: (o.zon || V(-.6, .55, .35)).clone().normalize() }, zonK: { value: C(o.zonK || '#fff0cc') },
  hemelK: { value: C(o.hemelK || '#a9c8e8') }, grondK: { value: C(o.grondK || '#6f8a4a') },
  mistK: { value: C(o.mistK || '#dcebf2') }, mistD: { value: o.mistD ?? .016 }, wind: { value: 1 },
});

const LICHT = `uniform float uT,mistD,wind;uniform vec3 zon,zonK,hemelK,grondK,mistK;`;
const MIST = `vec3 mist(vec3 c,float d){return mix(c,mistK,1.-exp(-pow(d*mistD,1.35)));}`;
// Trage wolkenschaduwen die over het land trekken.
const WOLKSCHADUW = `float ws(vec2 p){return mix(.62,1.,smoothstep(.36,.6,n2(p*.075+vec2(uT*.03,uT*.012))*.7+n2(p*.19+vec2(uT*.045,3.))*.3));}`;

// Zacht, geschilderd oppervlak voor voorwerpen.
export function tekening(L, { kleur, glans = 0, rand = .25, licht = 0, wolk = 1, dubbel = false, buig = 0 } = {}) {
  return new THREE.ShaderMaterial({
    vertexColors: !kleur, side: dubbel ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: { ...L, basis: { value: C(kleur || '#fff') }, glans: { value: glans }, rand: { value: rand }, eigen: { value: licht } },
    vertexShader: `${LICHT}varying vec3 vN,vP,vK;varying float vD;uniform vec3 basis;
      void main(){vK=basis;
      #ifdef USE_COLOR
        vK*=color;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vK*=instanceColor;
      #endif
      vec4 p=vec4(position,1.);vec3 n=normal;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
      #endif
      p=modelMatrix*p;${buig ? `p.x+=sin(uT*1.4+p.x*.7+p.z*.5)*${buig.toFixed(3)}*max(0.,position.y);` : ''}
      vP=p.xyz;vN=normalize(mat3(modelMatrix)*n);vec4 m=viewMatrix*p;vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `${LICHT}varying vec3 vN,vP,vK;varying float vD;uniform float glans,rand,eigen;${RUIS}${MIST}${WOLKSCHADUW}
      void main(){vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.),v=normalize(cameraPosition-vP);
      float d=dot(n,zon)*.5+.5;d=smoothstep(.28,.86,d)${wolk ? '*ws(vP.xz)' : ''};
      vec3 om=mix(grondK*.75,hemelK,n.y*.5+.5);
      vec3 k=vK*(1.+.12*(n3(vP*4.)-.5)+.1*(n3(vP*17.)-.5));
      vec3 c=k*(om*.62+zonK*d*.95);
      float r=pow(1.-max(dot(n,v),0.),3.);c+=mix(hemelK,zonK,.5)*r*rand*(.35+.65*d);
      c+=zonK*pow(max(dot(n,normalize(zon+v)),0.),70.)*glans*d;
      c+=vK*eigen;gl_FragColor=vec4(mist(c,vD),1.);}`,
  });
}

// Hemelkoepel met verloop, zon en drijvende stapelwolken.
export function lucht(L, { boven = '#4f9fdc', midden = '#a5d4ee', horizon = '#fbeccb', dekking = .5, wolkHoog = 1 } = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...L, a: { value: C(boven) }, b: { value: C(midden) }, h: { value: C(horizon) }, dek: { value: dekking }, hoog: { value: wolkHoog } },
    vertexShader: 'varying vec3 r;void main(){r=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `${LICHT}varying vec3 r;uniform vec3 a,b,h;uniform float dek,hoog;${RUIS}
      // Stapelwolk: bolle kop, vlakke onderkant.
      float w(vec2 p,float b0){float f=fbm2(p*vec2(1.,1.5)+vec2(uT*.012,0.));f+=.35*n2(p*.55+vec2(uT*.008,9.))-.17;return f-b0;}
      vec4 laag(vec3 d,float schaal,float mid,float dik,float zaad){float az=atan(d.x,-d.z);vec2 p=vec2(az*schaal+zaad,d.y*schaal*1.15);
        float ver=(d.y-mid)/dik,b0=dek+.75*max(0.,ver)*max(0.,ver)+4.*max(0.,-ver-.25);
        float f=w(p,b0),g=w(p+vec2(-.16,.17),b0);float al=smoothstep(.0,.06,f);
        float li=clamp(.62+(f-g)*2.6+ver*.22,0.,1.);
        vec3 c=mix(mix(b,vec3(.72,.76,.9),.45),vec3(1.06,1.03,.98),smoothstep(.2,.95,li));return vec4(c,al);}
      void main(){vec3 d=normalize(r);float y=max(d.y,0.);
      vec3 c=mix(h,b,smoothstep(0.,.17,y));c=mix(c,a,smoothstep(.1,.62,y));
      float s=max(dot(d,zon),0.);c+=zonK*(pow(s,6.)*.12+pow(s,40.)*.25);
      vec4 v=laag(d,5.2,.13*hoog,.13,3.7);c=mix(c,mix(v.rgb,h,.35),v.a*.75);
      v=laag(d,2.7,.27*hoog,.22,11.3);c=mix(c,v.rgb,v.a*.96);
      gl_FragColor=vec4(c,1.);}`,
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

// Grond en gras delen dezelfde kleurfunctie, zodat de sprieten in het veld opgaan.
const VELD = `uniform vec3 g1,g2,g3;uniform vec4 vlekken[24];uniform int nv;
  vec3 veld(vec2 p){float f=n2(p*.16+4.)*.6+n2(p*.5+9.)*.4;vec3 c=mix(g1,g2,smoothstep(.25,.75,f));return mix(c,g3,smoothstep(.56,.86,n2(p*.09+20.))*.75);}
  float schaduw(vec2 p){float s=1.;for(int i=0;i<24;i++){if(i>=nv)break;vec4 v=vlekken[i];vec2 q=p-v.xy;q=vec2(q.x*.8+q.y*.6,-q.x*.6+q.y*.8)/vec2(v.z*1.45,v.z);s*=1.-v.w*smoothstep(1.15,.35,length(q));}return s;}`;

export function veldU({ g1 = '#5f9a3a', g2 = '#8fbe4c', g3 = '#d3cf69', vlekken = [] } = {}) {
  const l = Array.from({ length: 24 }, (_, i) => new THREE.Vector4(...(vlekken[i] || [0, 0, 1, 0])));
  return { g1: { value: C(g1) }, g2: { value: C(g2) }, g3: { value: C(g3) }, vlekken: { value: l }, nv: { value: vlekken.length } };
}

export function grond(L, veld, h, { x0 = -90, x1 = 90, z0 = -150, z1 = 16, nx = 150, nz = 150, pad = '0.' } = {}) {
  const P = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, x = lerp(x0, x1, (Math.sign(u) * Math.pow(Math.abs(u), 1.6) + 1) / 2), z = lerp(z1, z0, Math.pow(j / nz, 1.7));
    P.push(x, h(x, z), z);
    if (i < nx && j < nz) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...L, ...veld },
    vertexShader: 'varying vec3 vP,vN;varying float vD;void main(){vP=position;vN=normal;vec4 m=viewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `${LICHT}varying vec3 vP,vN;varying float vD;${RUIS}${VELD}${MIST}${WOLKSCHADUW}
      float pad(vec2 p){return ${pad};}
      void main(){vec3 n=normalize(vN);float d=smoothstep(.1,.95,dot(n,zon))*ws(vP.xz)*schaduw(vP.xz);
      vec3 k=veld(vP.xz);float streep=n2(vP.xz*vec2(3.,11.))*.5+n2(vP.xz*vec2(9.,30.))*.5;k*=mix(.8,1.12,streep);
      float pd=pad(vP.xz);k=mix(k,vec3(.72,.52,.3)*(.85+.3*n2(vP.xz*6.)),pd);
      vec3 c=k*(hemelK*.5+zonK*d*1.02);gl_FragColor=vec4(mist(c,vD),1.);}`,
  }));
}

export function gras(L, veld, h, ok, { n = 60000, R = rng(5), hoog = .34, plek }) {
  const g = new THREE.InstancedBufferGeometry(), S = 4, P = [], I = [];
  for (let i = 0; i <= S; i++) { const y = i / S, b = (1 - Math.pow(y, 1.6)) * .5; P.push(-b, y, 0, b, y, 0); if (i < S) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const a = new Float32Array(n * 4), b = new Float32Array(n * 3);
  let m = 0;
  for (let t = 0; t < n * 3 && m < n; t++) {
    const [x, z] = plek(R); if (!ok(x, z)) continue;
    a.set([x, h(x, z) - .02, z, R() * 6.283], m * 4); b.set([hoog * (.55 + R() * .8), R(), R()], m * 3); m++;
  }
  g.setAttribute('plek', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('vorm', new THREE.InstancedBufferAttribute(b, 3)); g.instanceCount = m;
  const q = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...L, ...veld },
    vertexShader: `${LICHT}attribute vec4 plek;attribute vec3 vorm;varying vec3 vK;varying float vD;${RUIS}${VELD}${WOLKSCHADUW}
      void main(){float y=position.y,H=vorm.x;vec3 w=plek.xyz;float ver=length(cameraPosition-w);
      float br=.034*(1.+ver*.055);vec2 r=vec2(cos(plek.w),sin(plek.w));
      float vlaag=n2(w.xz*.22+vec2(-uT*.75,uT*.2));float bg=(.12+vlaag*.62*wind+.07*sin(uT*2.6+plek.w*3.))*y*y*H*1.5;
      vec3 p=w+vec3(r.x*position.x*br,y*H,r.y*position.x*br);p.xz+=vec2(.92,.3)*bg+r.yx*vec2(1.,-1.)*(vorm.y-.5)*.5*y*y*H;p.y-=bg*bg*.7;
      vec3 k=veld(w.xz);float d=ws(w.xz)*schaduw(w.xz);
      vec3 punt=k*vec3(1.32,1.24,1.)+vec3(.05,.045,0.)*vlaag;k=mix(k*.5,punt,smoothstep(0.,1.,y))*(.86+.28*vorm.z);
      vec3 v=normalize(w-cameraPosition);float tegen=pow(max(dot(v,zon),0.),3.);
      vK=k*(hemelK*.5+zonK*d*(1.02+.7*tegen*y))+zonK*vlaag*y*.05*d;
      vec4 q=viewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}`,
    fragmentShader: `${LICHT}varying vec3 vK;varying float vD;${MIST}void main(){gl_FragColor=vec4(mist(vK,vD),1.);}`,
  }));
  q.frustumCulled = false;
  return q;
}

const bladT = () => {
  const c = document.createElement('canvas'), R = rng(8); c.width = c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#fff';
  for (let i = 0; i < 34; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 42; x.save(); x.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); x.rotate(R() * 6.283); x.beginPath(); x.ellipse(0, 0, 13 + R() * 6, 6.5 + R() * 3, 0, 0, 7); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; return t;
};

// Bladerkruinen: elke kruin is een tros bollen van kleine bladplukjes die altijd naar de kijker draaien.
// bomen: [{x,y,z,s, donker, licht, trossen:[[x,y,z,r]], dicht}]
export function kruinen(L, bomen, R = rng(3)) {
  const A = [], N = [], K = [], c = new THREE.Color();
  for (const b of bomen) {
    const lo = C(b.donker), hi = C(b.licht);
    for (const [tx, ty, tz, tr] of b.trossen) {
      const n = Math.round((b.dicht ?? 60) * tr * tr * 4);
      for (let i = 0; i < n; i++) {
        const u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u), nx = q * Math.cos(a), ny = u, nz = q * Math.sin(a), r = tr * (.72 + R() * .34);
        A.push(b.x + (tx + nx * r) * b.s, b.y + (ty + ny * r * .86) * b.s, b.z + (tz + nz * r) * b.s, b.s * (b.blad ?? .3) * (.7 + R() * .6));
        N.push(nx, ny, nz);
        c.copy(lo).lerp(hi, clamp(.5 + ny * .3 + (ty - 1.6) * .16 + (R() - .5) * .42)); K.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); g.instanceCount = A.length / 4;
  g.setAttribute('plek', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('nn', new THREE.InstancedBufferAttribute(new Float32Array(N), 3)); g.setAttribute('kk', new THREE.InstancedBufferAttribute(new Float32Array(K), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...L, blad: { value: bladT() } }, alphaToCoverage: true,
    vertexShader: `${LICHT}attribute vec4 plek;attribute vec3 nn,kk;varying vec2 u;varying vec3 vN,vK,vP;varying float vD;${RUIS}
      void main(){u=uv;vN=nn;vK=kk;vec3 w=plek.xyz;float f=n2(w.xz*.4+vec2(-uT*.6,w.y*.6));w.x+=(f-.4)*.16*wind*min(plek.w*3.,1.);w.y+=sin(uT*1.7+w.x*3.+w.z)*.016*wind;vP=w;
      float a=h21(plek.xz)*6.28+sin(uT*1.3+w.x*2.)*.1*wind;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*plek.w;
      vec4 m=viewMatrix*vec4(w,1.);m.xy+=q;vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `${LICHT}uniform sampler2D blad;varying vec2 u;varying vec3 vN,vK,vP;varying float vD;${RUIS}${MIST}${WOLKSCHADUW}
      void main(){float a=texture2D(blad,u).a;if(a<.45)discard;vec3 n=normalize(vN);float d=dot(n,zon)*.5+.5;
      d=(smoothstep(.3,.62,d)*.5+smoothstep(.62,.95,d)*.5)*ws(vP.xz);
      vec3 om=mix(grondK*.7,hemelK,n.y*.5+.5);vec3 c=vK*(om*.55+zonK*d*1.12);
      vec3 v=normalize(cameraPosition-vP);c+=vK*zonK*pow(max(dot(-v,zon),0.),2.)*.4;
      gl_FragColor=vec4(mist(c,vD),smoothstep(.45,.6,a));}`,
  }));
  m.frustumCulled = false;
  return m;
}

// Een natuurlijke tros voor een loofboom.
export function trossen(R, breed = 1) {
  const l = [[0, 2.1, 0, .85 * breed]];
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + R() * .5; l.push([Math.cos(a) * .72 * breed, 1.55 + R() * .55, Math.sin(a) * .6 * breed, (.48 + R() * .2) * breed]); }
  l.push([.2 * breed, 2.75, 0, .52 * breed]);
  return l;
}
