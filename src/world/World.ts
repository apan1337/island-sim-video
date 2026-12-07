// @ts-nocheck  (imperative three.js port; typed at the boundary by createWorld's signature)
// The 3D world: a deterministic low-poly island driven by the episode data.
// Every visual is a pure function of time t (seconds), so Remotion can render any frame in any order.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';

import { keys, sstep, grow, popOf, type Episode } from './data';

export interface World { renderAt(t: number): void; dispose(): void; }

export function createWorld(canvas: HTMLCanvasElement, ep: Episode, W: number, H: number): World {

// ---------- seeded randomness + noise ----------
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rand = mulberry32(ep.seed * 9973);
function hash2(ix, iz, s) { let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z, s) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, s), b = hash2(ix + 1, iz, s), c = hash2(ix, iz + 1, s), d = hash2(ix + 1, iz + 1, s);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz; }
function fbm(x, z, s, oct = 5) { let v = 0, amp = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { v += amp * vnoise(x * f, z * f, s + i * 17); n += amp; amp *= 0.5; f *= 2.03; } return v / n; }

// ---------- terrain height (analytic, so anything can sit on the ground) ----------
const R = 88, S = ep.seed;
function heightAt(x, z) {
  const r = Math.hypot(x, z) / R;
  const coastN = fbm(x * 0.018 + 3, z * 0.018 - 7, S);
  const land = 1 - sstep(0.62, 1.0, r + (coastN - 0.5) * 0.55);
  const hills = fbm(x * 0.032 + 11, z * 0.032 + 5, S + 3);
  const ridge = Math.pow(sstep(0.45, 0.85, fbm(x * 0.02 - 40, z * 0.02 + 9, S + 9)), 1.5);
  const inland = sstep(0.0, 0.55, 1 - r);
  const base = 1.6 + hills * 7 * inland + ridge * 26 * inland;
  return -7 + (base + 7) * land;
}

// ---------- timeline helpers ----------
const TL = ep.timeline;

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const sky = new THREE.Color('#b9dcea');
{ const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256; const cx = cv.getContext('2d');
  const gr = cx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5f9fd0'); gr.addColorStop(0.6, '#b9dcea'); gr.addColorStop(1, '#e8f1ea');
  cx.fillStyle = gr; cx.fillRect(0, 0, 2, 256); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex; }
scene.fog = new THREE.Fog(sky, 320, 1100);
const camera = new THREE.PerspectiveCamera(38, W / H, 0.5, 2500);

scene.add(new THREE.HemisphereLight('#dff1ff', '#6b5a3c', 1.1));
const sun = new THREE.DirectionalLight('#ffe2b8', 2.6);
sun.position.set(90, 120, 50);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 400 });
sun.shadow.bias = -0.0008;
scene.add(sun);

// ---------- island (non-indexed so each triangle gets one flat color) ----------
const C = (h) => new THREE.Color(h);
const PAL = { deep: C('#1d5f7a'), seabed: C('#c7b27a'), sand: C('#ecd9a2'), grass1: C('#8dc25d'), grass2: C('#76ac4b'),
  hill: C('#6a9142'), rock: C('#8c8377'), peak: C('#cfc8bb') };
{
  const g = new THREE.PlaneGeometry(260, 260, 150, 150).toNonIndexed();
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  for (let i = 0; i < p.count; i += 3) {
    const ys = [p.getY(i), p.getY(i + 1), p.getY(i + 2)];
    const h = (ys[0] + ys[1] + ys[2]) / 3, slope = Math.max(...ys) - Math.min(...ys);
    const jitter = hash2(i, 3, S);
    if (h < -0.2) c.copy(PAL.seabed).lerp(PAL.deep, sstep(-0.2, -6.5, h));
    else if (h < 1.5) c.copy(PAL.sand);
    else if (h < 9) c.copy(jitter > 0.5 ? PAL.grass1 : PAL.grass2);
    else if (h < 17) c.copy(slope > 2.2 ? PAL.rock : PAL.hill);
    else c.copy(h > 23 ? PAL.peak : PAL.rock);
    c.offsetHSL(0, 0, (jitter - 0.5) * 0.04);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  m.receiveShadow = true; m.castShadow = true;
  scene.add(m);
}

// deep seabed beyond the island tile, same color as the deepest terrain
{ const g = new THREE.PlaneGeometry(4000, 4000); g.rotateX(-Math.PI / 2); g.translate(0, -7.05, 0);
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: PAL.deep, roughness: 1 }))); }

