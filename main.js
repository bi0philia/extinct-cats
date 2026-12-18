// 사라진 고양이들 — 프로토타입 v0 (카스피호랑이 1종)
// 기본: 서식지 자연물(갈대·눈·흙·돌) 입자로 이루어진, 풍화 중인 몸.
// 숨 → 입자가 흩어짐 / 이름 → 입자가 모여 저폴리 몸이 됨 / 쓰다듬기 → 반응.
import * as THREE from 'three';

const $ = s => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rng = mulberry32(20271);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ───────── 종 데이터 ─────────
const SPECIES = [
  { id: 'caspian', model: true, name: '카스피호랑이', sci: 'Panthera tigris virgata', info: '1970~80년대 · 중앙아시아', alias: ['카스피호랑이', '카스피안호랑이', '카스피타이거', '카스피안타이거', '페르시아호랑이'] },
  { id: 'barbary', name: '바바리사자', sci: 'Panthera leo leo', info: '1940년대 · 북아프리카 아틀라스 산맥', alias: ['바바리사자', '바르바리사자', '아틀라스사자'] },
  { id: 'cougar', name: '동부쿠거', sci: 'Puma concolor couguar', info: '2018년 공식 멸종 선언 · 북아메리카 동부', alias: ['동부쿠거', '동부퓨마'] },
  { id: 'amcheetah', name: '아메리카치타', sci: 'Miracinonyx trumani', info: '약 1만 2천 년 전 · 북아메리카 초원', alias: ['아메리카치타'] },
  { id: 'zanzibar', name: '잔지바르표범', sci: 'Panthera pardus adersi', info: '1990년대~2000년대 초 추정 · 탄자니아 잔지바르', alias: ['잔지바르표범', '잔지바르레오파드'] },
  { id: 'taiwan', name: '타이완구름표범', sci: 'Neofelis nebulosa brachyura', info: '2013년 공식 멸종 선언 · 대만 운무림', alias: ['타이완구름표범', '대만구름표범'] },
  { id: 'eujaguar', name: '유럽재규어', sci: 'Panthera gombaszoegensis', info: '약 200만~30만 년 전 · 유럽', alias: ['유럽재규어'] },
  { id: 'cape', name: '케이프사자', sci: 'Panthera leo melanochaita', info: '1850년대 · 남아프리카 케이프주', alias: ['케이프사자'] },
  { id: 'smilodon', name: '검치호', sci: 'Smilodon fatalis', info: '약 1만 년 전 · 북·남아메리카', alias: ['검치호', '스밀로돈'] },
  { id: 'homotherium', name: '호모테리움', sci: 'Homotherium latidens', info: '약 1만 2천 년 전 · 유라시아·아메리카·아프리카', alias: ['호모테리움', '시미터고양이', '시미터캣'] },
  { id: 'gcheetah', name: '자이언트치타', sci: 'Acinonyx pardinensis', info: '약 220만~50만 년 전 · 유라시아', alias: ['자이언트치타'] },
  { id: 'cavelion', name: '동굴사자', sci: 'Panthera spelaea', info: '플라이스토세 말기 · 유라시아 설원', alias: ['동굴사자', '유라시아동굴사자'] },
];

// ───────── 이름 매칭 (자모 단위 유사도) ─────────
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = [...'_ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'].map(c => c === '_' ? '' : c);
function jamo(s) {
  let o = '';
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) { const i = c - 0xAC00; o += CHO[(i / 588) | 0] + JUNG[((i % 588) / 28) | 0] + JONG[i % 28]; } else o += ch;
  }
  return o;
}
const norm = s => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function matchName(text) {
  const t = norm(text); if (!t) return null;
  let best = null;
  for (const sp of SPECIES) for (const al of sp.alias) {
    const a = norm(al);
    let score;
    if (t.includes(a)) score = 0;                       // "카스피 호랑이 나와" 처럼 문장 속에 있어도 허용
    else {
      const ja = jamo(a);
      // 전사가 길면 alias 길이 창으로 훑어 가장 가까운 구간을 사용
      const jt = jamo(t); let d = Infinity;
      if (jt.length <= ja.length + 2) d = lev(jt, ja);
      else for (let i = 0; i + ja.length <= jt.length; i++) d = Math.min(d, lev(jt.slice(i, i + ja.length), ja));
      score = d / ja.length;
    }
    if (!best || score < best.score) best = { sp, score };
  }
  return best && best.score <= 0.2 ? best.sp : null;
}

