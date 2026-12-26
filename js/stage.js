/* The lobby picture: when you stand there alone, the yard behind you is drawn small and softened like a camera would, and you are drawn
   sharp on top with a cool light from behind. Parties, emotes and the low picture setting use the plain view. */
const Stage = {
  rt: null, hid: [],
  get on() { const a = Game.menuAv; return Game.state === 'menu' && UI.screen === 'menu' && Opt.quality !== 'low' && !!a && a.root.visible && !a.emo && !Lobby.count && !this.off; },
  make() {
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); this.quad = new THREE.Scene(); this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: this.rt.texture }, r: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D t;uniform vec2 r;varying vec2 u;
void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<22;i++){float f=float(i)+.5,d=sqrt(f/22.),a=f*2.39996;vec3 s=min(texture2D(t,u+vec2(cos(a),sin(a))*d*r).rgb,vec3(4.));float k=1.+dot(s,vec3(.5));c+=s*k;w+=k;}
c/=w;vec2 q=u-vec2(.5,.52);c*=1.-.55*smoothstep(.18,.62,dot(q,q)*1.5);gl_FragColor=vec4(c*.86,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); m.frustumCulled = false; this.quad.add(m);
  },
  draw(r, scene, cam) {
    if (!this.on) return false; if (!this.rt) this.make(); const c = r.domElement, w = Math.max(2, Math.round(c.width / 2.5)), h = Math.max(2, Math.round(c.height / 2.5)), root = Game.menuAv.root, L = Game.flashL, X = Season.flakes; if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); this.mat.uniforms.r.value.set(.0085 * h / w, .0085);
    root.visible = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); r.setRenderTarget(null); root.visible = true; r.clear(); r.render(this.quad, this.eye);
    const hid = this.hid, hide = o => { if (o.visible) { o.visible = false; hid.push(o); } }; hid.length = 0; for (const o of scene.children) if (o !== root && !o.isLight) { if (X && X.parent === o) { for (const k of o.children) if (k !== X) hide(k); } else hide(o); }
    const p = L.position.clone(), k = L.intensity, col = L.color.getHex(); L.position.set(46.05, 2.25, 41.35); L.color.set('#9cc6ff'); L.intensity = 11; const near = cam.near; cam.near = 1.1; cam.updateProjectionMatrix(); /* no snowflake right in front of the lens */ try { r.render(scene, cam); } finally { cam.near = near; cam.updateProjectionMatrix(); L.position.copy(p); L.intensity = k; L.color.setHex(col); for (const o of hid) o.visible = true; } return true;
  },
};