// ---------- water (CPU-animated low-poly waves) ----------
const waterGeo = new THREE.PlaneGeometry(3000, 3000, 120, 120);
waterGeo.rotateX(-Math.PI / 2);
const waterBase = Float32Array.from(waterGeo.attributes.position.array);
const water = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ color: '#2f9fc4', transparent: true,
  opacity: 0.78, flatShading: true, roughness: 0.25, metalness: 0.05 }));
water.receiveShadow = true;
scene.add(water);
function updateWater(t) {
  const p = waterGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = waterBase[i * 3], z = waterBase[i * 3 + 2];
    p.setY(i, 0.35 * Math.sin(x * 0.09 + t * 1.3) + 0.25 * Math.cos(z * 0.11 + t * 1.1 + x * 0.03));
  }
  p.needsUpdate = true; waterGeo.computeVertexNormals();
}

// ---------- settlements ----------
const factionCol = ep.factions.map(f => new THREE.Color(f.color));
function snapToLand(x, z) { // spiral search for flat-ish dry ground
  for (let r = 0; r < 40; r += 1.5) for (let a = 0; a < 6.28; a += 0.5) {
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = heightAt(px, pz);
    if (h > 2 && h < 8 && Math.abs(heightAt(px + 2, pz) - h) < 1.2 && Math.abs(heightAt(px, pz + 2) - h) < 1.2) return [px, pz];
  }
  return [x, z];
}
const towns = ep.settlements.map(s => {
  const [x, z] = snapToLand(s.x, s.z);
  const r = mulberry32(hashStr(s.id) + S);
  const huts = [];
  for (let i = 0, tries = 0; huts.length < s.maxHuts && tries < 2000; tries++) {
    const rad = 2.2 + Math.sqrt(huts.length) * 2.0 + r() * 1.5, a = r() * Math.PI * 2;
    const hx = x + Math.cos(a) * rad, hz = z + Math.sin(a) * rad, h = heightAt(hx, hz);
    if (h < 1.6 || huts.some(o => Math.hypot(o.x - hx, o.z - hz) < 2.3)) continue;
    huts.push({ x: hx, z: hz, y: h, rot: r() * 6.28, s: 0.85 + r() * 0.4 });
  }
  const fields = [];
  for (let tries = 0; fields.length < 14 && tries < 600; tries++) {
    const rad = 9 + r() * 12, a = r() * Math.PI * 2, fx = x + Math.cos(a) * rad, fz = z + Math.sin(a) * rad;
    const h = heightAt(fx, fz);
    if (h < 1.8 || h > 10 || Math.abs(heightAt(fx + 3, fz) - h) > 1.5 || Math.abs(heightAt(fx, fz + 3) - h) > 1.5) continue;
    if (fields.some(o => Math.hypot(o.x - fx, o.z - fz) < 5)) continue;
    fields.push({ x: fx, z: fz, y: h, rot: a, ripe: r() });
  }
  return { ...s, x, z, y: heightAt(x, z), huts, fields, rng: r };
});
function hashStr(s) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