// ───────── three.js 기본 ─────────
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
const TARGET = new THREE.Vector3(0.45, 1.05, 0);
const CAM_DIR = new THREE.Vector3(0.55, 0.2, 0.82).normalize();
scene.add(new THREE.HemisphereLight(0xe3eef2, 0x8b7b62, 1.25));
const sun = new THREE.DirectionalLight(0xfff0d8, 1.7); sun.position.set(3, 5, 4); scene.add(sun);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const dist = Math.max(8.2, 5.4 / (camera.aspect * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
  camera.position.copy(TARGET).addScaledVector(CAM_DIR, dist);
  // 하단 UI·상단 캡션 때문에 고양이를 가운데보다 살짝 아래로(가로) / 위로(세로)
  camera.lookAt(TARGET.x, TARGET.y + (camera.aspect < 1 ? -0.7 : 0.25), TARGET.z);
  camera.updateProjectionMatrix();
  if (pointsMat) pointsMat.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
}

// ───────── 저폴리 카스피호랑이 ─────────
const SAND = new THREE.Color('#d08a45'), CREAM = new THREE.Color('#efe3cf'), DARK = new THREE.Color('#33261f'), NOSE = new THREE.Color('#b9777a'), EYE = new THREE.Color('#171311');
const catMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, transparent: true, opacity: 0 });
const cat = new THREE.Group(); scene.add(cat);
const meshes = [];
const ico0 = new THREE.IcosahedronGeometry(1, 0), ico1 = new THREE.IcosahedronGeometry(1, 1), ico2 = new THREE.IcosahedronGeometry(1, 2);
const cyl6 = (rt, rb, h) => new THREE.CylinderGeometry(rt, rb, h, 6, 1);
function prep(base) {
  const g = base.index ? base.toNonIndexed() : base.clone();
  g.deleteAttribute('uv');
  return g;
}
function add(parent, base, kind, region, o = {}) {
  const m = new THREE.Mesh(prep(base), catMat);
  if (o.p) m.position.set(...o.p); if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r);
  m.userData = { kind, region }; parent.add(m); meshes.push(m); return m;
}
function group(parent, p = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; }

const torsoG = group(cat, [0, 1.0, 0]);
add(torsoG, ico2, 'body', 'body', { p: [0, 0.05, 0], s: [1.3, 0.58, 0.55] });
add(torsoG, ico2, 'body', 'body', { p: [0.8, 0.0, 0], s: [0.65, 0.62, 0.55] });
add(torsoG, ico2, 'body', 'body', { p: [-0.8, 0.02, 0], s: [0.6, 0.62, 0.58] });
add(torsoG, ico1, 'body', 'body', { p: [1.35, 0.25, 0], s: [0.46, 0.38, 0.38], r: [0, 0, 0.5] });
const headG = group(cat, [1.68, 1.38, 0]);
const head = add(headG, ico1, 'head', 'head', { p: [0.28, 0, 0], s: [0.42, 0.36, 0.4] });
add(headG, ico1, 'muzzle', 'head', { p: [0.62, -0.1, 0], s: [0.27, 0.2, 0.26] });
add(headG, ico0, 'nose', 'head', { p: [0.86, -0.03, 0], s: [0.07, 0.06, 0.09] });
for (const z of [-1, 1]) {
  add(headG, ico1, 'cheek', 'head', { p: [0.25, -0.2, z * 0.33], s: [0.2, 0.2, 0.11] });
}
const ears = [-1, 1].map(z => { const m = add(headG, new THREE.ConeGeometry(0.15, 0.24, 4), 'ear', 'head', { p: [0.1, 0.33, z * 0.25], r: [z * 0.35, 0, 0] }); m.userData.rz = z; return m; });
const eyes = [-1, 1].map(z => add(headG, ico0, 'eye', 'head', { p: [0.55, 0.08, z * 0.2], s: [0.045, 0.045, 0.045] }));
const legs = [];
for (const [x, front] of [[0.95, true], [-0.95, false]]) for (const z of [-1, 1]) {
  if (!front) add(cat, ico1, 'body', 'body', { p: [x, 0.78, z * 0.3], s: [0.34, 0.45, 0.28] });
  legs.push(add(cat, cyl6(front ? 0.17 : 0.14, 0.11, front ? 0.95 : 0.7), 'leg', 'body', { p: [x, front ? 0.5 : 0.36, z * 0.3] }));
  add(cat, ico0, 'pad', 'body', { p: [x + 0.08, 0.075, z * 0.3], s: [0.2, 0.1, 0.15] });
}
const tailRoot = group(cat, [-1.35, 1.12, 0]); tailRoot.rotation.z = -0.15;
const tailSegs = [];
{
  let parent = tailRoot; const len = 0.36;
  for (let i = 0; i < 7; i++) {
    const r0 = 0.11 - i * 0.006, r1 = 0.11 - (i + 1) * 0.006;
    add(parent, cyl6(r1, r0, len), i >= 6 ? 'tailtip' : 'tail', 'tail', { p: [-len / 2, 0, 0], r: [0, 0, Math.PI / 2] });
    const g = group(parent, [-len, 0, 0]); g.rotation.z = 0.2; tailSegs.push(g); parent = g;
  }
}
cat.updateMatrixWorld(true);

