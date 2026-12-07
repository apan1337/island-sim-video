// @ts-nocheck  (imperative three.js; the typed boundary is createWorld / FrameState)
// The 3D world for the episode: ring island, 300 towns, territories, wars, plagues, riots, boats.
// Everything drawn is a pure function of FrameState, so Remotion can render frames in any order.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import { heightAt, hash2, fbm, sstep, mulberry32, R0, SEED } from './terrain';
import { TOWNS, ownerAt, existsAt, isRebel, townPops, frontPoint, rebelsPoint, townByName, capital } from './towns';
import { SIDE_INFO, PLAGUES, REFORMS, activeWar, hasTech, CENTER_ISLE_CLAIM, TECH_YEAR } from '../story/history';
import type { ShotState } from '../story/timeline';

export interface FrameState {
  t: number; year: number; shot: ShotState;
  labels: { name: string; alpha: number }[];
  mapLabels: number;      // 0..1: lagoon / center isle / side names
}
export interface World { render(f: FrameState): void; dispose(): void }

export function createWorld(canvas: HTMLCanvasElement, W: number, H: number): World {
  // ---------- renderer ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const sky = new THREE.Color('#b9dcea');
  { const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256; const cx = cv.getContext('2d');
    const gr = cx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5f9fd0'); gr.addColorStop(0.6, '#b9dcea'); gr.addColorStop(1, '#e8f1ea');
    cx.fillStyle = gr; cx.fillRect(0, 0, 2, 256); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex; }
  scene.fog = new THREE.Fog(sky, 450, 1400);
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.5, 3000);

  scene.add(new THREE.HemisphereLight('#dff1ff', '#6b5a3c', 1.15));
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.6);
  sun.position.set(120, 170, 70); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -125, right: 125, top: 125, bottom: -125, near: 10, far: 500 });
  sun.shadow.bias = -0.0008; scene.add(sun);

  // ---------- terrain ----------
  const C = (h) => new THREE.Color(h);
  const PAL = { deep: C('#1d5f7a'), lagoon: C('#9fd3c4'), seabed: C('#c7b27a'), sand: C('#ecd9a2'), grass1: C('#8dc25d'),
    grass2: C('#76ac4b'), hill: C('#6a9142'), rock: C('#8c8377'), peak: C('#cfc8bb') };
  {
    const g = new THREE.PlaneGeometry(290, 290, 200, 200).toNonIndexed(); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    for (let i = 0; i < p.count; i += 3) {
      const ys = [p.getY(i), p.getY(i + 1), p.getY(i + 2)], h = (ys[0] + ys[1] + ys[2]) / 3, slope = Math.max(...ys) - Math.min(...ys);
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const inLagoon = Math.hypot(cx, cz) < R0 - 10, j = hash2(i, 3, SEED);
      if (h < -0.2) c.copy(inLagoon ? PAL.lagoon : PAL.seabed).lerp(PAL.deep, inLagoon ? 0.15 : sstep(-0.2, -6.5, h));
      else if (h < 1.3) c.copy(PAL.sand);
      else if (h < 8) c.copy(j > 0.5 ? PAL.grass1 : PAL.grass2);
      else if (h < 15) c.copy(slope > 2.2 ? PAL.rock : PAL.hill);
      else c.copy(h > 20 ? PAL.peak : PAL.rock);
      c.offsetHSL(0, 0, (j - 0.5) * 0.04);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
    m.receiveShadow = true; m.castShadow = true; scene.add(m);
    const deep = new THREE.PlaneGeometry(5000, 5000); deep.rotateX(-Math.PI / 2); deep.translate(0, -8.1, 0);
    scene.add(new THREE.Mesh(deep, new THREE.MeshStandardMaterial({ color: PAL.deep, roughness: 1 })));
  }

  // ---------- water ----------
  const waterGeo = new THREE.PlaneGeometry(1400, 1400, 140, 140); waterGeo.rotateX(-Math.PI / 2);
  const waterBase = Float32Array.from(waterGeo.attributes.position.array);
  scene.add(new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ color: '#2f9fc4', transparent: true, opacity: 0.74, flatShading: true, roughness: 0.25 })));
  function updateWater(t) {
    const p = waterGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = waterBase[i * 3], z = waterBase[i * 3 + 2];
      p.setY(i, 0.3 * Math.sin(x * 0.09 + t * 1.3) + 0.22 * Math.cos(z * 0.11 + t * 1.1 + x * 0.03)); }
    p.needsUpdate = true; waterGeo.computeVertexNormals();
  }

  // ---------- instancing helpers ----------
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
  function inst(geo, mat, n, shadow = true) { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = shadow; m.receiveShadow = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); return m; }
  const hide = (m, i) => { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  const put = (m, i, x, y, z, ry, sx, sy = sx, sz = sx) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };

  // ---------- town buildings ----------
  const SLOTS = 22;
  const slots = TOWNS.map(t => { const r = mulberry32(t.id * 977 + 13), out = [];
    for (let k = 0; k < SLOTS; k++) { const rad = k === 0 ? 0 : 1.05 * Math.sqrt(k) + r() * 0.4, a = k * 2.399 + r() * 0.5;
      out.push({ dx: Math.cos(a) * rad, dz: Math.sin(a) * rad, rot: r() * 6.28, s: 0.85 + r() * 0.3 }); }
    return out; });
  const N_B = TOWNS.length * SLOTS;
  const body = inst(new THREE.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true, roughness: 0.8 }), N_B);
  const roof = inst(new THREE.ConeGeometry(0.78, 0.6, 4).rotateY(Math.PI / 4).translate(0, 0.3, 0), new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true }), N_B);
  const flagPole = inst(new THREE.CylinderGeometry(0.05, 0.05, 2.2).translate(0, 1.1, 0), new THREE.MeshStandardMaterial({ color: '#d9cdb8' }), TOWNS.length, false);
  const flag = inst(new THREE.BoxGeometry(1.0, 0.6, 0.05).translate(0.5, 1.9, 0), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#222' }), TOWNS.length, false);
  const POSTS = 18;
  const post = inst(new THREE.CylinderGeometry(0.16, 0.2, 1.1, 5).translate(0, 0.55, 0), new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true }), TOWNS.length * POSTS);
  const FIELDS = 3;
  const field = inst(new THREE.BoxGeometry(2.6, 0.12, 1.9), new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true }), TOWNS.length * FIELDS, false);

  const COLORS = {
    ten: { wall: C('#dfe7ef'), roof: C('#3f6fb5'), tower: C('#cfe1f5'), post: C('#7c8794') },
    hundred: { wall: C('#efe3c8'), roof: C('#b8692f'), tower: C('#efe3c8'), post: C('#8a6a45') },
  };

  // ---------- trees ----------
  const trees = []; { const r = mulberry32(SEED * 31);
    for (let i = 0; i < 20000 && trees.length < 2600; i++) { const x = (r() - 0.5) * 250, z = (r() - 0.5) * 250, h = heightAt(x, z);
      if (h < 1.8 || h > 14 || fbm(x * 0.05 + 50, z * 0.05, SEED + 21) < 0.45) continue; trees.push({ x, z, y: h, s: 0.6 + r() * 0.6, rot: r() * 6.28 }); } }
  const trunk = inst(new THREE.CylinderGeometry(0.13, 0.17, 0.9, 5).translate(0, 0.45, 0), new THREE.MeshStandardMaterial({ color: '#6b4f33', flatShading: true }), trees.length);
  const crown = inst(new THREE.ConeGeometry(0.85, 2.1, 6).translate(0, 1.8, 0), new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true }), trees.length);
  trees.forEach((tr, i) => crown.setColorAt(i, C('#3f7a3a').offsetHSL((hash2(i, 1, SEED) - 0.5) * 0.05, 0, (hash2(i, 2, SEED) - 0.5) * 0.12)));

  // spatial grid of towns, for "is this point near a town?" lookups
  const CELL = 16, gridKey = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const grid = new Map(); TOWNS.forEach(t => { const k = gridKey(t.x, t.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); });
  function nearTowns(x, z) { const out = []; const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = grid.get(`${cx + i},${cz + j}`); if (l) out.push(...l); } return out; }

  // ---------- territory texture (one texel = nearest claiming town's owner) ----------
  const TS = 256, EXT = 125, texData = new Uint8Array(TS * TS * 4);
  const landTex = new Uint8Array(TS * TS);
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) { const x = -EXT + (i + 0.5) / TS * 2 * EXT, z = -EXT + (j + 0.5) / TS * 2 * EXT; landTex[j * TS + i] = heightAt(x, z) > 0.4 ? 1 : 0; }
  const terrTex = new THREE.DataTexture(texData, TS, TS, THREE.RGBAFormat); terrTex.magFilter = THREE.NearestFilter; terrTex.minFilter = THREE.NearestFilter;
  const CODE = { ten: 1, hundred: 2 };
  function updateTerritory(year, pops) {
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const idx = (j * TS + i) * 4; texData[idx] = 0; texData[idx + 1] = 0;
      if (!landTex[j * TS + i]) continue;
      const x = -EXT + (i + 0.5) / TS * 2 * EXT, z = -EXT + (j + 0.5) / TS * 2 * EXT;
      let best = null, bd = Infinity;
      for (const t of nearTowns(x, z)) { if (!existsAt(t, year)) continue;
        const reach = 7 + 6 * Math.min(1, Math.sqrt(pops[t.id] / 900)), d = Math.hypot(x - t.x, z - t.z);
        if (d < reach && d - reach < bd) { bd = d - reach; best = t; } }
      if (best) { const o = ownerAt(best, year); texData[idx] = CODE[o] + (isRebel(best, year) ? 2 : 0); texData[idx + 1] = 255; }
    }
    terrTex.needsUpdate = true;
  }
  const pal = [C('#000'), C(SIDE_INFO.ten.color), C(SIDE_INFO.hundred.color), C(SIDE_INFO.ten.rebel), C(SIDE_INFO.hundred.rebel)];
  const overlayMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uTex: { value: terrTex }, uPal: { value: pal }, uOpacity: { value: 1 }, uWar: { value: 0 }, uTime: { value: 0 },
      uPlague: { value: new THREE.Vector2() }, uExt: { value: EXT }, uTexel: { value: 1 / TS } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D uTex; uniform vec3 uPal[5]; uniform float uOpacity, uWar, uTime, uExt, uTexel; uniform vec2 uPlague; varying vec3 vW;
      float code(vec2 uv){ vec4 c = texture2D(uTex, uv); return c.g > .5 ? floor(c.r*255.+.5) : 0.; }
      vec3 col(float c){ return c < .5 ? vec3(0.) : c < 1.5 ? uPal[1] : c < 2.5 ? uPal[2] : c < 3.5 ? uPal[3] : uPal[4]; }
      void main(){
        vec2 uv = (vW.xz + uExt) / (2. * uExt);
        float c = code(uv); if (c < .5) discard;
        float edge = 0., contested = 0.;
        for (int k = 0; k < 8; k++) { float a = float(k) * .7854; vec2 o = vec2(cos(a), sin(a)) * uTexel * 1.3;
          float n = code(uv + o); if (n != c) { edge = 1.; if (n > .5) contested = 1.; } }
        vec3 base = col(c);
        float side = mod(c - 1., 2.); // 0 = ten family, 1 = hundred family
        float plague = side < .5 ? uPlague.x : uPlague.y;
        base = mix(base, vec3(.45, .75, .2), plague * (.55 + .25 * sin(uTime * 3. + vW.x * .2)));
        float hatch = .5 + .5 * sin((vW.x + vW.z) * 1.1);
        float a = (.16 + .04 * hatch) * uOpacity;
        vec3 lineCol = mix(base * 1.6 + .15, vec3(1., .25, .15), contested * uWar * (.6 + .4 * sin(uTime * 6.)));
        if (edge > .5) { gl_FragColor = vec4(lineCol, .9 * uOpacity); return; }
        gl_FragColor = vec4(base, a + plague * .25 * uOpacity);
      }` });
  { const g = new THREE.PlaneGeometry(2 * EXT, 2 * EXT, 180, 180); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0, heightAt(p.getX(i), p.getZ(i))) + 0.45);
    const ov = new THREE.Mesh(g, overlayMat); ov.renderOrder = 4; scene.add(ov); }

  // ---------- particles (plague motes, smoke, fire) ----------
  const NP = 3000;
  const part = inst(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.95, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false }), NP, false);
  const smoke = inst(new THREE.IcosahedronGeometry(0.6, 0), new THREE.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: 0.55, depthWrite: false, flatShading: true }), NP, false);
  part.renderOrder = 6; smoke.renderOrder = 5;

  // ---------- boats ----------
  const NBOATS = 10;
  const hull = inst(new THREE.BoxGeometry(1.6, 0.4, 0.6).translate(0, 0.2, 0), new THREE.MeshStandardMaterial({ color: '#6b4a2b', flatShading: true }), NBOATS, false);
  const sail = inst(new THREE.ConeGeometry(0.5, 1.4, 3).translate(0, 1.0, 0), new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true }), NBOATS, false);

  // ---------- labels (sprites) ----------
  function makeLabel(text, size = 46, color = '#fff') {
    const cv = document.createElement('canvas'), cx = cv.getContext('2d'); cx.font = `600 ${size}px "DejaVu Sans", Arial, sans-serif`;
    const w = Math.ceil(cx.measureText(text).width) + 40; cv.width = w; cv.height = size + 30;
    cx.font = `600 ${size}px "DejaVu Sans", Arial, sans-serif`; cx.textBaseline = 'middle'; cx.textAlign = 'center';
    cx.shadowColor = 'rgba(0,0,0,.85)'; cx.shadowBlur = 10; cx.fillStyle = color; cx.fillText(text, w / 2, cv.height / 2);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, sizeAttenuation: false }));
    s.userData.aspect = w / cv.height; s.renderOrder = 10; scene.add(s); return s;
  }
  const townLabels = new Map(); for (const t of TOWNS) if (t.name) { const s = makeLabel(t.name.toUpperCase(), 44); townLabels.set(t.name, { s, t }); }
  const mapLabels = [
    { s: makeLabel('LAGOON', 40, '#e8fbff'), x: 0, z: 42 }, { s: makeLabel('CENTER ISLE', 40), x: 0, z: -14 },
    { s: makeLabel('THE TEN · EAST', 50, SIDE_INFO.ten.color), x: R0 + 6, z: 0 }, { s: makeLabel('THE HUNDRED · WEST', 50, SIDE_INFO.hundred.color), x: -R0 - 6, z: 0 },
  ];
  const setLabel = (s, x, y, z, alpha, h = 0.034) => { s.position.set(x, y, z); s.material.opacity = alpha; s.visible = alpha > 0.01; s.scale.set(h * s.userData.aspect, h, 1); };

  // ---------- world update ----------
  const SICK = C('#7d8a55');
  function plagueLevel(side, year) { let v = 0;
    for (const pl of PLAGUES) { const age = year - pl.year; if (pl.side !== side || age < -0.2 || age > 12) continue;
      v = Math.max(v, sstep(-0.2, 0.6, age) * (1 - sstep(8, 12, age)) * Math.min(1, 0.5 + pl.deaths / 4000)); } return v; }
  function updateWorld(year, t, pops) {
    const sick = { ten: plagueLevel('ten', year), hundred: plagueLevel('hundred', year) };
    // towns
    let bi = 0, pi = 0, fi = 0;
    const ten = SIDE_INFO.ten, hun = SIDE_INFO.hundred;
    const tenRise = 1 + 1.6 * sstep(671, 760, year) + 2.2 * sstep(760, 980, year);
    for (const town of TOWNS) {
      const exists = existsAt(town, year), owner = exists ? ownerAt(town, year) : town.side, rebel = exists && isRebel(town, year);
      const pop = pops[town.id], pal = COLORS[owner];
      const pop01 = Math.min(1, (year - town.founded) / 3);
      const n = exists ? Math.min(SLOTS, Math.max(1, Math.round(1 + Math.sqrt(pop) * 0.62))) : 0;
      for (let k = 0; k < SLOTS; k++, bi++) {
        if (k >= n) { hide(body, bi); hide(roof, bi); continue; }
        const sl = slots[town.id][k], x = town.x + sl.dx, z = town.z + sl.dz, y = heightAt(x, z) - 0.15;
        let hgt = 0.75, wdt = 0.85 * sl.s;
        if (owner === 'ten') { hgt *= 1 + (tenRise - 1) * (1.25 - 0.6 * k / SLOTS) * (0.7 + 0.6 * hash2(town.id, k, 3)); wdt *= tenRise > 1.6 ? 0.9 : 1; }
        else if (year > 770) hgt *= 1.15;
        const grow = Math.min(1, pop01 * 3 - k * 0.05);
        put(body, bi, x, y, z, sl.rot, wdt * grow, hgt * grow, wdt * grow);
        const tower = hgt > 1.6;
        const ill = sick[owner] * (hash2(town.id, 3, 3) < 0.75 ? 0.75 : 0.2);
        body.setColorAt(bi, tmpC.copy(tower ? pal.tower : pal.wall).offsetHSL(0, 0, (hash2(town.id, k, 5) - 0.5) * 0.08).lerp(SICK, ill * 0.6));
        if (tower) hide(roof, bi);
        else { put(roof, bi, x, y + hgt * grow, z, sl.rot, wdt * grow, grow, wdt * grow);
          roof.setColorAt(bi, tmpC.copy(pal.roof).offsetHSL(0, 0, (hash2(town.id, k, 6) - 0.5) * 0.1).lerp(SICK, ill)); }
      }
      // flag
      if (exists) { put(flagPole, town.id, town.x + 0.4, town.y, town.z + 0.4, Math.sin(t * 2 + town.id) * 0.3, 1);
        put(flag, town.id, town.x + 0.4, town.y, town.z + 0.4, Math.sin(t * 2 + town.id) * 0.3, 1);
        flag.setColorAt(town.id, C(rebel ? SIDE_INFO[owner].rebel : SIDE_INFO[owner].color)); }
      else { hide(flagPole, town.id); hide(flag, town.id); }
      // walls
      const walled = exists && year >= town.walledFrom, wr = 1.4 + Math.sqrt(n) * 1.15;
      for (let k = 0; k < POSTS; k++, pi++) {
        if (!walled) { hide(post, pi); continue; }
        const a = k / POSTS * Math.PI * 2, px = town.x + Math.cos(a) * wr, pz = town.z + Math.sin(a) * wr, h = heightAt(px, pz);
        if (h < 0.6) { hide(post, pi); continue; }
        put(post, pi, px, h - 0.1, pz, a, 1, owner === 'ten' && year > 600 ? 1.5 : 1); post.setColorAt(pi, pal.post);
      }
      // fields
      for (let k = 0; k < FIELDS; k++, fi++) {
        const want = owner === 'hundred' ? 3 : 1;
        if (!exists || k >= want || year - town.founded < 4) { hide(field, fi); continue; }
        const a = hash2(town.id, k, 9) * 6.28, rr = wr + 2.2, fx = town.x + Math.cos(a) * rr, fz = town.z + Math.sin(a) * rr, h = heightAt(fx, fz);
        if (h < 0.8) { hide(field, fi); continue; }
        put(field, fi, fx, h + 0.05, fz, a, 1); field.setColorAt(fi, C(hash2(town.id, k, 10) > 0.5 ? '#e8c75a' : '#b7cf55'));
      }
    }
    // trees: cleared around towns
    trees.forEach((tr, i) => {
      let keep = 1;
      for (const town of nearTowns(tr.x, tr.z)) { if (!existsAt(town, year)) continue;
        const clear = 4.5 + Math.sqrt(Math.max(pops[town.id], 1)) * 0.33; if (Math.hypot(tr.x - town.x, tr.z - town.z) < clear) { keep = 0; break; } }
      const sway = Math.sin(t * 1.4 + i) * 0.03;
      dummy.position.set(tr.x, tr.y, tr.z); dummy.rotation.set(sway, tr.rot, sway); dummy.scale.setScalar(tr.s * keep); dummy.updateMatrix();
      trunk.setMatrixAt(i, dummy.matrix); crown.setMatrixAt(i, dummy.matrix);
    });
    for (const m of [body, roof, flagPole, flag, post, field, trunk, crown]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  function updateParticles(year, t, pops) {
    let n = 0, ns = 0;
    const emit = (x, y, z, s, col) => { if (n >= NP) return; put(part, n, x, y, z, t * 2 + n, s); part.setColorAt(n, tmpC.set(col)); n++; };
    const puff = (x, y, z, s, col) => { if (ns >= NP) return; put(smoke, ns, x, y, z, t + ns, s); smoke.setColorAt(ns, tmpC.set(col)); ns++; };
    // plague: green motes rising over the stricken side's towns
    const plague = { ten: 0, hundred: 0 };
    for (const pl of PLAGUES) {
      const age = year - pl.year; if (age < -0.2 || age > 12) continue;
      const k = sstep(-0.2, 0.6, age) * (1 - sstep(8, 12, age)); plague[pl.side] = Math.max(plague[pl.side], k * Math.min(1, 0.5 + pl.deaths / 4000));
      for (const town of TOWNS) { if (!existsAt(town, year) || ownerAt(town, year) !== pl.side || hash2(town.id, pl.year, 1) > 0.55 * k + 0.1) continue;
        for (let m = 0; m < 3; m++) { const ph = (t * 0.35 + hash2(town.id, m, pl.year)) % 1;
          emit(town.x + (hash2(town.id, m, 2) - 0.5) * 4, town.y + 1 + ph * 7, town.z + (hash2(town.id, m, 3) - 0.5) * 4, 1.9 * (1 - ph) * k, '#9dff3a'); } }
    }
    // war: smoke + fire on frontier towns
    const war = activeWar(year);
    if (war) {
      const k = sstep(war.start, war.start + 1, year) * (1 - sstep(war.end - 1, war.end, year));
      const front = [];
      for (const a of TOWNS) { if (!existsAt(a, year) || a.center) continue; const oa = ownerAt(a, year);
        for (const b of nearTowns(a.x, a.z)) if (existsAt(b, year) && ownerAt(b, year) !== oa && Math.hypot(a.x - b.x, a.z - b.z) < 15) { front.push(a); break; } }
      for (const town of front) for (let m = 0; m < 6; m++) {
        const ph = (t * 0.45 + hash2(town.id, m, 7)) % 1, fire = m < 2;
        const fx = town.x + (hash2(town.id, m, 8) - 0.5) * 5, fz = town.z + (hash2(town.id, m, 9) - 0.5) * 5;
        if (fire) emit(fx, town.y + 0.8 + ph * 3, fz, 2.2 * (1 - ph * 0.6) * k, ph < 0.5 ? '#ffb347' : '#ff5a36');
        else puff(fx, town.y + 1.5 + ph * 10, fz, (1.3 + ph * 2.4) * k, '#8a8784');
      }
    }
    // riots after failed reforms: fire in the capital and its neighbours
    for (const r of REFORMS) {
      const age = year - r.year; if (r.ok || age < 0 || age > 3) continue;
      const k = 1 - sstep(1.5, 3, age), cap = capital(r.side);
      const near = TOWNS.filter(tw => existsAt(tw, year) && ownerAt(tw, year) === r.side).sort((a, b) => Math.hypot(a.x - cap.x, a.z - cap.z) - Math.hypot(b.x - cap.x, b.z - cap.z)).slice(0, 4);
      for (const town of near) for (let m = 0; m < 8; m++) { const ph = (t * 0.6 + hash2(town.id, m, r.year)) % 1;
        emit(town.x + (hash2(town.id, m, 11) - 0.5) * 3, town.y + 0.6 + ph * 4, town.z + (hash2(town.id, m, 12) - 0.5) * 3, 2.4 * (1 - ph) * k, ph < 0.4 ? '#ffd166' : '#ff6b35'); }
    }
    for (let i = n; i < NP; i++) hide(part, i);
    for (let i = ns; i < NP; i++) hide(smoke, i);
    for (const m of [part, smoke]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    overlayMat.uniforms.uPlague.value.set(plague.ten, plague.hundred);
    overlayMat.uniforms.uWar.value = war ? 1 : 0;
  }

  function updateBoats(year, t) {
    let b = 0;
    const cap = capital('hundred'), isle = TOWNS.find(tw => tw.center && tw.order === 13);
    // the landing: three boats cross the lagoon to the Center Isle
    if (year >= CENTER_ISLE_CLAIM - 2 && year < CENTER_ISLE_CLAIM + 12) for (let k = 0; k < 3; k++, b++) {
      const u = Math.min(1, Math.max(0, (year - (CENTER_ISLE_CLAIM - 2)) / 4 - k * 0.08)), sx = -R0 + 22, sz = (k - 1) * 4;
      const x = sx + (isle.x - 3 - sx) * u, z = sz + (isle.z + (k - 1) * 2 - sz) * u;
      put(hull, b, x, 0.15 + Math.sin(t * 2 + k) * 0.1, z, 0, 1); put(sail, b, x, 0.15, z, 0, 1); sail.setColorAt(b, C(SIDE_INFO.hundred.color));
    }
    // afterwards, boats sail around the lagoon
    for (const side of ['hundred', 'ten']) { const has = hasTech(side, 'Boats', year);
      for (let k = 0; k < 3 && b < NBOATS; k++, b++) {
        if (!has || (side === 'hundred' && year < CENTER_ISLE_CLAIM + 12)) { hide(hull, b); hide(sail, b); continue; }
        const dir = side === 'ten' ? 1 : -1, a = (side === 'ten' ? 0 : Math.PI) + dir * (0.6 * Math.sin(t * 0.05 + k * 2.1) + k * 0.4), rr = 30 + k * 7;
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr; put(hull, b, x, 0.15, z, -a, 1); put(sail, b, x, 0.15, z, -a, 1); sail.setColorAt(b, C(SIDE_INFO[side].color));
      } }
    for (; b < NBOATS; b++) { hide(hull, b); hide(sail, b); }
    for (const m of [hull, sail]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // ---------- camera shots ----------
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function orbit(target, dist, elev, az) { return { pos: v3(target.x + Math.cos(az) * Math.cos(elev) * dist, target.y + Math.sin(elev) * dist, target.z + Math.sin(az) * Math.cos(elev) * dist), target }; }
  const LOOK = { overview: { tilt: 0.25, overlay: 0.9 }, top: { tilt: 0, overlay: 1 }, side: { tilt: 0.7, overlay: 0.65 }, close: { tilt: 1, overlay: 0.35 }, front: { tilt: 0.75, overlay: 1 } };
  function shotPose(shot, since, year) {
    const d = since; // seconds since the shot started: slow drift
    if (shot === 'overview') return { ...orbit(v3(0, 0, 0), 330, 0.68, 1.15 + d * 0.012), ...LOOK.overview };
    if (shot === 'top') return { pos: v3(Math.sin(d * 0.01) * 20, 345, 70), target: v3(0, 0, 4), ...LOOK.top };
    if (shot === 'west') return { ...orbit(v3(-R0 + 8, 0, 0), 145, 0.78, Math.PI * 0.62 + d * 0.01), ...LOOK.side };
    if (shot === 'east') return { ...orbit(v3(R0 - 8, 0, 0), 145, 0.78, Math.PI * 0.38 - d * 0.01), ...LOOK.side };
    if (shot === 'center') return { ...orbit(v3(0, 1, 0), 75, 0.55, 2.2 + d * 0.02), ...LOOK.close };
    if (shot === 'north' || shot === 'south') { const f = frontPoint(year, shot === 'north');
      return { ...orbit(v3(f.x, 1, f.z), 75, 0.72, Math.atan2(f.z, f.x) + 0.35 + d * 0.012), ...LOOK.front }; }
    if (shot === 'rebels') { const r = rebelsPoint(year); return { ...orbit(v3(r.x, 1, r.z), 110, 1.05, Math.atan2(r.z, r.x) + d * 0.01), ...LOOK.side, overlay: 1 }; }
    let town = null;
    if (shot.startsWith('town:')) town = townByName(shot.slice(5));
    if (shot.startsWith('capital:')) town = capital(shot.slice(8));
    if (town) return { ...orbit(v3(town.x, town.y + 1, town.z), 42, 0.55, Math.atan2(town.z, town.x) + 0.5 + d * 0.02), ...LOOK.close };
    return { ...orbit(v3(0, 0, 0), 330, 0.68, 1.15), ...LOOK.overview };
  }
  function updateCamera(f) {
    const a = shotPose(f.shot.prev, f.t - f.shot.tPrev, f.year), b = shotPose(f.shot.cur, f.t - f.shot.tCur, f.year), m = f.shot.mix;
    camera.position.copy(a.pos).lerp(b.pos, m);
    camera.lookAt(a.target.clone().lerp(b.target, m));
    return { tilt: a.tilt + (b.tilt - a.tilt) * m, overlay: a.overlay + (b.overlay - a.overlay) * m };
  }

  // ---------- post-processing ----------
  const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.3, 0.5, 0.88));
  const hTilt = new ShaderPass(HorizontalTiltShiftShader), vTilt = new ShaderPass(VerticalTiltShiftShader);
  hTilt.uniforms.r.value = vTilt.uniforms.r.value = 0.5; composer.addPass(hTilt); composer.addPass(vTilt);
  composer.addPass(new OutputPass());

  let lastYear = NaN, pops = null;
  function render(f: FrameState) {
    const year = Math.max(0, Math.min(1000, f.year));
    // towns and territories only change with the year: skip the rebuild while the year is held
    if (year !== lastYear) { pops = townPops(year); updateWorld(year, f.t, pops); updateTerritory(year, pops); lastYear = year; }
    updateWater(f.t); updateParticles(year, f.t, pops); updateBoats(year, f.t);
    const look = updateCamera(f);
    overlayMat.uniforms.uOpacity.value = look.overlay * (year < 0.5 ? 0.6 : 1); overlayMat.uniforms.uTime.value = f.t;
    hTilt.uniforms.h.value = (2.2 * look.tilt) / W; vTilt.uniforms.v.value = (2.2 * look.tilt) / H;
    // labels
    for (const [name, { s, t }] of townLabels) { const l = f.labels.find(x => x.name === name);
      setLabel(s, t.x, t.y + 6, t.z, l && existsAt(t, year) ? l.alpha : 0); }
    for (const l of mapLabels) setLabel(l.s, l.x, 4, l.z, f.mapLabels, 0.03);
    composer.render();
  }
  function dispose() {
    scene.traverse(o => { o.geometry?.dispose?.(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m?.map?.dispose?.(); m?.dispose?.(); }); });
    terrTex.dispose(); renderer.dispose();
  }
  return { render, dispose };
}