// instanced meshes
const dummy = new THREE.Object3D();
function inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; }
const totalHuts = towns.reduce((a, s) => a + s.huts.length, 0);
const hutWall = inst(new THREE.BoxGeometry(1.5, 1.1, 1.5).translate(0, 0.55, 0), new THREE.MeshStandardMaterial({ color: '#efe3c8', flatShading: true }), totalHuts);
const hutRoof = inst(new THREE.ConeGeometry(1.25, 1.1, 4).rotateY(Math.PI / 4).translate(0, 1.55, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true }), totalHuts);
const totalFields = towns.reduce((a, s) => a + s.fields.length, 0);
const field = inst(new THREE.BoxGeometry(4.2, 0.18, 3.2), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true }), totalFields);
field.castShadow = false;
const POSTS = 64;
const post = inst(new THREE.CylinderGeometry(0.22, 0.26, 1.8, 5).translate(0, 0.9, 0), new THREE.MeshStandardMaterial({ color: '#8a6a45', flatShading: true }), towns.length * POSTS);
const PEOPLE_PER = 40;
const person = inst(new THREE.CapsuleGeometry(0.13, 0.3, 2, 6).translate(0, 0.28, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true }), towns.length * PEOPLE_PER);
const flag = inst(new THREE.BoxGeometry(1.2, 0.7, 0.05).translate(0.6, 3.6, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#222', flatShading: true }), towns.length);
const pole = inst(new THREE.CylinderGeometry(0.08, 0.08, 4).translate(0, 2, 0), new THREE.MeshStandardMaterial({ color: '#5b4630' }), towns.length);

// trees
const trees = [];
{ const r = mulberry32(S * 31);
  for (let i = 0; i < 9000 && trees.length < 1700; i++) {
    const x = (r() - 0.5) * 220, z = (r() - 0.5) * 220, h = heightAt(x, z);
    if (h < 2.2 || h > 15) continue;
    if (fbm(x * 0.045 + 50, z * 0.045, S + 21) < 0.47) continue;
    trees.push({ x, z, y: h, s: 0.7 + r() * 0.7, rot: r() * 6.28 });
  } }
const trunk = inst(new THREE.CylinderGeometry(0.15, 0.2, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#6b4f33', flatShading: true }), trees.length);
const crown = inst(new THREE.ConeGeometry(0.95, 2.4, 6).translate(0, 2.0, 0), new THREE.MeshStandardMaterial({ color: '#3f7a3a', flatShading: true }), trees.length);
trees.forEach((tr, i) => crown.setColorAt(i, new THREE.Color('#3f7a3a').offsetHSL((hash2(i, 1, S) - 0.5) * 0.05, 0, (hash2(i, 2, S) - 0.5) * 0.12)));

function updateWorld(year, t) {
  // trees: cleared around growing towns
  trees.forEach((tr, i) => {
    let keep = 1;
    for (const s of towns) { const g = grow(s, year); if (!g) continue;
      const clear = 3 + 22 * g; const d = Math.hypot(tr.x - s.x, tr.z - s.z); if (d < clear) { keep = 0; break; } }
    const sway = Math.sin(t * 1.4 + i) * 0.03;
    dummy.position.set(tr.x, tr.y, tr.z); dummy.rotation.set(sway, tr.rot, sway); dummy.scale.setScalar(tr.s * keep);
    dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix); crown.setMatrixAt(i, dummy.matrix);
  });
  trunk.instanceMatrix.needsUpdate = crown.instanceMatrix.needsUpdate = true;

  let hi = 0, fi = 0, pi = 0, pe = 0;
  const roofCol = new THREE.Color();
  towns.forEach((s, ti) => {
    const g = grow(s, year), fc = factionCol[s.faction];
    // huts pop in one by one
    const shown = year < s.founded ? 0 : Math.max(3, s.huts.length * g);
    s.huts.forEach((h, k) => {
      const a = Math.min(1, Math.max(0, shown - k)); const pop = a <= 0 ? 0 : 1 + Math.sin(a * Math.PI) * 0.25 * (a < 1 ? 1 : 0);
      dummy.position.set(h.x, h.y - 0.1, h.z); dummy.rotation.set(0, h.rot, 0); dummy.scale.setScalar(h.s * a * pop);
      dummy.updateMatrix(); hutWall.setMatrixAt(hi, dummy.matrix); hutRoof.setMatrixAt(hi, dummy.matrix);
      roofCol.set('#a8743f').lerp(fc, 0.35); hutRoof.setColorAt(hi, roofCol); hi++;
    });
    // fields after farming starts
    const fg = s.farming == null ? 0 : sstep(0, 1, (year - s.farming) / 120);
    s.fields.forEach((f, k) => {
      const a = Math.min(1, Math.max(0, fg * s.fields.length - k));
      dummy.position.set(f.x, f.y + 0.05, f.z); dummy.rotation.set(0, f.rot, 0); dummy.scale.set(a, 1, a);
      dummy.updateMatrix(); field.setMatrixAt(fi, dummy.matrix);
      field.setColorAt(fi, new THREE.Color(f.ripe > 0.5 ? '#e8c75a' : '#b7cf55')); fi++;
    });
    // palisade
    const wg = s.wall == null ? 0 : sstep(0, 1, (year - s.wall) / 60);
    const wr = 2.2 + Math.sqrt(s.huts.length) * 2.0 + 3;
    for (let k = 0; k < POSTS; k++) {
      const a = (k / POSTS) * Math.PI * 2, show = wg * POSTS > k ? 1 : 0;
      const px = s.x + Math.cos(a) * wr, pz = s.z + Math.sin(a) * wr;
      dummy.position.set(px, heightAt(px, pz) - 0.2, pz); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(heightAt(px, pz) > 1.0 ? show : 0);
      dummy.updateMatrix(); post.setMatrixAt(pi++, dummy.matrix);
    }
    // people wandering
    const n = Math.min(PEOPLE_PER, Math.round(popOf(s, year) / 30));
    for (let k = 0; k < PEOPLE_PER; k++) {
      const ph = hash2(k, ti, S) * 100, rad = 2 + hash2(k, ti + 9, S) * (6 + 10 * g);
      const ang = ph + t * (0.08 + hash2(k, ti + 4, S) * 0.12) * (k % 2 ? 1 : -1);
      const px = s.x + Math.cos(ang) * rad, pz = s.z + Math.sin(ang) * rad;
      const bob = Math.abs(Math.sin(t * 9 + ph)) * 0.12;
      dummy.position.set(px, heightAt(px, pz) + bob, pz); dummy.rotation.set(0, -ang, 0);
      dummy.scale.setScalar(k < n && heightAt(px, pz) > 0.8 ? 1 : 0);
      dummy.updateMatrix(); person.setMatrixAt(pe, dummy.matrix); person.setColorAt(pe, fc); pe++;
    }
    // banner
    dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, Math.sin(t * 2 + ti) * 0.3, 0); dummy.scale.setScalar(year >= s.founded ? 1 : 0);
    dummy.updateMatrix(); pole.setMatrixAt(ti, dummy.matrix); flag.setMatrixAt(ti, dummy.matrix); flag.setColorAt(ti, fc);
  });
  for (const m of [hutWall, hutRoof, field, post, person, flag, pole]) {
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}

// ---------- territory overlay: power-diagram regions with glowing borders ----------
const MAXT = 8;
const overlayMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  uniforms: { uCenters: { value: Array.from({ length: MAXT }, () => new THREE.Vector3()) },
    uColors: { value: Array.from({ length: MAXT }, () => new THREE.Color()) },
    uCount: { value: 0 }, uOpacity: { value: 0 }, uTime: { value: 0 } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `
    uniform vec3 uCenters[${MAXT}]; uniform vec3 uColors[${MAXT}]; uniform int uCount; uniform float uOpacity; uniform float uTime;
    varying vec3 vW;
    void main(){
      float best = 1e9, second = 1e9; int bi = -1;
      for (int i = 0; i < ${MAXT}; i++) { if (i >= uCount) break;
        float r = uCenters[i].z; if (r <= 0.) continue;
        vec2 dv = vW.xz - uCenters[i].xy; float an = atan(dv.y, dv.x); float fi = float(i);
        r *= 1. + 0.09 * sin(3. * an + fi * 2.1) + 0.06 * sin(5. * an + fi * 4.7) + 0.035 * sin(9. * an + fi);
        float d = length(dv) - r;      // signed distance to this territory's edge
        if (d < best) { second = best; best = d; bi = i; } else if (d < second) second = d; }
      if (bi < 0 || best > 0. || vW.y < 0.6) discard;
      vec3 col = uColors[0]; for (int i = 0; i < ${MAXT}; i++) if (i == bi) col = uColors[i];
      float edge = min(-best, (second - best) * 0.5);       // distance to nearest border (outer or shared)
      float line = 1. - smoothstep(0.0, 0.9, edge);
      float glow = 1. - smoothstep(0.0, 4.5, edge);
      float hatch = 0.5 + 0.5 * sin((vW.x + vW.z) * 1.2);
      float a = (0.13 + 0.04 * hatch) + glow * 0.3 + line * 0.65;
      gl_FragColor = vec4(mix(col, vec3(1.), line * 0.35) * (1. + line * 1.4), a * uOpacity);
    }`
});
{
  const g = new THREE.PlaneGeometry(240, 240, 160, 160); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, heightAt(p.getX(i), p.getZ(i))) + 0.35);
  scene.add(new THREE.Mesh(g, overlayMat));
}
function updateOverlay(year, t) {
  overlayMat.uniforms.uOpacity.value = keys(TL.overlay, t, true);
  overlayMat.uniforms.uCount.value = Math.min(MAXT, towns.length);
  towns.slice(0, MAXT).forEach((s, i) => {
    const r = year < s.founded ? 0 : 8 + 26 * Math.sqrt(popOf(s, year) / 1800);
    overlayMat.uniforms.uCenters.value[i].set(s.x, s.z, r);
    overlayMat.uniforms.uColors.value[i].copy(factionCol[s.faction]);
  });
}