// 면(삼각형) 단위 색: 몸통 줄무늬는 흙·갈대결, 배는 눈 색
function faceColor(kind, c, n, h) {
  if (kind === 'nose') return NOSE; if (kind === 'eye') return EYE; if (kind === 'pad') return DARK;
  if (kind === 'muzzle' || kind === 'cheek') return CREAM;
  if (kind === 'ear') return n.y > 0.2 ? DARK : SAND;
  if (kind === 'tailtip') return DARK;
  const belly = n.y < -0.3 && c.y < 1.05;
  if (belly) return CREAM;
  let st;
  if (kind === 'leg') st = Math.sin(c.y * 17 + c.x * 2);
  else if (kind === 'tail') st = Math.sin((c.x + c.y) * 13);
  else if (kind === 'head') st = Math.sin(c.z * 22 + c.y * 3) * (c.y > 1.35 ? 1 : 0.2);
  else st = Math.sin(c.x * 11 + 1.6 * Math.sin(c.y * 5.5 + c.z * 2.5));
  return st + (h - 0.5) * 0.25 > 0.5 ? DARK : SAND;
}
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const worldTris = [];
{
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), n = new THREE.Vector3(), cen = new THREE.Vector3();
  for (const m of meshes) {
    const pos = m.geometry.attributes.position, cols = new Float32Array(pos.count * 3), mw = m.matrixWorld;
    for (let i = 0; i < pos.count; i += 3) {
      va.fromBufferAttribute(pos, i).applyMatrix4(mw); vb.fromBufferAttribute(pos, i + 1).applyMatrix4(mw); vc.fromBufferAttribute(pos, i + 2).applyMatrix4(mw);
      cen.copy(va).add(vb).add(vc).multiplyScalar(1 / 3);
      n.subVectors(vb, va).cross(new THREE.Vector3().subVectors(vc, va)); const area = n.length() / 2; n.normalize();
      // 법선이 몸 바깥을 향하도록 정렬(메시 중심 기준)
      const h = hash3(cen.x, cen.y, cen.z);
      const col = faceColor(m.userData.kind, cen, n, h).clone();
      if (m.userData.kind !== 'eye' && m.userData.kind !== 'nose') col.offsetHSL(0, 0, (h - 0.5) * 0.06);
      for (let k = 0; k < 3; k++) { cols[(i + k) * 3] = col.r; cols[(i + k) * 3 + 1] = col.g; cols[(i + k) * 3 + 2] = col.b; }
      worldTris.push({ a: va.clone(), b: vb.clone(), c: vc.clone(), area, col, region: m.userData.region });
    }
    m.geometry.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
}
// 바닥 그림자
const shadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(40,36,30,.55)'); gr.addColorStop(1, 'rgba(40,36,30,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
})();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.0), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.3, 0.01, 0); scene.add(shadow);

