// Het podium: één renderer met gloed en kleurafwerking. Tekent de actieve wereld schermvullend
// en verlaagt vanzelf de kwaliteit als het toestel het niet vlot kan volgen.
import * as THREE from 'three';

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pas = (uniforms, fs) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, uniforms, depthTest: false, depthWrite: false });

export class Podium {
  constructor(ouder, { bewaar = false } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: bewaar });
    r.toneMapping = THREE.NoToneMapping;
    r.autoClear = true;
    ouder.prepend(r.domElement);
    this.schaal = Math.min(devicePixelRatio || 1, 1.75);
    const doel = o => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...o });
    this.beeld = doel({ samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
    this.zacht = doel(); this.stralen = [doel(), doel()];
    this.gloed = [doel(), doel(), doel(), doel()];
    this.vlak = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.vlak.frustumCulled = false;
    this.vlakScene = new THREE.Scene().add(this.vlak);
    this.vlakCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.vaag = pas({ t: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 0 } }, `
      uniform sampler2D t;uniform vec2 d;uniform float k;
      void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/11.);vec3 q=min(texture2D(t,u+d*float(i)).rgb,vec3(8.));
        if(k>0.)q*=smoothstep(k,k*2.,max(q.r,max(q.g,q.b)));c+=q*g;w+=g;}gl_FragColor=vec4(c/w,1.);}`);
    // Scherptediepte: verzamelt een schijfje pixels rond elk punt, groter naarmate het verder van het scherpstelvlak ligt.
    this.diepte = pas({ t: { value: null }, z: { value: null }, px: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, sc: { value: new THREE.Vector4() } }, `
      uniform sampler2D t,z;uniform vec2 px,nf;uniform vec4 sc;
      float ver(vec2 p){float d=texture2D(z,p).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
      float coc(float v){return v<sc.x?clamp((sc.x-v)/sc.y,0.,1.)*1.25:clamp((v-sc.x-sc.w)/sc.z,0.,1.);}
      void main(){float v0=ver(u),c0=coc(v0);vec3 s=texture2D(t,u).rgb;float w=1.;
        for(int i=1;i<30;i++){float k=float(i),r=sqrt(k/29.),a=k*2.39996;vec2 q=u+vec2(cos(a),sin(a))*r*px;float v=ver(q),c=coc(v);
          float m=smoothstep(r-.12,r+.12,v<v0-.4?c:min(c,max(c0,.0)));vec3 h=min(texture2D(t,q).rgb,vec3(4.));m*=1.+max(0.,max(h.r,h.g)-.9)*1.5;s+=h*m;w+=m;}
        gl_FragColor=vec4(s/w,c0);}`);
    this.straal = pas({ t: { value: null }, zon: { value: new THREE.Vector2() }, k: { value: .55 }, m: { value: 1 } }, `
      uniform sampler2D t;uniform vec2 zon;uniform float k,m;void main(){vec2 d=(zon-u)*k/16.;vec2 p=u;vec3 c=vec3(0.);float w=0.;for(int i=0;i<16;i++){float g=1.-float(i)/20.;vec3 q=min(texture2D(t,p).rgb,vec3(3.));if(m>0.)q*=smoothstep(m,m*1.5,max(q.r,max(q.g,q.b)));c+=q*g;w+=g;p+=d;}gl_FragColor=vec4(c/w,1.);}`);
    this.afwerking = pas({ s: { value: null }, st: { value: null }, stk: { value: 0 }, dof: { value: 0 }, warm: { value: 0 },  a: { value: null }, g1: { value: null }, g2: { value: null }, gloed: { value: .5 }, vignet: { value: .3 }, diepte: { value: 0 } }, `
      uniform sampler2D a,g1,g2,s,st;uniform float gloed,vignet,diepte,stk,dof,warm;
      float r(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      // Laat gewone kleuren ongemoeid en rolt alleen de hooglichten zacht af.
      vec3 toon(vec3 c){float m=max(c.r,max(c.g,c.b));if(m<.72)return c;float n=1.-.0784/(m+.28-.72);c*=n/m;return mix(vec3(n),c,1./(.15*(m-n)+1.));}
      void main(){vec3 c=texture2D(a,u).rgb;if(dof>.5){vec4 z=texture2D(s,u);c=mix(c,z.rgb,smoothstep(.02,.22,z.a));}c+=texture2D(st,u).rgb*stk+(texture2D(g1,u).rgb*.55+texture2D(g2,u).rgb*.45)*gloed;
        vec2 q=(u-.5)*vec2(1.1,1.);c*=1.-vignet*smoothstep(.25,.85,length(q));
        float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.+diepte);c*=mix(1.,smoothstep(-.12,.5,l)*1.06,diepte*2.2);
        // filmische splitsing: koele schaduwen, warme lichten
        float l2=dot(c,vec3(.2126,.7152,.0722));c*=mix(vec3(1.),mix(vec3(.9,.98,1.14),vec3(1.05,1.,.93),smoothstep(.02,.65,l2)),warm);
        gl_FragColor=vec4(toon(max(c,0.)),1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(r(gl_FragCoord.xy)-.5)/200.;}`);
    this.som = this.aantal = this.opwarmen = 0;
  }

  toon(wereld) { this.wereld = wereld; this.maat(); this.opwarmen = 0; }

  maat() {
    const W = innerWidth, H = innerHeight, w = this.wereld;
    this.r.setPixelRatio(this.schaal);
    this.r.setSize(W, H);
    const b = Math.ceil(W * this.schaal), h = Math.ceil(H * this.schaal);
    this.beeld.setSize(b, h);
    this.zacht.setSize(b >> 1, h >> 1); this.stralen.forEach(t => t.setSize(b >> 2, h >> 2));
    this.gloed.forEach((t, i) => t.setSize(b >> (i < 2 ? 2 : 4) || 1, h >> (i < 2 ? 2 : 4) || 1));
    if (!w) return;
    const c = w.camera, a = W / H;
    c.aspect = a;
    w.maat?.(a);
    // Liggend scherm: het onderwerp schuift opzij en maakt plaats voor de klok.
    const x = a > 1.15 ? -W * (w.opzij ?? .1) : 0, y = a > 1.15 ? 0 : -H * (w.omlaag ?? .04);
    c.setViewOffset(W, H, x, y, W, H);
    c.updateProjectionMatrix();
  }

  stap(materiaal, doel) { this.vlak.material = materiaal; this.r.setRenderTarget(doel); this.r.render(this.vlakScene, this.vlakCam); }

  teken() {
    const { r, wereld: w, gloed: g } = this, u = this.vaag.uniforms, h1 = this.beeld.height;
    r.setRenderTarget(this.beeld);
    r.render(w.scene, w.camera);
    const vaag = (van, naar, x, y, k) => { u.t.value = van.texture; u.d.value.set(x, y); u.k.value = k; this.stap(this.vaag, naar); };
    vaag(this.beeld, g[0], 1 / g[0].width, 0, w.drempel ?? .9);
    vaag(g[0], g[1], 0, 1 / g[1].height, 0);
    vaag(g[1], g[2], 1.2 / g[2].width, 0, 0);
    vaag(g[2], g[3], 0, 1.2 / g[3].height, 0);
    if (w.scherpte && !this.zuinig) {
      const d = this.diepte.uniforms, z = w.scherpte, k = z.straal * h1; d.t.value = this.beeld.texture; d.z.value = this.beeld.depthTexture;
      d.px.value.set(k / this.beeld.width, k / this.beeld.height); d.nf.value.set(w.camera.near, w.camera.far); d.sc.value.set(z.op, z.voor, z.achter, z.marge); this.stap(this.diepte, this.zacht);
    }
    if (w.stralen && !this.zuinig) {
      const d = this.straal.uniforms, z = w.stralen; d.zon.value.copy(z.plek); d.m.value = z.drempel; d.t.value = this.beeld.texture; d.k.value = .8; this.stap(this.straal, this.stralen[0]);
      d.m.value = 0; d.k.value = .3; d.t.value = this.stralen[0].texture; this.stap(this.straal, this.stralen[1]);
    }
    const f = this.afwerking.uniforms;
    f.s.value = this.zacht.texture; f.st.value = this.stralen[1].texture; f.stk.value = this.zuinig ? 0 : w.stralen?.kracht ?? 0; f.dof.value = w.scherpte && !this.zuinig ? 1 : 0; f.warm.value = w.warm ?? 0;
    f.a.value = this.beeld.texture; f.g1.value = g[1].texture; f.g2.value = g[3].texture;
    f.gloed.value = w.gloed ?? .5; f.vignet.value = w.vignet ?? .25; f.diepte.value = w.diepte ?? 0;
    this.stap(this.afwerking, null);
  }

  // Meet de beeldsnelheid en schakelt in stappen terug op trage toestellen.
  bewaak(dt) {
    if (++this.opwarmen < 90 || dt > .5) return;
    this.som += dt;
    if (++this.aantal < 60) return;
    const gemiddeld = this.som / 60;
    this.som = this.aantal = 0;
    if (gemiddeld <= .03) return;
    // eerst minder beeldpunten, dan zonder scherptediepte en zonnestralen, dan nog minder beeldpunten
    if (this.schaal > 1) this.schaal = Math.max(1, this.schaal - .35);
    else if (!this.zuinig) this.zuinig = true;
    else this.schaal = Math.max(.6, this.schaal - .2);
    this.maat();
  }
}