// ---------- camera path ----------
const camKeys = TL.camera.map(k => {
  const off = k.rel ? towns.find(s => s.id === k.rel) : null;
  const o = off ? new THREE.Vector3(off.x, off.y, off.z) : new THREE.Vector3();
  return { t: k.t, pos: new THREE.Vector3(...k.pos).add(o), target: new THREE.Vector3(...k.target).add(o) };
});
const posCurve = new THREE.CatmullRomCurve3(camKeys.map(k => k.pos), false, 'centripetal');
const tgtCurve = new THREE.CatmullRomCurve3(camKeys.map(k => k.target), false, 'centripetal');
function camU(t) { const n = camKeys.length - 1;
  if (t <= camKeys[0].t) return 0; if (t >= camKeys[n].t) return 1;
  for (let i = 0; i < n; i++) if (t <= camKeys[i + 1].t) { let u = (t - camKeys[i].t) / (camKeys[i + 1].t - camKeys[i].t);
    u = 0.5 - 0.5 * Math.cos(Math.PI * u) * 0.35 + (u - 0.5) * 0.65; // gentle ease, never fully stops
    return (i + u) / n; } }
function updateCamera(t) { const u = camU(t); camera.position.copy(posCurve.getPoint(u)); camera.lookAt(tgtCurve.getPoint(u)); }

// ---------- post-processing ----------
const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.5, 0.85);
composer.addPass(bloom);
const hTilt = new ShaderPass(HorizontalTiltShiftShader), vTilt = new ShaderPass(VerticalTiltShiftShader);
hTilt.uniforms.r.value = vTilt.uniforms.r.value = 0.5;
composer.addPass(hTilt); composer.addPass(vTilt);
composer.addPass(new OutputPass());

// ---------- the one entry point: render the frame at time t ----------
function renderAt(t) {
  const year = keys(TL.year, t);
  updateCamera(t); updateWater(t); updateWorld(year, t); updateOverlay(year, t);
  const ts = keys(TL.tiltShift, t, true);
  hTilt.uniforms.h.value = (2.2 * ts) / W; vTilt.uniforms.v.value = (2.2 * ts) / H;
  composer.render();
}
function dispose() {
  scene.traverse(o => { o.geometry?.dispose?.(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m?.dispose?.()); });
  composer.dispose?.(); renderer.dispose();
}
return { renderAt, dispose };
}