// ───────── 입자: 서식지 자연물 ─────────
const N = 15000;
const PAL = {            // sRGB 0..1 : 눈, 갈대, 흙, 돌
  snow: [0.96, 0.98, 1.0], reed: [0.78, 0.62, 0.36], reedDry: [0.66, 0.55, 0.34], soil: [0.28, 0.2, 0.15], stone: [0.5, 0.53, 0.54],
};
const home = new Float32Array(N * 3), pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
const st = new Uint8Array(N), tm = new Float32Array(N), al = new Float32Array(N), hr = new Float32Array(N), frag = new Float32Array(N), sd = new Float32Array(N);
const aColor = new Float32Array(N * 3), aSize = new Float32Array(N), aType = new Float32Array(N), aRot = new Float32Array(N);
const region = new Uint8Array(N);
const ATT = 0, FLY = 1, SET = 2;
{
  let total = 0; const cum = new Float32Array(worldTris.length);
  worldTris.forEach((t, i) => { total += t.area; cum[i] = total; });
  const pick = r => { let lo = 0, hi = cum.length - 1; r *= total; while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; } return worldTris[lo]; };
  const p = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const t = pick(rng()); let r1 = rng(), r2 = rng(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
    p.copy(t.a).addScaledVector(new THREE.Vector3().subVectors(t.b, t.a), r1).addScaledVector(new THREE.Vector3().subVectors(t.c, t.a), r2);
    home.set([p.x + (rng() - 0.5) * 0.05, p.y + (rng() - 0.5) * 0.05, p.z + (rng() - 0.5) * 0.05], i * 3);
    // 색(린 선형) → 휘도로 자연물 종류 선택
    const lum = 0.2126 * t.col.r + 0.7152 * t.col.g + 0.0722 * t.col.b;
    let type, base;
    const q = rng();
    if (lum > 0.55) { type = q < 0.8 ? 0 : 1; base = type === 0 ? PAL.snow : PAL.reedDry; }
    else if (lum < 0.05) { type = q < 0.6 ? 2 : 3; base = type === 2 ? PAL.soil : PAL.stone; }
    else { type = q < 0.72 ? 1 : q < 0.84 ? 2 : q < 0.94 ? 3 : 0; base = [PAL.snow, PAL.reed, PAL.soil, PAL.stone][type]; if (type === 1 && rng() < 0.4) base = PAL.reedDry; }
    const v = 0.88 + rng() * 0.24;
    aColor.set([clamp(base[0] * v), clamp(base[1] * v), clamp(base[2] * v)], i * 3);
    aType[i] = type; aRot[i] = rng() * Math.PI * 2;
    aSize[i] = (type === 1 ? 0.095 : 0.05) * (0.65 + rng() * 0.9);
    hr[i] = rng(); sd[i] = rng();
    const ex = clamp(Math.abs(p.x - 0.3) / 2.2), ey = clamp((p.y - 0.9) / 0.8);
    frag[i] = clamp(0.55 * ex + 0.35 * ey + rng() * 0.25);
    region[i] = t.region === 'head' ? 1 : t.region === 'tail' ? 2 : 0;
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    al[i] = hr[i] < 0.8 ? 1 : 0; st[i] = ATT;
  }
  for (let i = 0; i < N; i++) { pos[i * 3] = home[i * 3]; pos[i * 3 + 1] = home[i * 3 + 1]; pos[i * 3 + 2] = home[i * 3 + 2]; }
}
const VERT = `
attribute vec3 aColor; attribute float aSize; attribute float aType; attribute float aRot; attribute float aAlpha;
uniform float uScale; uniform float uPR;
varying vec3 vColor; varying float vType; varying float vRot; varying float vAlpha;
void main(){
  vColor=aColor; vType=aType; vRot=aRot; vAlpha=aAlpha;
  vec4 mv=modelViewMatrix*vec4(position,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=max(1.0, aSize*uScale/(-mv.z));
}`;
const FRAG = `
varying vec3 vColor; varying float vType; varying float vRot; varying float vAlpha;
void main(){
  vec2 p=gl_PointCoord*2.0-1.0;
  float c=cos(vRot), s=sin(vRot); p=mat2(c,-s,s,c)*p;
  float a;
  if(vType<0.5){ a=smoothstep(1.0,0.55,length(p)); }
  else if(vType<1.5){ a=smoothstep(1.0,0.8,abs(p.x)*5.0)*smoothstep(1.0,0.92,abs(p.y)); }
  else if(vType<2.5){ a=smoothstep(1.0,0.7,length(p*vec2(1.0,1.15))); }
  else { a=smoothstep(1.0,0.88,max(abs(p.x)*0.866+abs(p.y)*0.5, abs(p.y))); }
  float al=a*vAlpha; if(al<0.01) discard;
  gl_FragColor=vec4(vColor*(0.92+0.08*p.y), al);
}`;
const pointsMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: { uScale: { value: 1000 }, uPR: { value: 1 } } });
const pGeo = new THREE.BufferGeometry();
const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
const alAttr = new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage);
pGeo.setAttribute('position', posAttr); pGeo.setAttribute('aAlpha', alAttr);
pGeo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3)); pGeo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
pGeo.setAttribute('aType', new THREE.BufferAttribute(aType, 1)); pGeo.setAttribute('aRot', new THREE.BufferAttribute(aRot, 1));
const points = new THREE.Points(pGeo, pointsMat); points.frustumCulled = false; scene.add(points);

