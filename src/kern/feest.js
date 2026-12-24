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
