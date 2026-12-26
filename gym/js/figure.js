// Loads the figure (mesh, bone weights, muscle map) and draws it. Muscles glow like steel being heated.
import * as T from '../vendor/three.module.min.js';
import { Rig } from './rig.js';
export let GROUPS = [];
export function parseGLB(buf) {
  const dv = new DataView(buf), n = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), base = 28 + n, X = json.extras, out = {};
  const K = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, uint32: Uint32Array };
  for (const v of X.views) out[v.name] = new K[v.type](buf, base + v.offset, v.count); return { info: X, arrays: out };
}
const HEAT = /* glsl */`
uniform float uHeat[32]; uniform float uHeatR[32]; uniform vec4 uBad[4]; varying float vRx; uniform sampler2D uId; uniform sampler2D uMask; uniform float uGlow; uniform float uPick; uniform vec3 uMain; uniform vec3 uHelp; uniform float uGlu; uniform vec2 uHip; varying float vBk; varying float vSd;
float heatAt(vec2 uv){ vec2 s=vec2(1024.0), p=uv*s-0.5, f=fract(p), b=(floor(p)+0.5)/s; vec2 e=vec2(1.0/s.x,0.0);
  int a0=int(texture2D(uId,b).r*255.0/8.0+0.5), a1=int(texture2D(uId,b+e.xy).r*255.0/8.0+0.5), a2=int(texture2D(uId,b+e.yx).r*255.0/8.0+0.5), a3=int(texture2D(uId,b+e.xx).r*255.0/8.0+0.5);
  return vRx>0.0 ? mix(mix(uHeat[a0],uHeat[a1],f.x),mix(uHeat[a2],uHeat[a3],f.x),f.y) : mix(mix(uHeatR[a0],uHeatR[a1],f.x),mix(uHeatR[a2],uHeatR[a3],f.x),f.y); }
`;
// A muscular man drawn in graphite: near white where the light falls, soft greys as the form turns away, dark in the valleys
// between the muscles. The drawing (valleys, ridges, strokes) is baked in body_c; here the light goes through a steep tone curve.
// Only the muscles that work are red: clear red for the main ones, salmon for the helpers, with the same drawing over them.
export function bodyMaterial(tex, opt = {}) {
  const m = new T.MeshLambertMaterial({ map: tex.c, normalMap: tex.n, normalScale: new T.Vector2(1, 1), ...opt });
  const u = m.userData.u = { uHeat: { value: new Float32Array(32) }, uHeatR: { value: new Float32Array(32) }, uBad: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uId: { value: tex.id }, uMask: { value: tex.m }, uGlow: { value: 1 }, uPick: { value: -1 }, uGlu: { value: GROUPS.indexOf('glutes') }, uHip: { value: new T.Vector2(GROUPS.indexOf('abductors'), GROUPS.indexOf('hipflex')) }, uMain: { value: new T.Vector3(.90, .13, .075) }, uHelp: { value: new T.Vector3(.965, .56, .49) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBk; varying float vSd; varying float vRx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRx=position.x; vBk=smoothstep(0.10,0.62,-normal.z); vSd=smoothstep(0.08,0.45,abs(normal.x));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAT)
      .replace('#include <map_fragment>', 'float F=texture2D(map,vMapUv).r; diffuseColor.rgb=vec3(1.0);')
      .replace('#include <opaque_fragment>', `
        vec3 mk=texture2D(uMask,vNormalMapUv).rgb; vec3 idk=texture2D(uId,vNormalMapUv).rgb; float cloth=idk.b;
        vec3 V=normalize(vViewPosition), N=normalize(normal); float nv=abs(dot(N,V)), nv0=abs(dot(normalize(vNormal),V));
        // a wide soft light from the upper left of the viewer, and what the shadow of the scene leaves of it
        float w=(dot(N,normalize(vec3(-0.55,0.66,0.52)))+0.40)/1.40, w2=(dot(N,normalize(vec3(0.65,0.10,0.45)))+0.5)/1.5; float sun=clamp(dot(reflectedLight.directDiffuse,vec3(0.3333))*RECIPROCAL_PI*3.1416,0.0,1.0);
        float L=clamp(0.80*w+0.20*w2,0.0,1.0); L=0.26+0.74*smoothstep(0.08,0.80,L); L=mix(L,L*0.86,(1.0-smoothstep(0.0,0.25,sun))*0.35);
        float rim=smoothstep(0.03,0.46,nv0); // the form turns dark towards its edge
        float t=F*L*mix(0.40,1.0,rim); float k=smoothstep(0.05,0.90,t); t=mix(t,k,0.55*(1.0-cloth)); t*=1.0+(mk.b-0.5)*0.42*smoothstep(0.95,0.35,t)*(1.0-cloth)*(1.0-0.6*idk.g);
        vec3 col=vec3(t);
        float ht=heatAt(vNormalMapUv), on=smoothstep(0.05,0.16,ht)*mk.r; vec3 red=mix(uHelp,uMain,smoothstep(0.42,0.70,ht))*mix(1.0,0.93,smoothstep(0.76,0.98,ht)); if(uPick>0.0){ float id=floor(idk.r*255.0/8.0+0.5); if(abs(id-uPick)<0.5){ on=max(on,0.75*mk.r); if(ht<0.05) red=uHelp; } }
        // the shorts stay black; only the glutes (at the back), the outer hips (at the side) and the hip flexors (in front) shine through as dark red
        float gi=floor(idk.r*255.0/8.0+0.5), glu=abs(gi-uGlu)<0.5?vBk:abs(gi-uHip.x)<0.5?max(vSd,vBk):abs(gi-uHip.y)<0.5?1.0-vBk:0.0; float cl=smoothstep(0.25,0.75,cloth); on=mix(on,smoothstep(0.05,0.16,ht)*glu*mix(0.42,0.95,smoothstep(0.42,0.70,ht)),cl);
        float tr=mix(t,mix(0.30,0.96,smoothstep(0.04,0.30,t)),cloth); float dk=smoothstep(0.06,0.90,tr); vec3 rc=mix(red*vec3(0.20,0.10,0.10),red,dk)*(0.92+0.34*(mk.b-0.5)); rc=mix(rc,mix(red,vec3(1.0,0.86,0.80),0.72),smoothstep(0.80,1.0,tr)*(0.30+0.70*mk.g)*0.85*(1.0-cloth)); // white light on the ridges
        rc=mix(rc,red*((abs(gi-uGlu)<0.5?0.46:0.80)+1.2*t),cl); col=mix(col,rc,on);
        // a wrong place in a wrong form: blue, never red, with a clear edge
        float bad=0.0, ring=0.0; for(int i=0;i<4;i++){ if(uBad[i].w>0.0){ float d=length(-vViewPosition-uBad[i].xyz)/uBad[i].w; bad=max(bad,1.0-smoothstep(0.90,1.0,d)); ring=max(ring,smoothstep(0.80,0.88,d)*(1.0-smoothstep(0.94,1.0,d))); } }
        col=mix(col,mix(vec3(0.03,0.16,0.62),vec3(0.36,0.66,1.0),smoothstep(0.05,0.85,mix(t,0.35+t,cl))),bad*0.92); col=mix(col,vec3(0.02,0.20,0.80),ring);
        col*=uGlow; outgoingLight=pow(clamp(col,0.0,1.0),vec3(2.2));
        #include <opaque_fragment>`);
  };
  return m;
}
// a thin dark line around the body: the same shape, a hair larger, drawn from the inside
export function outlineMaterial() {
  const m = new T.MeshBasicMaterial({ color: 0x303236, side: T.BackSide }), u = m.userData.u = { uW: { value: .00075 } };
  m.onBeforeCompile = s => { s.uniforms.uW = u.uW; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uW;').replace('#include <skinning_vertex>', `#include <skinning_vertex>
      { mat4 sm=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW; vec3 on=normalize((sm*vec4(normal,0.0)).xyz); transformed+=on*uW*length((modelViewMatrix*vec4(transformed,1.0)).xyz); }`); };
  return m;
}
export async function loadFigure(base = 'data/', lite = false) {
  const L = new T.TextureLoader(), t = f => new Promise((ok, no) => L.load(base + f, ok, undefined, no)), z = lite ? '2' : '';
  const [buf, c, n, m, id] = await Promise.all([fetch(base + 'body.glb').then(r => { if (!r.ok) throw Error('figure ' + r.status); return r.arrayBuffer(); }), t(`body_c${z}.webp`), t(`body_n${z}.webp`), t('body_m.webp'), t('body_id.png')]);
  for (const x of [c, n, m, id]) { x.flipY = false; x.colorSpace = T.NoColorSpace; } c.anisotropy = n.anisotropy = lite ? 4 : 8; m.anisotropy = 4; id.magFilter = id.minFilter = T.NearestFilter; id.generateMipmaps = false;
  const { info, arrays: a } = parseGLB(buf); GROUPS = info.groups; return { info, a, tex: { c, n, m, id } };
}
export class Figure {
  constructor(src, opt) {
    const { info, a, tex } = src, g = new T.BufferGeometry(), nv = a.position.length / 3, pos = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) { const k = i % 3; pos[i] = info.lo[k] + a.position[i] / 65535 * (info.hi[k] - info.lo[k]); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); const n = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) n[i * 4 + k] = a.normal[i * 3 + k];
    g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(n, 4), 3, 0, true)); g.setAttribute('uv', new T.BufferAttribute(a.uv, 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(a.joints, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(a.weights, 4, true)); g.setIndex(new T.BufferAttribute(a.index, 1));
    this.rig = new Rig(info); this.info = info; this.a = a; this.pos = pos;
    const bones = this.rig.names.map(() => new T.Bone()), sk = new T.Skeleton(bones, bones.map(() => new T.Matrix4())); sk.update = () => { }; sk.boneMatrices = new Float32Array(sk.boneMatrices ? sk.boneMatrices.length : bones.length * 16); this.sk = sk;
    this.mat = bodyMaterial(tex, opt); const m = this.mesh = new T.SkinnedMesh(g, this.mat); m.bindMode = T.DetachedBindMode; m.bind(sk, new T.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 3); m.boundingSphere = g.boundingSphere; m.boundingBox = new T.Box3(new T.Vector3(-3, -3, -3), new T.Vector3(3, 3, 3));
    this.outMat = outlineMaterial(); const o = this.outline = new T.SkinnedMesh(g, this.outMat); o.bindMode = T.DetachedBindMode; o.bind(sk, new T.Matrix4()); o.frustumCulled = false; o.boundingSphere = g.boundingSphere; o.boundingBox = m.boundingBox; m.add(o); this.rig.finish(); this.sync();
  }
  sync() { this.sk.boneMatrices.set(this.rig.mat); if (!this.sk.boneTexture) this.sk.computeBoneTexture(); this.sk.boneTexture.image.data.set(this.rig.mat); this.sk.boneTexture.needsUpdate = true; }
  // map = red for each group; other = the same for the figure's right half, where that is different (one-arm and one-leg exercises)
  heat(map, other = map) { for (const [u, m] of [['uHeat', map], ['uHeatR', other]]) { const h = this.mat.userData.u[u].value; h.fill(0); for (const k in m) { const i = GROUPS.indexOf(k); if (i > 0) h[i] = m[k]; } } }
  // up to four wrong places: [point in the world, radius in metres]
  bad(list, cam) { const B = this.mat.userData.u.uBad.value; B.forEach((v, i) => { const q = list[i]; if (!q) { v.set(0, 0, 0, 0); return; } const p = q[0].clone().applyMatrix4(cam.matrixWorldInverse); v.set(p.x, p.y, p.z, q[1]); }); }
  pick(name) { this.mat.userData.u.uPick.value = name ? GROUPS.indexOf(name) : -1; }
  // where every vertex is now (for tapping a muscle, and for the clearance tests)
  skinned() {
    const { a, pos } = this, M = this.rig.mat, nv = pos.length / 3, o = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = a.weights[i * 4 + k] / 255; if (!w) continue; const b = a.joints[i * 4 + k] * 16; X += w * (M[b] * x + M[b + 4] * y + M[b + 8] * z + M[b + 12]); Y += w * (M[b + 1] * x + M[b + 5] * y + M[b + 9] * z + M[b + 13]); Z += w * (M[b + 2] * x + M[b + 6] * y + M[b + 10] * z + M[b + 14]); } o[i * 3] = X; o[i * 3 + 1] = Y; o[i * 3 + 2] = Z; } return o;
  }
}