// 바닥에 흩어진 흙·돌·갈대 조각(정적)
{
  const M = 900, gp = new Float32Array(M * 3), gc = new Float32Array(M * 3), gs = new Float32Array(M), gt = new Float32Array(M), gr = new Float32Array(M), ga = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 8;
    gp.set([0.3 + Math.cos(a) * r * 1.25, 0.005, Math.sin(a) * r], i * 3);
    const q = rng(), type = q < 0.35 ? 1 : q < 0.6 ? 2 : q < 0.85 ? 3 : 0, base = [PAL.snow, PAL.reedDry, PAL.soil, PAL.stone][type], v = 0.9 + rng() * 0.2;
    gc.set([base[0] * v, base[1] * v, base[2] * v], i * 3); gt[i] = type; gs[i] = (type === 1 ? 0.1 : 0.05) * (0.6 + rng()); gr[i] = rng() * 6.28; ga[i] = 0.28 * (1 - r / 9);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(gp, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(gc, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(gs, 1));
  g.setAttribute('aType', new THREE.BufferAttribute(gt, 1)); g.setAttribute('aRot', new THREE.BufferAttribute(gr, 1)); g.setAttribute('aAlpha', new THREE.BufferAttribute(ga, 1));
  const gpnts = new THREE.Points(g, pointsMat); gpnts.frustumCulled = false; scene.add(gpnts);
}

// ───────── 상태 ─────────
const S = {
  mode: 'weathered',      // 'weathered' | 'solid'
  sol: 0,                 // 단단한 몸의 정도 0..1
  integrity: 1,           // 숨에 의해 줄어듦
  tCall: 0, breath: 0, pet: 0, petTarget: 0, region: null, calledAt: 0,
  look: new THREE.Vector2(), species: null,
};
const camFwd = new THREE.Vector3();
function callCat(sp) {
  if (!sp.model) { murmur(sp); return false; }
  S.species = sp; S.mode = 'solid'; S.integrity = 1; S.tCall = 0; S.calledAt = performance.now();
  for (let i = 0; i < N; i++) {
    if (st[i] === FLY) { st[i] = ATT; }
    else if (st[i] === SET || (st[i] === ATT && al[i] < 0.05)) {
      const a = rng() * Math.PI * 2, R = 1.2 + rng() * 3.6;
      pos[i * 3] = 0.3 + Math.cos(a) * R * 1.3; pos[i * 3 + 1] = 0.05 + rng() * 0.5; pos[i * 3 + 2] = Math.sin(a) * R; al[i] = 0; st[i] = ATT;
    }
  }
  setCaption(sp.name, `${sp.sci}`, `${sp.info}`, '쓰다듬어 보세요. 숨을 불면 다시 흩어져요.');
  return true;
}
let murmurT = 0;
function murmur(sp) { murmurT = 2.2; setCaption('…', `${sp.name}의 몸은 아직 이 땅에서 모이지 못했어요.`, '', ''); }
function setCaption(title, l1, l2, l3) {
  $('#title').textContent = title;
  $('#sub').innerHTML = [l1 && `<span class="sci">${l1}</span>`, l2, l3 && `<span style="opacity:.75">${l3}</span>`].filter(Boolean).join('<br>');
}

// ───────── 시뮬레이션 ─────────
let meshOp = 0;   // 단단한 몸의 현재 불투명도(입자 투명도와 맞교환)
function simulate(dt, t) {
  const solid = S.mode === 'solid';
  const vis = solid ? 1.0 : 0.8;
  const detachMul = (REDUCED ? 0.3 : 1) * (solid ? 0.12 : 1);
  const wob = REDUCED ? 0 : 0.018 * (1 - 0.65 * S.sol);
  const k = solid ? lerp(1.4, 9, smooth(0, 3.2, S.tCall)) : 9;
  const kk = 1 - Math.exp(-k * dt);
  const drag = Math.exp(-0.5 * dt), fadeIn = Math.min(1, 2.2 * dt), fadeFast = Math.min(1, 4 * dt);
  const solMul = 1 - 0.92 * meshOp;
  const b = S.breath, pBlow = b > 0.04 ? 1 - Math.exp(-1.4 * b * dt) : 0;
  const mur = murmurT > 0 ? 1 : 0;
  for (let i = 0; i < N; i++) {
    const i3 = i * 3, s = st[i];
    if (s === ATT) {
      const ph = sd[i] * 6.2832;
      const tx = home[i3] + Math.sin(t * 1.3 + ph) * wob * (1 + mur * 3), ty = home[i3 + 1] + Math.sin(t * 1.1 + ph * 2.0) * wob * (1 + mur * 3), tz = home[i3 + 2] + Math.cos(t * 1.2 + ph * 1.5) * wob * (1 + mur * 3);
      let dx = tx - pos[i3], dy = ty - pos[i3 + 1], dz = tz - pos[i3 + 2];
      if (solid && S.tCall < 3.2) { // 모일 때 소용돌이
        const sw = 0.35 * (1 - smooth(0, 3.2, S.tCall)) * dt; pos[i3] += -dz * sw; pos[i3 + 2] += dx * sw;
      }
      pos[i3] += dx * kk; pos[i3 + 1] += dy * kk; pos[i3 + 2] += dz * kk;
      const target = (hr[i] < vis ? 1 : 0) * solMul;
      al[i] += (target - al[i]) * fadeIn;
      if (al[i] > 0.2) {
        let p = pBlow; const rate = 0.014 * (0.25 + 1.5 * frag[i]) * detachMul;
        if (rng() < rate * dt || (rng() < p)) {
          st[i] = FLY; const sp = 1.2 + rng() * 2.4, bb = 0.5 + b;
          const bl = pBlow > 0 ? sp * bb : 0.15;
          vel[i3] = camFwd.x * bl + (rng() - 0.5) * 0.5 + 0.12; vel[i3 + 1] = (0.25 + rng() * 0.5) * (pBlow > 0 ? bb : 0.3) + camFwd.y * bl; vel[i3 + 2] = camFwd.z * bl + (rng() - 0.5) * 0.5;
        }
      }
    } else if (s === FLY) {
      vel[i3 + 1] -= 0.55 * dt;
      const ph = sd[i] * 20 + t * 0.9; vel[i3] += Math.sin(ph) * 0.25 * dt; vel[i3 + 2] += Math.cos(ph) * 0.25 * dt;
      vel[i3] *= drag; vel[i3 + 1] *= drag; vel[i3 + 2] *= drag;
      pos[i3] += vel[i3] * dt; pos[i3 + 1] += vel[i3 + 1] * dt; pos[i3 + 2] += vel[i3 + 2] * dt;
      al[i] += (1 - al[i]) * fadeFast;
      if (pos[i3 + 1] <= 0.02) { pos[i3 + 1] = 0.02; st[i] = SET; tm[i] = 2 + rng() * 6; vel[i3] = vel[i3 + 1] = vel[i3 + 2] = 0; }
    } else { // SET
      tm[i] -= dt; al[i] = Math.min(al[i], clamp(tm[i] / 1.5));
      if (tm[i] <= 0) { st[i] = ATT; pos[i3] = home[i3]; pos[i3 + 1] = home[i3 + 1]; pos[i3 + 2] = home[i3 + 2]; al[i] = 0; }
    }
  }
  alAttr.array.set(al); alAttr.needsUpdate = true; posAttr.needsUpdate = true;
}

// ───────── 몸 애니메이션 / 쓰다듬기 ─────────
let purr = null;
function initAudio() {
  if (purr || !(window.AudioContext || window.webkitAudioContext)) return;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 170; bp.Q.value = 0.9;
  const amp = ctx.createGain(); amp.gain.value = 0.5;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 25; const lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg).connect(amp.gain);
  const master = ctx.createGain(); master.gain.value = 0;
  src.connect(bp).connect(amp).connect(master).connect(ctx.destination); src.start(); lfo.start();
  purr = { ctx, master };
}
let lastVib = 0;
function animateCat(dt, t) {
  const pet = S.pet, solid = S.sol > 0.02;
  // 숨쉬기
  torsoG.scale.y = 1 + 0.022 * Math.sin(t * 1.5 * (1 + pet * 0.9));
  torsoG.scale.x = 1 + 0.008 * Math.sin(t * 1.5 * (1 + pet * 0.9) + 0.6);
  // 머리: 시선·쓰다듬기에 기대기
  const yawT = S.look.x * 0.55, pitchT = -S.look.y * 0.22;
  const lean = S.region === 'head' ? pet : 0;
  headG.rotation.y += (yawT * (1 - lean * 0.7) - headG.rotation.y) * Math.min(1, 3 * dt);
  headG.rotation.z += ((pitchT - 0.18 * lean) - headG.rotation.z) * Math.min(1, 3 * dt);
  headG.rotation.x = Math.sin(t * 0.7) * 0.02;
  // 눈 감기·귀 눕기
  const blink = (Math.sin(t * 0.55) > 0.985 ? 0.15 : 1), sq = lean > 0.25 ? 0.12 : blink;
  for (const e of eyes) e.scale.y += (0.045 * sq - e.scale.y) * Math.min(1, 12 * dt);
  const twitch = Math.sin(t * 0.37) > 0.995 ? 0.35 : 0;
  for (const e of ears) e.rotation.z = e.userData.rz * 0.0 + (-(lean * 0.9) - twitch * e.userData.rz * 0.4);
  // 꼬리
  const amp = 0.14 + pet * 0.22 + (S.region === 'tail' ? pet * 0.35 : 0);
  tailRoot.rotation.y = Math.sin(t * (0.9 + pet * 1.6)) * amp * 1.4;
  tailSegs.forEach((g, i) => { g.rotation.y = Math.sin(t * (1.2 + pet) - i * 0.55) * amp * 0.5; });
  // 몸 전체가 손길 쪽으로 살짝 기울기
  cat.rotation.z += ((-S.look.y * 0.02 * pet) - cat.rotation.z) * Math.min(1, 4 * dt);
  // 투명도 / 그림자
  catMat.opacity = smooth(0.0, 1.0, S.sol * smooth(0.3, 0.8, S.integrity));
  catMat.transparent = catMat.opacity < 0.995; catMat.needsUpdate = false;
  meshOp = catMat.opacity;
  cat.visible = catMat.opacity > 0.01;
  shadow.material.opacity = 0.55 * catMat.opacity;
  // 가르랑 소리·진동
  if (purr) {
    const target = solid ? clamp(pet * 1.2) * 0.22 : 0;
    purr.master.gain.setTargetAtTime(target, purr.ctx.currentTime, 0.08);
  }
  if (navigator.vibrate && pet > 0.35 && performance.now() - lastVib > 220) { navigator.vibrate(14); lastVib = performance.now(); }
}

