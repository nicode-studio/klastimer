// Dwarrelende papiertjes voor het einde van de timer. Volledig op de grafische kaart berekend.
import * as THREE from 'three';
import { C, rng } from './hulp.js';

export function confetti(kleuren, { n = 220, bron = [[0, 0, 0]], kracht = 7, spreiding = .5, maat = .11 } = {}) {
  const R = rng(77), g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, .62)); g.instanceCount = n;
  const o = [], v = [], k = [];
  for (let i = 0; i < n; i++) {
    const b = bron[i % bron.length], a = R() * 6.283, s = Math.sqrt(R()) * spreiding, c = C(kleuren[R() * kleuren.length | 0]), q = kracht * (.55 + R() * .6);
    o.push(...b, R()); v.push(Math.cos(a) * s * q, q, Math.sin(a) * s * q * .6, R() * .55); k.push(c.r, c.g, c.b);
  }
  g.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(o), 4)); g.setAttribute('v', new THREE.InstancedBufferAttribute(new Float32Array(v), 4)); g.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array(k), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { e: { value: 0 }, maat: { value: maat } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 o,v;attribute vec3 k;uniform float e,maat;varying vec3 c;varying vec2 u;
      void main(){u=uv;float t=max(0.,e-v.w);float d=(1.-exp(-1.9*t))/1.9;vec3 p=o.xyz+v.xyz*d*1.35;p.y-=.62*max(0.,t-.25)*min(t,1.);p.x+=sin(t*2.1+o.w*20.)*.22*min(t,1.);p.z+=cos(t*1.7+o.w*31.)*.15*min(t,1.);
      float a=t*(3.+4.*o.w)+o.w*9.,b=t*(2.+3.*v.w)+o.w*5.;vec3 q=vec3(position.xy*maat*(.8+.5*o.w)*smoothstep(0.,.12,t)*smoothstep(11.,9.,t),0.);
      q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),0.);q=vec3(q.x,q.y*cos(b),q.y*sin(b));c=k*(.82+.3*abs(cos(b)));gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.);}`,
    fragmentShader: 'varying vec3 c;varying vec2 u;void main(){vec2 p=(u-.5)*2.;if(dot(p,p)>1.)discard;gl_FragColor=vec4(c,1.);}' }));
  m.frustumCulled = false; m.visible = false;
  m.zet = e => { m.visible = e > 0 && e < 12; m.material.uniforms.e.value = e; };
  return m;
}

// Vuurwerk: ronde bloemen van licht die één voor één openspatten.
export function vuurwerk(kleuren, { n = 9, punten = 110, midden = [0, 9, -14], breed = 11, hoog = 3 } = {}) {
  const R = rng(21), o = [], d = [], k = [], N = n * punten;
  for (let i = 0; i < n; i++) {
    const x = midden[0] + (i % 2 ? 1 : -1) * (.25 + .75 * R()) * breed, y = midden[1] + (R() - .4) * hoog, z = midden[2] + (R() - .5) * 4, start = i * .72 + R() * .3, r = 2.1 + R() * 1.3, c = C(kleuren[i % kleuren.length]), c2 = C(kleuren[(i + 2) % kleuren.length]);
    for (let j = 0; j < punten; j++) { const u = 1 - 2 * (j + .5) / punten, a = j * 2.39996, q = Math.sqrt(1 - u * u), f = j % 3 ? r : r * .55, h = j % 3 ? c : c2; o.push(x, y, z, start); d.push(Math.cos(a) * q * f, u * f, Math.sin(a) * q * f, R()); k.push(h.r, h.g, h.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('o', new THREE.Float32BufferAttribute(o, 4)); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 4)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { e: { value: 0 }, dpr: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 o,d;attribute vec3 k;uniform float e,dpr;varying vec3 c;varying float a;
      void main(){float t=e-o.w;float ronde=floor(max(t,0.)/7.);t=e>21.?t:t-ronde*7.;float op=step(0.,t);float f=1.-exp(-2.6*max(t,0.));vec3 p=o.xyz+d.xyz*f;p.y-=.32*max(t,0.)*max(t,0.);
      a=op*smoothstep(2.7,.9,t+d.w*.5)*(.12+.88*smoothstep(.08,.5,t))*(.65+.35*sin(t*26.+d.w*40.)*smoothstep(.5,1.6,t));c=mix(vec3(1.),k,smoothstep(0.,.35,t));vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=a<.01?0.:dpr*(2.4+2.*(1.-f))*110./-m.z;}`,
    fragmentShader: 'varying vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c*1.5,smoothstep(.5,.0,r)*a);}' }));
  m.frustumCulled = false; m.visible = false; m.zet = (e, dpr = 1) => { m.visible = e > 0 && e < 30; m.material.uniforms.e.value = e; m.material.uniforms.dpr.value = dpr; };
  return m;
}