// 포인터
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let ptr = { down: false, x: 0, y: 0, t: 0, over: null };
function hitTest(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(meshes, false)[0];
  return h ? h.object.userData.region : null;
}
canvas.addEventListener('pointerdown', e => {
  initAudio(); if (purr && purr.ctx.state === 'suspended') purr.ctx.resume();
  ptr = { down: true, x: e.clientX, y: e.clientY, t: performance.now(), over: null };
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (S.sol > 0.6) { const r = hitTest(e.clientX, e.clientY); if (r) { S.region = r; S.petTarget = Math.max(S.petTarget, 0.55); } }
});
canvas.addEventListener('pointermove', e => {
  S.look.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (!ptr.down) return;
  const now = performance.now(), dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, v = Math.hypot(dx, dy) / Math.max(8, now - ptr.t);
  ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = now;
  if (S.sol > 0.6) {
    const r = hitTest(e.clientX, e.clientY);
    if (r) { S.region = r; S.petTarget = clamp(0.35 + v * 0.9); } else S.petTarget = 0;
  }
});
const endPtr = () => { ptr.down = false; S.petTarget = 0; };
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);

// ───────── 마이크: 숨 감지 / 이름 인식 ─────────
const mic = { stream: null, ctx: null, an: null, td: null, fd: null, floor: 0.004, on: false };
async function micOn() {
  if (mic.on) return true;
  try {
    mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) { $('#heard').textContent = '마이크를 쓸 수 없어요. 글로 불러 보세요.'; return false; }
  const AC = window.AudioContext || window.webkitAudioContext; mic.ctx = new AC();
  const src = mic.ctx.createMediaStreamSource(mic.stream); mic.an = mic.ctx.createAnalyser(); mic.an.fftSize = 1024; mic.an.smoothingTimeConstant = 0.25;
  src.connect(mic.an); mic.td = new Float32Array(mic.an.fftSize); mic.fd = new Float32Array(mic.an.frequencyBinCount); mic.on = true;
  return true;
}
function micOff() { if (!mic.on) return; mic.stream.getTracks().forEach(t => t.stop()); mic.ctx.close(); mic.on = false; S.breath = 0; $('#meter').classList.remove('on'); }
function readBreath() {
  if (!mic.on) return 0;
  mic.an.getFloatTimeDomainData(mic.td); let sum = 0; for (let i = 0; i < mic.td.length; i++) sum += mic.td[i] * mic.td[i];
  const rms = Math.sqrt(sum / mic.td.length);
  mic.an.getFloatFrequencyData(mic.fd);
  let ls = 0, am = 0, n = 0; for (let i = 3; i < 140; i++) { const m = Math.pow(10, mic.fd[i] / 20) + 1e-9; ls += Math.log(m); am += m; n++; }
  const flat = Math.exp(ls / n) / (am / n);           // 1에 가까울수록 소음(숨), 0에 가까울수록 음성
  mic.floor = Math.min(mic.floor * 1.002, Math.max(0.0015, mic.floor + (rms - mic.floor) * 0.01));
  const level = clamp((rms - mic.floor * 2.2 - 0.006) / 0.07);
  return level * smooth(0.1, 0.28, flat);
}
const bBreath = $('#bBreath'), bVoice = $('#bVoice');
bBreath.addEventListener('click', async () => {
  initAudio();
  if (mic.on) { micOff(); bBreath.setAttribute('aria-pressed', 'false'); return; }
  if (await micOn()) { bBreath.setAttribute('aria-pressed', 'true'); $('#meter').classList.add('on'); $('#heard').textContent = '마이크 가까이에서 후— 하고 불어 보세요.'; }
});
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!SR) bVoice.style.display = 'none';
let rec = null;
bVoice.addEventListener('click', async () => {
  initAudio(); if (!SR) return;
  if (rec) { rec.abort(); return; }
  const wasBreath = mic.on; micOff(); bBreath.setAttribute('aria-pressed', 'false');
  rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = false;
  bVoice.setAttribute('aria-pressed', 'true'); $('#heard').textContent = '듣고 있어요… 이름을 또박또박 불러 주세요.';
  let done = false;
  rec.onresult = ev => {
    const res = ev.results[ev.results.length - 1], alts = [...res].map(a => a.transcript);
    $('#heard').textContent = `들은 말: “${alts[0]}”`;
    for (const a of alts) { const sp = matchName(a); if (sp) { done = true; callCat(sp); rec.stop(); return; } }
    if (res.isFinal && !done) { murmurT = 1.4; $('#heard').textContent = `“${alts[0]}” — 아직 닿지 않았어요. 다시 불러 보세요.`; }
  };
  rec.onerror = ev => { $('#heard').textContent = ev.error === 'not-allowed' ? '마이크 권한이 필요해요. 글로 불러 보세요.' : '잘 들리지 않았어요. 다시 불러 보세요.'; };
  rec.onend = () => { rec = null; bVoice.setAttribute('aria-pressed', 'false'); };
  try { rec.start(); } catch { rec = null; bVoice.setAttribute('aria-pressed', 'false'); }
});

// 글로 부르기 / 목록
const typeForm = $('#typeForm'), typeIn = $('#typeIn');
$('#names').innerHTML = SPECIES.map(s => `<option value="${s.name}">`).join('');
$('#bType').addEventListener('click', () => { typeForm.classList.toggle('on'); if (typeForm.classList.contains('on')) typeIn.focus(); });
typeForm.addEventListener('submit', e => {
  e.preventDefault(); initAudio(); const sp = matchName(typeIn.value);
  if (sp) { callCat(sp); typeIn.value = ''; typeForm.classList.remove('on'); } else { murmurT = 1.4; $('#heard').textContent = `“${typeIn.value}” — 아직 닿지 않았어요. 이름을 다시 확인해 보세요.`; }
});
const listEl = $('#list'); listEl.innerHTML = SPECIES.map(s => s.name).join('<br>');
$('#bList').addEventListener('click', e => { const on = listEl.classList.toggle('on'); e.currentTarget.setAttribute('aria-pressed', on); });

// ───────── 루프 ─────────
let last = performance.now(), T = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  camera.getWorldDirection(camFwd);
  // 숨
  const br = mic.on ? readBreath() : (window.__fakeBreath || 0); S.breath += (br - S.breath) * Math.min(1, 10 * dt);
  const fill = $('#meter i'); if (mic.on) fill.style.width = (S.breath * 100).toFixed(0) + '%';
  if (S.mode === 'solid') {
    S.tCall += dt;
    S.integrity = clamp(S.integrity + (S.breath > 0.06 ? -S.breath * 0.75 : 0.18) * dt);
    if (S.integrity < 0.28) { S.mode = 'weathered'; setCaption('바람에 풀려 가는 몸', '숨을 불어 흩어졌어요.', '', '이름을 다시 불러 보세요.'); S.pet = S.petTarget = 0; }
  }
  const solTarget = S.mode === 'solid' ? 1 : 0;
  S.sol += (solTarget - S.sol) * Math.min(1, (solTarget ? 0.55 : 1.4) * dt);
  S.pet += (S.petTarget - S.pet) * Math.min(1, (S.petTarget > S.pet ? 6 : 1.8) * dt);
  if (S.pet < 0.02) S.region = null;
  if (murmurT > 0) murmurT -= dt;
  simulate(dt, T);
  animateCat(dt, T);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
addEventListener('resize', resize); resize();
requestAnimationFrame(frame);

// 디버그/테스트용
window.__cats = {
  call: name => { const sp = matchName(name); return sp ? callCat(sp) : null; },
  match: t => { const s = matchName(t); return s ? s.name : null; },
  breathe: v => { window.__fakeBreath = v; },
  state: () => ({ mode: S.mode, sol: +S.sol.toFixed(2), integrity: +S.integrity.toFixed(2), pet: +S.pet.toFixed(2), region: S.region, opacity: +catMat.opacity.toFixed(2), flying: st.reduce((a, v) => a + (v === FLY), 0), settled: st.reduce((a, v) => a + (v === SET), 0), visible: al.reduce((a, v) => a + (v > 0.5), 0) }),
  hit: (x, y) => hitTest(x, y),
  project: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
};
