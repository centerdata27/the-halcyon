// The Halcyon — hotel operations simulation (three.js r147)
{
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ================= SCENARIOS ================= */
const DB = window.HalcyonDB, Cloud = window.HalcyonCloud;
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const DEPTS = window.HALCYON_DEPTS;
const rawFor = d => d.key === 'it' ? window.HALCYON_SCENARIOS : window.HALCYON_DEPT_SC[d.key];
const parseLine = (line, dept) => { const f = line.split('|');
  return { key: dept + ':' + slug(f[1]), dept, cat: f[0], title: f[1], from: f[2], loc: f[3], p: +f[4], min: +f[5], sys: f[6], report: f[7],
    fix: f[8], steps: f[9].split(';'), hours: f[10] || '', resp: f[11] || 'T', cascade: f[12] ? f[12].split(';').filter(Boolean) : [], effect: f[13] || '', enabled: true, custom: false }; };
let SCEN = DEPTS.flatMap(d => rawFor(d).map(l => parseLine(l, d.key)));
const listFor = d => SCEN.filter(s => s.dept === d.key && s.enabled !== false);
const parseSC = list => list.map((sc, i) => ({ ...sc, id: i }));
let DEPT = DEPTS[0], SC = parseSC(listFor(DEPT)), CATS = [...new Set(SC.map(s => s.cat))];
/* ================= BUILDING ================= */
const FH = 4, W = 44, D = 26, TOP = 54 * FH;
const Z = (name, kind, w, dept) => ({ name, kind, w, dept: dept || name });
const FLOORS = [];
const add = (n, title, group, north, south) => FLOORS.push({ n, title, group, north, south });
add(-2, 'Engineering, Security & Data Center', 'Back of house',
  [Z('Security Command Center', 'security', 12, 'Security'), Z('Purchasing & Stores', 'stores', 12, 'Purchasing'), Z('Electrical & UPS', 'ups', 10, 'Engineering'), Z('Telecom Room', 'idf', 10, 'IT')],
  [Z('Data Center', 'server', 14, 'IT'), Z('Engineering', 'workshop', 14), Z('Loading Dock', 'dock', 16, 'Receiving')]);
add(-1, 'Housekeeping, Laundry & HR', 'Back of house',
  [Z('Housekeeping', 'hk', 14), Z('Laundry', 'laundry', 16, 'Housekeeping'), Z('Uniform Room', 'stores', 14, 'Housekeeping')],
  [Z('Human Resources', 'office', 12), Z('Employee Lunch Room', 'lunch', 16, 'All staff'), Z('Time Clock & Lockers', 'lockers', 16, 'Human Resources')]);
add(1, 'Lobby & Front Office', 'Public floors',
  [Z('Lobby Lounge', 'lobby', 16, 'Front Office'), Z('Front Desk', 'desk', 14, 'Front Office'), Z('Concierge', 'desk', 14, 'Front Office')],
  [Z('Bell & Luggage', 'bell', 10, 'Front Office'), Z('Business Center', 'office', 10, 'Front Office'), Z('Guest Relations', 'office', 10, 'Front Office'), Z('Halcyon Boutique', 'retail', 14, 'Retail')]);
add(3, 'Kitchens & In-Room Dining', 'Public floors',
  [Z('Main Kitchen', 'kitchen', 26, 'F&B'), Z('Pastry Kitchen', 'kitchen', 18, 'F&B')],
  [Z('In-Room Dining', 'ird', 16, 'In-Room Dining'), Z('Stewarding', 'kitchen', 14, 'F&B'), Z('F&B Office', 'office', 14, 'F&B')]);
add(36, 'Aurelia Restaurant & Champagne Bar', 'Views & events',
  [Z('Aurelia Restaurant', 'dining', 28, 'F&B'), Z('Champagne Bar', 'bar', 16, 'F&B')],
  [Z('Private Dining', 'privdine', 12, 'F&B'), Z('Aurelia Kitchen', 'kitchen', 10, 'F&B'), Z('Wine Cellar & Host', 'cellar', 22, 'F&B')]);
add(37, 'Grand Ballroom & Events', 'Views & events',
  [Z('Grand Ballroom', 'ballroom', 44, 'Events')],
  [Z('Sales & Catering', 'office', 14, 'Sales'), Z('Event Tech & AV', 'av', 14, 'AV'), Z('Meeting Rooms', 'meeting', 16, 'Events')]);
add(5, 'Spa, Fitness & Pool', 'Public floors',
  [Z('Spa', 'spa', 24), Z('Fitness', 'gym', 20, 'Spa')],
  [Z('Pool', 'pool', 24, 'Spa'), Z('Spa Reception', 'desk', 20, 'Spa')]);
add(6, 'Administrative Offices', 'Offices',
  [Z('Finance & Accounting', 'office', 12, 'Finance'), Z('Revenue Management', 'office', 10, 'Finance'), Z('Marketing & PR', 'office', 12, 'Marketing'), Z('Reservations', 'office', 10, 'Front Office')],
  [Z('Information Technology', 'it', 14, 'IT'), Z('Sales Office', 'office', 10, 'Sales'), Z('Training Room', 'meeting', 10, 'Human Resources'), Z('Quality & Guest Experience', 'office', 10, 'Front Office')]);
for (const n of [2, 4, ...Array.from({ length: 46 }, (_, i) => i + 7).filter(n => n !== 36 && n !== 37)]) {
  const t = n >= 51 ? 'pres' : n >= 45 ? 'suite' : 'room';
  const R = (i, w, rt) => ({ name: (t === 'pres' ? 'Presidential Suite ' : t === 'suite' ? 'Master Suite ' : 'Room ') + (n * 100 + i), kind: t, w, dept: 'Guest', room: n * 100 + i, rtype: rt });
  const svc = [Z('IDF ' + n, 'idf', 4, 'IT'), Z('Pantry', 'pantry', 4, 'Housekeeping')];
  if (t === 'room') add(n, `Rooms ${n * 100 + 1}–${n * 100 + 6}`, 'Guest rooms',
    [R(1, 44 / 3, 'Deluxe Park View'), R(2, 44 / 3, 'Deluxe Park View'), R(3, 44 / 3, 'Deluxe Park View')],
    [...svc, R(4, 12, 'Deluxe City View'), R(5, 12, 'Deluxe City View'), R(6, 12, 'Deluxe City View')]);
  else if (t === 'suite') add(n, `Master Suites ${n * 100 + 1} & ${n * 100 + 2}`, 'Master suites',
    [R(1, 44, 'Park Master Suite')], [...svc, R(2, 36, 'Skyline Master Suite')]);
  else add(n, `Presidential Suites ${n * 100 + 1} & ${n * 100 + 2}`, 'Presidential suites',
    [R(1, 44, 'Presidential Suite · Central Park')], [...svc, R(2, 36, 'Presidential Suite · Skyline')]);
}
add(53, 'Executive Offices', 'Offices',
  [Z('General Manager', 'exec', 14, 'Executive'), Z('Hotel Manager', 'exec', 14, 'Executive'), Z('Boardroom', 'board', 16, 'Executive')],
  [Z('Director of Operations', 'exec', 12, 'Executive'), Z('Executive Assistants', 'office', 12, 'Executive'), Z('Director of Finance', 'exec', 10, 'Finance'), Z('Director of Sales & Marketing', 'exec', 10, 'Marketing')]);
add(54, 'Halcyon Sky Bar & Club Lounge', 'Sky floor',
  [Z('Halcyon Sky Bar', 'bar', 26, 'F&B'), Z('Club Lounge', 'lobby', 18, 'Front Office')],
  [Z('Sky Kitchen', 'kitchen', 14, 'F&B'), Z('Sky Terrace', 'terrace', 30, 'F&B')]);
FLOORS.sort((a, b) => a.n - b.n);
const FL = {}; const ZONES = [];
for (const f of FLOORS) {
  FL[f.n] = f; f.zones = [];
  for (const [band, list] of [['n', f.north], ['s', f.south]]) {
    let x = -W / 2;
    for (const z of list) {
      z.floor = f.n; z.band = band; z.x0 = x; z.x1 = x + z.w; z.cx = x + z.w / 2; z.s = band === 'n' ? -1 : 1;
      z.cz = z.s * 8.5; x += z.w; f.zones.push(z); ZONES.push(z);
    }
  }
}
const ROOMS = ZONES.filter(z => z.room);
const fLabel = n => n < 0 ? 'B' + (-n) : String(n);
const yOf = n => (n > 0 ? n - 1 : n) * FH;
const fIdx = n => n < 0 ? n + 1 : n; // for elevator travel distance
const zoneByName = name => ZONES.filter(z => z.name === name);
const zIn = (z, t) => z.s * (4 + t); // t: metres from corridor wall toward facade
const randPt = z => ({ x: rnd(z.x0 + 1.1, z.x1 - 1.1), z: zIn(z, rnd(1.4, 7.6)) });

/* ================= RENDERER ================= */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 5000);
const controls = new THREE.OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.495;

const mkCanvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const tex = (c, rx = 1, ry = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };

// sky
const skyCanvas = mkCanvas(2, 256, () => {});
const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.encoding = THREE.sRGBEncoding;
scene.background = skyTex;
scene.fog = new THREE.FogExp2(0x2a2f45, 0.00085);
const SKY = [ // hour, top, mid, horizon, glow, day factor
  [0, '#050b17', '#0d1830', '#1f2a44', '#2b3150', 0], [5.5, '#060d1c', '#122041', '#2c3756', '#3a3d5c', 0],
  [6.5, '#22335a', '#5b5f86', '#c98d7a', '#f0b283', .45], [8, '#3f6ea6', '#78a3cf', '#bfd6ea', '#e3edf5', 1],
  [16, '#3d6aa2', '#7aa3cc', '#c4d7e8', '#e8eef3', 1], [17.3, '#2a3f6c', '#6a6688', '#d39a76', '#f2b07a', .55],
  [18.6, '#0f1a35', '#27304f', '#6b5266', '#b0715e', .15], [20, '#060c1a', '#0f1a33', '#222c47', '#2e3352', 0], [24, '#050b17', '#0d1830', '#1f2a44', '#2b3150', 0]];
let dayF = 0;
function applySky(h) {
  let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
  const a = SKY[i], b = SKY[i + 1], k = (h - a[0]) / (b[0] - a[0] || 1);
  const c = j => new THREE.Color(a[j]).lerp(new THREE.Color(b[j]), k);
  const g = skyCanvas.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#' + c(1).getHexString()); gr.addColorStop(.45, '#' + c(2).getHexString());
  gr.addColorStop(.8, '#' + c(3).getHexString()); gr.addColorStop(1, '#' + c(4).getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256); skyTex.needsUpdate = true;
  dayF = a[5] + (b[5] - a[5]) * k;
  scene.fog.color.copy(c(3)).lerp(new THREE.Color(0x101522), 0.35);
  hemi.intensity = 0.45 + dayF * 0.65; sun.intensity = 0.35 + dayF * 1.1;
  sun.color.set(dayF > .8 ? 0xfff4e6 : 0xffc58f);
  const night = 1 - dayF;
  winMats.forEach(m => m.emissiveIntensity = m.userData.alert ? m.emissiveIntensity : 0.25 + night * 1.0);
  cityMat.emissiveIntensity = 0.12 + night * 0.95;
  lampMat.emissiveIntensity = 0.2 + night * 2.2;
  stars.material.opacity = night * 0.9;
  const lum = .32 + dayF * .68;
  parkMat.color.setHex(0x24402a).multiplyScalar(lum); treeMat.color.setRGB(lum, lum, lum); groundMat.color.setHex(0x15181d).multiplyScalar(.6 + dayF * .4);
}

const hemi = new THREE.HemisphereLight(0xb9cbe8, 0x1c1f28, 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd2a1, 0.9); sun.position.set(-400, 260, 220); scene.add(sun);
const inLight = new THREE.DirectionalLight(0xfff1dc, 0.9); inLight.castShadow = true;
inLight.shadow.mapSize.set(2048, 2048);
Object.assign(inLight.shadow.camera, { left: -28, right: 28, top: 20, bottom: -20, near: 1, far: 90 });
inLight.shadow.bias = -0.0006; inLight.visible = false; scene.add(inLight); scene.add(inLight.target);

/* ---------- textures ---------- */
function windowTex(seed, podium) {
  const lit = [];
  const c = mkCanvas(512, 48, (g, w, h) => {
    const bays = 22, bw = w / bays;
    g.fillStyle = podium ? '#b9ab93' : '#1a2836'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < bays; i++) {
      const on = Math.random() < (podium ? .75 : .55); lit.push(on);
      if (podium) { g.fillStyle = on ? '#3a3226' : '#22262b'; g.fillRect(i * bw + 5, 6, bw - 10, h - 14); continue; }
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b4258'); gr.addColorStop(1, '#152230');
      g.fillStyle = gr; g.fillRect(i * bw + 1.5, 2, bw - 3, h - 9);
    }
    g.fillStyle = podium ? '#8e8170' : '#c2a77d'; g.fillRect(0, h - 6, w, 6);
  });
  const e = mkCanvas(512, 48, (g, w, h) => {
    const bays = 22, bw = w / bays; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < bays; i++) if (lit[i]) {
      const warm = ['#ffd59a', '#ffcf8a', '#ffe2b8', '#f7c37a', '#fff0d0'][i % 5];
      g.fillStyle = warm; g.globalAlpha = rnd(.55, 1);
      if (podium) g.fillRect(i * bw + 5, 6, bw - 10, h - 14); else g.fillRect(i * bw + 1.5, 2, bw - 3, h - 9);
    }
    g.globalAlpha = .25; g.fillStyle = '#cdb38a'; g.fillRect(0, h - 6, w, 6);
  });
  return [tex(c), tex(e)];
}
const marbleTex = tex(mkCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#ece6dc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(${ri(110, 150)},${ri(105, 135)},${ri(95, 120)},${rnd(.05, .22)})`; g.lineWidth = rnd(.5, 2.5);
    g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += rnd(-90, 90); y += rnd(-90, 90); g.quadraticCurveTo(x + rnd(-40, 40), y + rnd(-40, 40), x, y); } g.stroke();
  }
  g.strokeStyle = 'rgba(160,140,110,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
}), 8, 5);
const carpetTex = tex(mkCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#163e41'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(205,179,138,.16)'; g.lineWidth = 2;
  for (let i = -w; i < w * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
}), 12, 7);
const woodFloorTex = tex(mkCanvas(256, 256, (g, w, h) => {
  for (let y = 0; y < h; y += 16) for (let x = -ri(0, 60); x < w; x += 90) { g.fillStyle = `hsl(${ri(22, 30)},${ri(35, 45)}%,${ri(24, 32)}%)`; g.fillRect(x, y, 89, 15); }
}), 10, 6);
const concreteTex = tex(mkCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#7c8085'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${rnd(.02, .07)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); }
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.strokeRect(0, 0, w, h);
}), 10, 6);
const rackTex = tex(mkCanvas(64, 128, (g, w, h) => {
  g.fillStyle = '#14181c'; g.fillRect(0, 0, w, h);
  for (let y = 4; y < h - 4; y += 6) { g.fillStyle = '#1f252b'; g.fillRect(4, y, w - 8, 4);
    for (let k = 0; k < 4; k++) { g.fillStyle = pick(['#38e07b', '#38e07b', '#5ab8ff', '#ffb648', '#38e07b']); g.fillRect(8 + k * 6, y + 1, 2, 2); } }
}));
const screenTex = tex(mkCanvas(256, 160, (g, w, h) => {
  g.fillStyle = '#0b1b24'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { g.fillStyle = pick(['#2f8fb3', '#cdb38a', '#45c98a', '#2f8fb3']); g.fillRect(14 + i * 38, h - 20 - rnd(20, 110), 26, 999); }
  g.fillStyle = '#0b1b24'; g.fillRect(0, h - 18, w, 18); g.fillStyle = '#7cc5c9'; g.fillRect(14, 12, 120, 6);
}));
const camTex = tex(mkCanvas(256, 192, (g, w, h) => {
  for (let i = 0; i < 12; i++) { const x = (i % 4) * 64, y = Math.floor(i / 4) * 64; g.fillStyle = `hsl(200,10%,${ri(14, 30)}%)`; g.fillRect(x + 2, y + 2, 60, 60);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 10, y + 30 + ri(-8, 8), ri(14, 40), 14); }
}));

/* ---------- shared materials & geometry ---------- */
const std = o => new THREE.MeshStandardMaterial(o);
const M = {
  marble: std({ map: marbleTex, roughness: .22, metalness: .05 }), carpet: std({ map: carpetTex, roughness: .95 }),
  woodFloor: std({ map: woodFloorTex, roughness: .55 }), concrete: std({ map: concreteTex, roughness: 1 }),
  walnut: std({ color: 0x5b3a26, roughness: .45 }), oak: std({ color: 0x9a7a55, roughness: .55 }),
  brass: std({ color: 0xc9a66b, metalness: .85, roughness: .28 }), wall: std({ color: 0xe8e1d4, roughness: .9 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xcfe4ea, transparent: true, opacity: .16, roughness: .05, metalness: .2, depthWrite: false }),
  dark: std({ color: 0x1b2024, roughness: .6 }), white: std({ color: 0xf5f2ea, roughness: .7 }), linen: std({ color: 0xeee6d8, roughness: .9 }),
  teal: std({ color: 0x154a4d, roughness: .7 }), velvet: std({ color: 0x23484a, roughness: .85 }), plum: std({ color: 0x4e2f3c, roughness: .8 }),
  steel: std({ color: 0xb9c0c6, metalness: .8, roughness: .32 }), leather: std({ color: 0x3a281d, roughness: .55 }), rug: std({ color: 0xbca88a, roughness: 1 }),
  screen: std({ map: screenTex, emissiveMap: screenTex, emissive: 0xffffff, emissiveIntensity: .9 }),
  cams: std({ map: camTex, emissiveMap: camTex, emissive: 0xffffff, emissiveIntensity: .9 }),
  rack: std({ map: rackTex, emissiveMap: rackTex, emissive: 0xffffff, emissiveIntensity: 1 }),
  lamp: std({ color: 0xffe6bd, emissive: 0xffc77a, emissiveIntensity: 1.6 }), leaf: std({ color: 0x3f6c43, roughness: .9 }),
  flower: std({ color: 0xf2d3d6, roughness: .8 }), water: std({ color: 0x2c93ad, emissive: 0x0d5266, emissiveIntensity: .7, roughness: .08, metalness: .3 }),
  fire: std({ color: 0xff9a4a, emissive: 0xff7a2a, emissiveIntensity: 2 }), piano: std({ color: 0x0c0c0e, roughness: .15, metalness: .3 }),
  bottle: std({ color: 0xd8b56a, emissive: 0xcfa255, emissiveIntensity: .8, roughness: .2 }), red: std({ color: 0x7a1f24, roughness: .6 }),
  green: std({ color: 0x2d5a3d }), grey: std({ color: 0x5d646b, roughness: .7 }), cream: std({ color: 0xd9ccb4, roughness: .8 }),
};
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(.5, .5, 1, 20), SPH = new THREE.SphereGeometry(.5, 16, 12);
function prim(g, geo, m, w, h, d, x, y, z, ry = 0, cast = true) {
  const o = new THREE.Mesh(geo, m); o.scale.set(w, h, d); o.position.set(x, y + h / 2, z); o.rotation.y = ry;
  o.castShadow = cast; o.receiveShadow = true; g.add(o); return o;
}
const box = (g, ...a) => prim(g, BOX, ...a);
const cyl = (g, m, r, h, x, y, z) => prim(g, CYL, m, r * 2, h, r * 2, x, y, z);
const sph = (g, m, r, x, y, z) => prim(g, SPH, m, r * 2, r * 2, r * 2, x, y - r, z);

function labelSprite(text, sub, scale = 1) {
  const c = mkCanvas(640, sub ? 168 : 112, (g, w, h) => {
    g.fillStyle = 'rgba(12,34,36,.9)'; g.strokeStyle = 'rgba(205,179,138,.85)'; g.lineWidth = 3;
    const r = 26; g.beginPath(); g.moveTo(r, 2); g.arcTo(w - 2, 2, w - 2, h - 2, r); g.arcTo(w - 2, h - 2, 2, h - 2, r); g.arcTo(2, h - 2, 2, 2, r); g.arcTo(2, 2, w - 2, 2, r); g.fill(); g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#f4efe6'; let fs = 50; g.font = `500 ${fs}px Jost, sans-serif`;
    while (g.measureText(text).width > w - 50 && fs > 26) { fs -= 2; g.font = `500 ${fs}px Jost, sans-serif`; }
    g.fillText(text, w / 2, sub ? 70 : 72);
    if (sub) { g.fillStyle = '#cdb38a'; g.font = '400 34px Jost, sans-serif'; g.fillText(sub, w / 2, 128); }
  });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(5.2 * scale, 5.2 * scale * c.height / c.width, 1); s.renderOrder = 20; return s;
}

/* ================= OUTDOORS ================= */
const outdoor = new THREE.Group(); scene.add(outdoor);
const lampMat = std({ color: 0xffe3b0, emissive: 0xffc06a, emissiveIntensity: 1.5 });
const groundMat = std({ color: 0x15181d, roughness: 1 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), groundMat);
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; outdoor.add(ground);
const flat = (w, d, x, z, m, y = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); outdoor.add(p); return p; };
// Central Park South street, sidewalks, avenues
flat(3000, 12, 0, -21, std({ color: 0x1d2026, roughness: .9 }), 0.01);
flat(3000, 4, 0, -15, std({ color: 0x4a4a4d, roughness: 1 }), 0.02);
flat(3000, 3, 0, -28.5, std({ color: 0x3e4a3e, roughness: 1 }), 0.02);
for (let x = -700; x <= 700; x += 140) if (Math.abs(x) > 60) flat(14, 900, x, 420, std({ color: 0x1d2026 }), 0.012);
// park
const parkMat = std({ color: 0x24402a, roughness: 1 });
const treeMat = std({ roughness: .9 });
flat(1240, 760, 0, -410, parkMat, 0.015);
const lake = flat(1, 1, -150, -330, std({ color: 0x1a3550, roughness: .06, metalness: .55 }), 0.03); lake.geometry = new THREE.CircleGeometry(1, 40); lake.scale.set(130, 70, 1);
const rink = flat(1, 1, 170, -95, std({ color: 0xdfeaf2, emissive: 0x8fb0c8, emissiveIntensity: .25, roughness: .2 }), 0.035); rink.geometry = new THREE.CircleGeometry(1, 32); rink.scale.set(38, 22, 1);
{ // trees in autumn
  const N = 2600, trees = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), treeMat, N);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let k = 0;
  const pal = [0x2f5a35, 0x3c6b3a, 0x2a4d31, 0x8a5a24, 0xb87a2c, 0x9c3f22, 0xc9a24a, 0x4a6b2e];
  while (k < N) {
    const x = rnd(-610, 610), z = rnd(-780, -36);
    if (((x + 150) / 140) ** 2 + ((z + 330) / 78) ** 2 < 1) continue;
    if (((x - 170) / 44) ** 2 + ((z + 95) / 28) ** 2 < 1) continue;
    const s = rnd(3, 6.5); m4.compose(new THREE.Vector3(x, s * 1.1, z), new THREE.Quaternion(), new THREE.Vector3(s, s * 1.15, s));
    trees.setMatrixAt(k, m4); trees.setColorAt(k, col.setHex(pick(pal)).multiplyScalar(rnd(.75, 1.1))); k++;
  }
  outdoor.add(trees);
  const L = 520, lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.45, 6, 4), lampMat, L);
  for (let i = 0; i < L; i++) {
    let x, z; if (i < 150) { x = -740 + i * 10; z = i % 2 ? -15.5 : -27; } else { x = rnd(-600, 600); z = rnd(-770, -40); }
    m4.makeTranslation(x, i < 150 ? 5 : 3.2, z); lamps.setMatrixAt(i, m4);
  }
  outdoor.add(lamps);
}
// city: merged boxes with world-scaled window UVs
const cityTex = (() => {
  const lit = [];
  const draw = emis => mkCanvas(256, 256, (g, w, h) => {
    g.fillStyle = emis ? '#000' : '#232c36'; g.fillRect(0, 0, w, h);
    let i = 0;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 16; c++, i++) {
      if (!emis) lit[i] = Math.random() < .42;
      const x = c * 16, y = r * 25.6;
      if (emis) { if (lit[i]) { g.fillStyle = pick(['#ffd8a0', '#ffe9c4', '#ffc983', '#e8eefc']); g.globalAlpha = rnd(.5, 1); g.fillRect(x + 2, y + 3, 12, 18); } }
      else { g.fillStyle = '#34465a'; g.fillRect(x + 2, y + 3, 12, 18); }
    }
  });
  return [tex(draw(false)), tex(draw(true))];
})();
const cityMat = std({ map: cityTex[0], emissiveMap: cityTex[1], emissive: 0xffffff, emissiveIntensity: 1, roughness: .6, metalness: .2 });
{
  const pos = [], nor = [], uv = [], idx = []; let base = 0;
  const addB = (x, z, w, d, h) => {
    const g = new THREE.BoxGeometry(w, h, d); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    const ou = Math.random(), ov = Math.random();
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i) + x, p.getY(i) + h / 2, p.getZ(i) + z); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      const face = Math.floor(i / 4); // px nx py ny pz nz
      if (face === 2 || face === 3) uv.push(.001, .999); else { const fw = face < 2 ? d : w; uv.push(u.getX(i) * fw / 32 + ou, u.getY(i) * h / 40 + ov); }
    }
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base); base += p.count; g.dispose();
  };
  for (let x = -680; x <= 680; x += 70) for (let z = 40; z <= 760; z += 48) {
    if (Math.abs(x) < 60 && z < 100) continue;
    const dist = Math.hypot(x, z), n = ri(1, 3);
    for (let k = 0; k < n; k++) addB(x + rnd(-14, 14), z + rnd(-6, 6), rnd(16, 30), rnd(16, 30), dist < 220 ? rnd(35, 130) : dist < 450 ? rnd(40, 170) : rnd(25, 110));
  }
  for (const [x, z, h] of [[-260, 220, 285], [300, 260, 250], [420, 120, 230]]) addB(x, z, 18, 18, h);
  for (let x = 50; x < 700; x += rnd(24, 36)) { const lo = x < 180 ? 35 : 60, hi = x < 180 ? 110 : 170; addB(x, 0, rnd(18, 26), 26, rnd(lo, hi)); addB(-x, 0, rnd(18, 26), 26, rnd(lo, hi)); }
  for (let z = -60; z > -780; z -= 34) { addB(660 + rnd(0, 30), z, 26, 28, rnd(50, 130)); addB(-660 - rnd(0, 30), z, 26, 28, rnd(50, 130)); }
  for (let x = -640; x <= 640; x += 30) addB(x, -820 - rnd(0, 60), 24, 26, rnd(30, 95));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  outdoor.add(new THREE.Mesh(geo, cityMat));
}
const stars = (() => {
  const v = []; for (let i = 0; i < 1400; i++) { const t = rnd(0, Math.PI * 2), p = rnd(.05, 1.2); v.push(Math.cos(t) * Math.cos(p) * 2400, Math.sin(p) * 2400, Math.sin(t) * Math.cos(p) * 2400); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .8, fog: false })); scene.add(s); return s;
})();
// traffic on Central Park South
const CARS = 46;
const cars = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 1.35, 1.9), std({ color: 0xffffff, metalness: .55, roughness: .35 }), CARS);
const carData = Array.from({ length: CARS }, (_, i) => ({ x: rnd(-900, 900), lane: i % 2, v: rnd(9, 16) }));
carData.forEach((c, i) => cars.setColorAt(i, new THREE.Color(pick([0xf2c230, 0xf2c230, 0xf2c230, 0x16191e, 0x2b2b30, 0xb8bcc2, 0x5a1d22, 0x1f2f4a]))));
outdoor.add(cars);

/* ================= THE TOWER ================= */
const tower = new THREE.Group(); scene.add(tower);
const winVariants = Array.from({ length: 8 }, (_, i) => windowTex(i, false));
const podVariants = Array.from({ length: 3 }, (_, i) => windowTex(i, true));
const winMats = [], slabs = {};
for (const f of FLOORS) {
  const pod = f.n <= 6;
  const [map, emi] = pod ? pick(podVariants) : pick(winVariants);
  const m = std({ map, emissiveMap: emi, emissive: 0xffffff, emissiveIntensity: 1, roughness: pod ? .8 : .18, metalness: pod ? .05 : .65 });
  m.userData = { base: new THREE.Color(0xffffff) }; winMats.push(m);
  const s = new THREE.Mesh(BOX, m); const ww = pod ? W + 1.2 : W, dd = pod ? D + 1.2 : D;
  s.scale.set(ww, FH - .16, dd); s.position.set(0, yOf(f.n) + FH / 2, 0); s.userData.floor = f.n; s.userData.mat = m;
  tower.add(s); slabs[f.n] = s;
}
const champMetal = std({ color: 0xcdb38a, metalness: .9, roughness: .3, emissive: 0x3a2e1a, emissiveIntensity: .5 });
const bands = new THREE.InstancedMesh(BOX, champMetal, FLOORS.length);
{ const m4 = new THREE.Matrix4(); FLOORS.forEach((f, i) => { const pod = f.n <= 6; m4.compose(new THREE.Vector3(0, yOf(f.n) + FH - .08, 0), new THREE.Quaternion(), new THREE.Vector3((pod ? W + 1.2 : W) + .5, .2, (pod ? D + 1.2 : D) + .5)); bands.setMatrixAt(i, m4); }); }
tower.add(bands);
const fins = [];
for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [-W / 6, -D / 2 - .2], [W / 6, -D / 2 - .2], [-W / 6, D / 2 + .2], [W / 6, D / 2 + .2]]) {
  const f = new THREE.Mesh(BOX, champMetal); f.position.set(x, 0, z); fins.push(f); tower.add(f);
}
function setFins(top) { fins.forEach((f, i) => { const w = i < 4 ? .9 : .35; f.scale.set(w, top - 24, w); f.position.y = 24 + (top - 24) / 2; }); }
setFins(TOP);
const crown = new THREE.Group(); tower.add(crown);
{
  const gl = std({ color: 0x1b2a38, metalness: .7, roughness: .15, emissive: 0xcdb38a, emissiveIntensity: .12 });
  const glow = std({ color: 0xffe2a8, emissive: 0xffcf7a, emissiveIntensity: 1.6 });
  box(crown, gl, W - 4, 6, D - 4, 0, TOP, 0, 0, false); box(crown, champMetal, W - 3.4, .35, D - 3.4, 0, TOP + 6, 0, 0, false);
  box(crown, gl, W - 13, 7, D - 10, 0, TOP + 6.3, 0, 0, false); box(crown, champMetal, W - 12.4, .35, D - 9.4, 0, TOP + 13.3, 0, 0, false);
  box(crown, glow, W - 22, 9, D - 16, 0, TOP + 13.6, 0, 0, false);
  cyl(crown, champMetal, .7, 34, 0, TOP + 22.6, 0);
  const beacon = sph(crown, std({ color: 0xff3030, emissive: 0xff2020, emissiveIntensity: 3 }), .9, 0, TOP + 57.5, 0); crown.userData.beacon = beacon;
  // entrance canopy and porte-cochère on Central Park South
  box(tower, champMetal, 13, .5, 5, -14, 4.6, -D / 2 - 3.2, 0, false);
  box(tower, lampMat, 12, .1, 4.4, -14, 4.5, -D / 2 - 3.2, 0, false);
  for (const x of [-20, -8]) cyl(tower, champMetal, .2, 4.6, x, 0, -D / 2 - 5.4);
}
let sign = null;
function makeSign() {
  const c = mkCanvas(1024, 160, (g, w, h) => { g.textAlign = 'center'; g.fillStyle = '#e7d0a0'; g.font = '600 112px "Cormorant Garamond", Georgia, serif'; g.fillText('THE  HALCYON', w / 2, 118); });
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.9), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
  sign.position.set(-14, 6.1, -D / 2 - 5.75); sign.rotation.y = Math.PI; tower.add(sign);
}
const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xcdb38a, transparent: true, opacity: .35 }));
ghost.visible = false; scene.add(ghost);

/* ================= PEOPLE ================= */
const UNIFORM = { IT: 0x1f3a5f, Engineering: 0x5d6670, Security: 0x16181b, Housekeeping: 0x7f9b80, 'F&B': 0x24262a, Kitchen: 0xf3f0ea,
  'In-Room Dining': 0x2b2f35, 'Front Office': 0x0f5458, Executive: 0x34383f, Finance: 0x46577a, Marketing: 0x6e4256, Sales: 0x4f4677,
  'Human Resources': 0x76683f, Spa: 0xd9cbb7, AV: 0x2c2c38, Events: 0x2a2d33, Purchasing: 0x6b5a45, Receiving: 0x6a5a3a, Retail: 0x3d3540 };
const SKIN = [0xf1d2b6, 0xd9a882, 0xb37c55, 0x8a5a3c, 0x5e3b27, 0xe8c09a];
const HAIR = [0x1d1612, 0x3a2618, 0x6b4a2b, 0xb08a52, 0x2a2a2a, 0x8c8c8c];
const matCache = {};
const cm = c => matCache[c] || (matCache[c] = std({ color: c, roughness: .7 }));
const bodyG = new THREE.CapsuleGeometry(.21, .62, 4, 10), headG = new THREE.SphereGeometry(.16, 14, 10), hairG = new THREE.SphereGeometry(.168, 14, 8, 0, Math.PI * 2, 0, Math.PI * .55);
const FIRST = ['Ana', 'Luis', 'Grace', 'Omar', 'Sofia', 'Daniel', 'Mei', 'Carlos', 'Aisha', 'Tom', 'Elena', 'Kwame', 'Rosa', 'Ivan', 'Nora', 'Diego', 'Yuki', 'Hannah', 'Malik', 'Camila', 'Peter', 'Fatima', 'Julien', 'Leah', 'Rafael', 'Zoe', 'Victor', 'Amara', 'Ben', 'Lucia'];
const LAST = 'ABCDEFGHJKLMNPRSTVW'.split('');
function makePerson(color, opts = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(bodyG, cm(color)); body.position.y = .62; body.castShadow = true; g.add(body);
  if (opts.accent) { const a = new THREE.Mesh(new THREE.TorusGeometry(.2, .025, 6, 16), M.brass); a.rotation.x = Math.PI / 2; a.position.y = 1.0; g.add(a); }
  const head = new THREE.Mesh(headG, cm(pick(SKIN))); head.position.y = 1.34; head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(hairG, cm(pick(HAIR))); hair.position.y = 1.36; g.add(hair);
  g.userData.body = body; return g;
}
const LUNCH_DEPTS = ['Housekeeping', 'Housekeeping', 'Front Office', 'F&B', 'Kitchen', 'Kitchen', 'Engineering', 'Security', 'IT', 'Finance', 'Sales', 'Spa', 'In-Room Dining', 'Human Resources', 'Marketing'];
const ROLE = { lunch: 'Team member', office: 'Coordinator', exec: 'Director', it: 'IT', desk: 'Agent', lobby: 'Guest', dining: 'Server', bar: 'Bartender', kitchen: 'Chef de partie',
  ird: 'In-room dining runner', ballroom: 'Banquet captain', spa: 'Therapist', gym: 'Guest', pool: 'Lifeguard', security: 'Security officer', stores: 'Storekeeper',
  workshop: 'Engineer', dock: 'Receiving clerk', hk: 'Housekeeping supervisor', laundry: 'Laundry attendant', cafeteria: 'Team member', lockers: 'Team member',
  retail: 'Boutique associate', cellar: 'Sommelier', privdine: 'Server', bell: 'Bell attendant', av: 'AV technician', meeting: 'Planner', board: 'Executive', terrace: 'Guest' };

/* ================= ENTRANCE: doormen, cars and arriving guests ================= */
const ENT_X = -14, CURB_Z = -17.4, DOOR_Z = -13.7;
const street = new THREE.Group(); outdoor.add(street);
const headMat = std({ color: 0xffffff, emissive: 0xfff4dd, emissiveIntensity: 2 }), tailMat = std({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 1.6 });
{
  const rd = new THREE.Group(); rd.position.set(ENT_X, 0, -13.6); street.add(rd);
  const gm = new THREE.MeshStandardMaterial({ color: 0xcfe4ea, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3, 28, 1, true), gm); shell.position.y = 1.5; rd.add(shell);
  cyl(rd, champMetal, 1.6, .25, 0, 3, 0); cyl(rd, champMetal, 1.6, .06, 0, 0, 0);
  const wings = new THREE.Group(); wings.position.y = 1.5; rd.add(wings); street.userData.wings = wings;
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(BOX, gm); p.scale.set(1.45, 2.8, .05); const a = i * Math.PI / 2; p.position.set(Math.cos(a) * .72, 0, Math.sin(a) * .72); p.rotation.y = -a; wings.add(p); }
  box(street, M.red, 3, .03, 3.4, ENT_X, 0, -15.6, 0, false);
  for (const dx of [-4.6, 4.6]) { box(street, M.dark, 1.1, .9, 1.1, ENT_X + dx, 0, -14.4); sph(street, M.leaf, .85, ENT_X + dx, 2.4, -14.4); }
}
function topHat(p) { const h = new THREE.Mesh(CYL, cm(0x101012)); h.scale.set(.3, .3, .3); h.position.y = 1.6; p.add(h); const b = new THREE.Mesh(CYL, cm(0x101012)); b.scale.set(.46, .03, .46); b.position.y = 1.46; p.add(b); }
const doormen = [['Luis', -2.4], ['Walter', 2.4]].map(([nm, dx]) => {
  const p = makePerson(0x1c3a2d, { accent: true }); topHat(p); p.position.set(ENT_X + dx, 0, -15.9); p.rotation.y = Math.PI; street.add(p);
  p.userData.info = { name: nm, role: 'Doorman', dept: 'Front Office', status: 'Greeting arrivals at the entrance' };
  return { mesh: p, home: { x: ENT_X + dx, z: -15.9 }, path: [] };
});
const bell = (() => { const p = makePerson(0x0f5458, { accent: true }); p.position.set(ENT_X - 5.6, 0, -15.2); p.rotation.y = Math.PI; street.add(p);
  const cart = new THREE.Group(); box(cart, M.brass, 1.1, .08, 1.6, 0, .3, 0); box(cart, M.brass, .05, 1.7, .05, -.5, .3, -.75); box(cart, M.brass, .05, 1.7, .05, .5, .3, -.75); box(cart, M.brass, 1.1, .05, .05, 0, 2, -.75); box(cart, M.leather, .7, .55, .9, 0, .38, .1);
  cart.position.set(ENT_X - 6.6, 0, -15.2); street.add(cart);
  p.userData.info = { name: 'Andrés', role: 'Bell attendant', dept: 'Front Office', status: 'Ready with the luggage cart' }; return p; })();
const COATS = [0x7a2e35, 0x2f3d5c, 0x3d4a3a, 0x8a7558, 0x1e1e22, 0xc9b9a6, 0x5a4a6a, 0x4b3a2a];
const PARTIES = ['The Laurent party', 'Ms. Okonkwo', 'The Tanaka family', 'Mr. Alvarez', 'Ms. Bennett', 'Dr. Haddad', 'Mr. Moreau', 'Ms. Rossi', 'The Whitfield family', 'Mr. Castillo'];
const CARCOL = [0x0b0b0d, 0x16191e, 0x23252a, 0x0f1520, 0x2b2b30];
function makeCar(suv) {
  const g = new THREE.Group(), m = std({ color: suv ? 0x07080a : pick(CARCOL), metalness: .75, roughness: .22 });
  if (suv) { box(g, m, 5.4, 1.15, 2.2, 0, .35, 0, 0, false); box(g, std({ color: 0x05080c, metalness: .6, roughness: .06 }), 3.8, .85, 2.05, -.3, 1.5, 0, 0, false); }
  else { box(g, m, 5, .85, 2, 0, .35, 0, 0, false); box(g, std({ color: 0x0e151d, metalness: .6, roughness: .08 }), 2.8, .7, 1.8, -.25, 1.2, 0, 0, false); }
  for (const z of [-.68, .68]) { box(g, headMat, .06, .16, .34, 2.52, .78, z, 0, false); box(g, tailMat, .06, .16, .34, -2.52, .8, z, 0, false); }
  for (const [x, z] of [[1.6, .95], [1.6, -.95], [-1.6, .95], [-1.6, -.95]]) { const w = new THREE.Mesh(CYL, M.dark); w.scale.set(.74, .28, .74); w.rotation.x = Math.PI / 2; w.position.set(x, .37, z); g.add(w); }
  return g;
}
function walker(info, luggage) {
  const p = makePerson(pick(COATS));
  if (luggage) { const l = new THREE.Mesh(BOX, cm(pick([0x2b2b2b, 0x6b4a2b, 0xc9b48a, 0x3a4a5a]))); l.scale.set(.42, .62, .26); l.position.set(.4, .31, -.18); p.add(l); }
  p.userData.info = info; street.add(p); return p;
}
const evs = []; let nextEv = 1.5;
function stepTo(o, dt, sp = 1.35) {
  const q = o.path[0]; if (!q) return true;
  const m = o.mesh.position, dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz), st = sp * dt;
  if (d > .01) o.mesh.rotation.y = Math.atan2(dx, dz);
  if (d <= st) { m.x = q.x; m.z = q.z; o.path.shift(); } else { m.x += dx / d * st; m.z += dz / d * st; }
  m.y = Math.abs(Math.sin(real * 8)) * .04; return !o.path.length;
}
function spawnCar(force, party, suv) {
  const kind = force || (Math.random() < .72 ? 'arrive' : 'depart'), car = makeCar(suv); car.position.set(-220, 0, CURB_Z); street.add(car);
  const ev = { kind, car, x: -220, v: 18, phase: 'approach', t: 0, people: [], party: party || pick(PARTIES) };
  if (kind === 'depart') { const n = ri(1, 2); for (let i = 0; i < n; i++) { const p = walker({ name: ev.party, role: 'Departing guest', dept: 'Guest', status: 'Heading to their car' }, true);
    p.position.set(ENT_X, 0, DOOR_Z - .3); ev.people.push({ mesh: p, path: [{ x: ENT_X + rnd(-.6, .6), z: -15.6 }, { x: ENT_X + .4 + i * .7, z: CURB_Z + 1.15 }], delay: i * .8 }); } }
  evs.push(ev);
}
const curbFree = () => evs.every(e => e.phase === 'leave' && e.x > ENT_X + 16);
function updateStreet(dt) {
  street.userData.wings.rotation.y += dt * .5;
  nextEv -= dt; if (nextEv <= 0 && curbFree() && !VIPS.some(v => (v.status === 'Arriving' && S.t >= v.eta) || (v.status === 'In house' && v.departs && S.t >= v.departs))) { spawnCar(); nextEv = rnd(10, 26); }
  const D0 = doormen[0];
  for (const ev of evs) {
    if (ev.phase === 'approach') {
      const rem = ENT_X + .6 - ev.x; ev.v = Math.min(18, Math.max(.7, rem * .9)); ev.x += ev.v * dt;
      if (rem < .06) { ev.x = ENT_X + .6; ev.phase = 'stopped'; ev.t = 0; D0.path = [{ x: ev.x + 1.1, z: CURB_Z + 1.25 }]; }
    } else if (ev.phase === 'stopped') {
      ev.t += dt;
      if (ev.vip && !ev.spawned && ev.t > 1.2) { ev.spawned = true; spawnVipPeople(ev); }
      if (ev.kind === 'arrive' && ev.t > 1.6 && !ev.spawned) {
        ev.spawned = true; const n = ri(1, 3);
        for (let i = 0; i < n; i++) { const p = walker({ name: ev.party, role: 'Arriving guest', dept: 'Guest', status: 'On the way to check in' }, Math.random() < .8);
          p.position.set(ev.x - .6 + i * .7, 0, CURB_Z + 1.05); p.visible = false;
          ev.people.push({ mesh: p, path: [{ x: ENT_X + rnd(-.8, .8), z: -15.5 }, { x: ENT_X + rnd(-.3, .3), z: DOOR_Z - .2 }], delay: .3 + i * .7 }); }
      }
      const allDone = ev.people.every(o => o.done);
      if ((ev.kind === 'depart' && allDone && ev.t > 1.5) || (ev.kind === 'arrive' && ev.spawned && allDone && ev.t > (ev.vip ? 7 : 4))) { ev.phase = 'leave'; D0.path = [{ x: D0.home.x, z: D0.home.z }]; if (ev.paps) { ev.paps.forEach(p => street.remove(p.mesh)); ev.paps = null; } }
    } else { ev.v = Math.min(18, ev.v + 5 * dt); ev.x += ev.v * dt; if (ev.x > 440) ev.gone = true; }
    ev.car.position.x = ev.x; if (ev.extra) ev.extra.forEach(o => o.car.position.set(ev.x + o.dx, 0, CURB_Z));
    if (ev.paps) ev.paps.forEach(p => { p.flash.visible = Math.random() < .07; p.mesh.rotation.y = Math.atan2(ev.x - p.mesh.position.x, CURB_Z - p.mesh.position.z); });
    for (const o of ev.people) {
      if (o.done) continue; if (o.delay > 0) { o.delay -= dt; continue; } o.mesh.visible = true;
      if (stepTo(o, dt)) {
        if (ev.kind === 'depart') { if (ev.phase !== 'stopped' || ev.t < 1) continue; }
        o.done = true; street.remove(o.mesh); if (ev.kind === 'arrive') guestEntered(o.mesh.userData.info, o.vip);
        if (o.vip) { o.vip.status = 'In house'; say(`VIP: ${o.vip.name} is in the building and on the way up to ${roomLabel(o.vip)}.`, 0); dirtyVip = true; }
      }
    }
  }
  for (let i = evs.length - 1; i >= 0; i--) if (evs[i].gone) { street.remove(evs[i].car); (evs[i].extra || []).forEach(o => street.remove(o.car)); evs.splice(i, 1); }
  for (const d of doormen) { if (d.path.length) stepTo(d, dt, 1.7); else { d.mesh.rotation.y = Math.PI; d.mesh.position.y = 0; } }
}
function guestEntered(info, vip) {
  if (viewFloor !== 1 || !interior) return;
  const y = yOf(1) + .12, p = vip ? makeVipPerson(vip) : makePerson(pick(COATS)); p.position.set(ENT_X + 1.5, y, -12.3); interior.add(p);
  p.userData.info = { ...info, status: 'Checking in at the front desk' };
  const dx = rnd(-3.5, 5.5);
  ambient.push({ mesh: p, y, speed: 1.3, path: [{ x: ENT_X + 2, z: -5 }, { x: dx, z: -4.9 }, { x: dx, z: -6.3 }],
    then: a => { a.wait = rnd(4, 7); a.mesh.rotation.y = Math.PI; a.mesh.userData.info.status = 'Heading up to their room'; a.path = [{ x: dx, z: -4.6 }, { x: rnd(-2.5, 2.5), z: -3.0 }]; a.then = null; } });
}

/* ================= VIPs AND SPECIAL GUESTS ================= */
const T0 = 16.5 * 60;
const VIPS = [
  { name: 'President Elena Varga', short: 'Pres. Varga', who: 'Visiting head of state and delegation', level: 'VIP 1', room: 5101, status: 'Arriving', eta: T0 + 60, detail: 3, coat: 0x1d2433,
    notes: ['Motorcade arrives on Central Park South', 'Hold elevator 1 on arrival', 'No photos in public areas'], prep: { fo: 'VIP arriving in 15 minutes', sec: 'Head of state motorcade', hk: 'VIP suite not ready, guest in lobby' } },
  { name: 'Princess Noor Al-Rashid', short: 'Princess Noor', who: 'Royal family, staying two weeks', level: 'VIP 1', room: 5102, status: 'In house', detail: 2, coat: 0x4a2f4a,
    notes: ['Halal menu', 'Female butler requested', 'Private elevator access'] },
  { name: 'The Halvorsen family', short: 'Halvorsens', who: "The hotel's owners", level: 'VIP 1', room: 5202, status: 'In house', coat: 0x2f3d5c,
    notes: ['Everything must be perfect', 'Private dinner at 8 pm', 'GM greets personally'] },
  { name: 'Ms. Lark', short: 'Ms. Lark', who: 'Award-winning singer, traveling under an alias', level: 'VIP 1', room: 5201, status: 'Arriving', eta: T0 + 150, detail: 1, paparazzi: true, coat: 0x7a2e35,
    notes: ['Alias only, never her real name', 'No calls put through', 'Paparazzi expected at the entrance'], prep: { fo: 'Celebrity privacy request', sec: 'Paparazzi at the entrance' } },
  { name: 'Daniel Okafor-Reyes', short: 'D. Okafor-Reyes', who: 'Tech company CEO', level: 'VIP 2', room: 4801, status: 'In house', coat: 0x22262c,
    notes: ['Needs a private secure network', 'Double espresso at 5:30 am', 'Spanish speaker'] },
  { name: 'Marcus Bell', short: 'Marcus Bell', who: 'Pro basketball star', level: 'VIP 2', room: 5001, status: 'In house', departs: 1440 + 12 * 60, coat: 0x3d4a3a,
    notes: ['Extra-long bed', 'Gym access at 5 am', 'Late checkout approved'] },
  { name: 'Ambassador Kenji Sato', short: 'Amb. Sato', who: 'Ambassador to the United Nations', level: 'VIP 2', room: 4701, status: 'Arriving', eta: T0 + 270, detail: 1, coat: 0x1e1e22,
    notes: ['Diplomatic plates at the curb', 'Green tea in the room', 'Quiet floor'], prep: { fo: 'VIP arriving in 15 minutes' } },
  { name: 'Ingrid Solberg', short: 'Ingrid Solberg', who: 'Film director shooting in the city', level: 'VIP 2', room: 4901, status: 'In house', coat: 0x5a4a6a,
    notes: ['Works late, do not disturb until noon', 'Blackout curtains checked'] },
  { name: 'Mr. & Mrs. Castellanos', short: 'Castellanos', who: 'Honeymooners', level: 'VIP 3', room: 4601, status: 'Arriving', eta: T0 + 105, coat: 0x8a7558,
    notes: ['Champagne and rose petals on arrival', 'Handwritten card from the GM'], prep: { fb: 'Champagne for an anniversary', hk: 'Turndown before dinner' } },
  { name: 'Mrs. Margaret Whitfield', short: 'Mrs. Whitfield', who: 'Returning guest, 42nd stay', level: 'VIP 2', room: 2201, status: 'In house', departs: 1440 + 11 * 60, coat: 0x6b4a5a,
    notes: ['Always the same park view room', 'Allergic to feathers', 'Afternoon tea at 4'] },
  { name: 'Guest in room 3104', short: 'Room 3104', who: 'Suspected restaurant critic, dining incognito', level: 'VIP 3', room: 3104, status: 'In house', coat: 0x2b2b30,
    notes: ['Booked Aurelia at 8 pm', 'Do not let on that we know'] },
  { name: 'The Morales family', short: 'Morales family', who: 'Celebrating a quinceañera', level: 'VIP 3', room: 3001, status: 'In house', coat: 0x7a3a2a,
    notes: ['Spanish-speaking butler', 'Birthday cake at 7 pm', 'Photos on the Sky Terrace'] },
  { name: 'Mr. Thomas Greene', short: 'Mr. Greene', who: 'Guest who uses a wheelchair', level: 'Special care', room: 701, status: 'In house', coat: 0x3a4a5a,
    notes: ['Accessible room with roll-in shower', 'Lower the closet rail', 'Evacuation plan briefed to security'] },
];
const VIP_POOL = [
  ['Céline Arnaud', 'Fashion designer in town for an event', 'VIP 2', ['Still water only', 'Steamer in the room']], ['James Whitaker', 'Bestselling author on a book tour', 'VIP 3', ['Signed books for the concierge']],
  ['Sofia Lindqvist', 'Olympic gold medalist', 'VIP 2', ['Early gym access', 'High-protein room service']], ['Mr. Gray', 'Film star traveling under an alias', 'VIP 1', ['Alias only', 'Paparazzi expected'], true],
  ['Mr. & Mrs. Patel', 'Loyalty members, 25th stay', 'VIP 3', ['Upgrade if possible', 'Welcome amenity']], ['Mrs. Evelyn Brooks', 'Celebrating her 100th birthday', 'Special care', ['Wheelchair accessible room', 'Birthday cake at 7 pm']],
  ['Dr. Amir Haddad', 'Visiting surgeon speaking at a conference', 'VIP 3', ['Quiet room', 'Car to the hospital at 6 am']], ['Raymond Cho', 'Investment fund founder', 'VIP 2', ['Private meeting room', 'Secure Wi-Fi']]];
let dirtyVip = true, nextVip = T0 + rnd(360, 540);
const roomZone = v => ROOMS.find(r => r.room === v.room);
const roomLabel = v => { const z = roomZone(v); return z.rtype + ' · ' + z.room; };
const vipColor = v => v.level === 'VIP 1' ? '#f2d58f' : v.level === 'VIP 2' ? '#cdb38a' : v.level === 'Special care' ? '#9fd0c8' : '#9fc6c9';
function makeVipPerson(v) {
  const p = makePerson(v.coat || 0x2b2d33, { accent: true });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .05, 8, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(vipColor(v)) })); ring.rotation.x = Math.PI / 2; ring.position.y = .05; p.add(ring);
  const lbl = labelSprite('★ ' + v.short, v.level, .55); lbl.position.y = 2.35; p.add(lbl);
  p.userData.info = { name: v.name, role: v.who, dept: v.level, status: v.notes[0] }; return p;
}
function makeAgentPerson(info) { const p = makePerson(0x0b0c0f); const e = new THREE.Mesh(BOX, cm(0x111111)); e.scale.set(.05, .08, .05); e.position.set(.17, 1.36, 0); p.add(e); p.userData.info = info; return p; }
function spawnVipPeople(ev) {
  const v = ev.vip, n = v.detail || 0;
  for (let i = 0; i < n; i++) { const p = makeAgentPerson({ name: 'Protective agent', role: `${v.short}'s security detail`, dept: 'Close protection', status: 'Clearing the route to the door' }); street.add(p);
    p.position.set(ev.x - 1 + i * .8, 0, CURB_Z + 1.05); ev.people.push({ mesh: p, path: [{ x: ENT_X - 1.6 + i * 1.6, z: -15.2 }, { x: ENT_X + rnd(-.3, .3), z: DOOR_Z - .2 }], delay: i * .25 }); }
  const vp = makeVipPerson(v); vp.userData.info.status = 'Arriving at The Halcyon'; street.add(vp); vp.position.set(ev.x, 0, CURB_Z + 1.05); vp.visible = false;
  ev.people.push({ mesh: vp, path: [{ x: ENT_X, z: -15.6 }, { x: ENT_X, z: DOOR_Z - .2 }], delay: n ? 1.4 : .4, vip: v });
  if (v.paparazzi) { ev.paps = [];
    for (const dx of [-8.4, -7, -5.8, 5.8, 7.2, 8.6]) { const p = makePerson(pick([0x2b2b2b, 0x4a4a4a, 0x3a2f28])); const cam = new THREE.Mesh(BOX, cm(0x111111)); cam.scale.set(.22, .16, .2); cam.position.set(0, 1.35, .22); p.add(cam);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); fl.scale.set(1.6, 1.6, 1); fl.position.set(0, 1.4, .4); fl.visible = false; p.add(fl);
      p.position.set(ENT_X + dx, 0, -16.4 + rnd(-.4, .4)); p.userData.info = { name: 'Photographer', role: 'Paparazzi', dept: 'Press', status: `Trying to get a shot of ${v.short}` }; street.add(p); ev.paps.push({ mesh: p, flash: fl }); } }
}
const glowTex = (() => { const c = mkCanvas(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,250,230,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); const t = new THREE.CanvasTexture(c); return t; })();
function spawnVipArrival(v) {
  const main = makeCar(true); street.add(main); main.position.set(-230, 0, CURB_Z);
  const ev = { kind: 'arrive', vip: v, car: main, x: -230, v: 18, phase: 'approach', t: 0, people: [], party: v.name, extra: [] };
  if ((v.detail || 0) >= 3) for (const dx of [-11, 11]) { const c = makeCar(true); street.add(c); ev.extra.push({ car: c, dx }); }
  evs.push(ev); v.status = 'Arriving now'; dirtyVip = true;
  say(`VIP arrival: ${v.name}${(v.detail || 0) >= 3 ? "'s motorcade is pulling up on Central Park South" : ' is pulling up at the entrance'}.`, 0);
  toast(`★ VIP arriving now: ${v.name}. Press Entrance to watch.`);
}
function vipTick() {
  for (const v of VIPS) {
    if (v.status === 'Arriving' && v.prep && !v.prepped && S.t >= v.eta - 20) { v.prepped = true; const t = v.prep[DEPT.key]; if (t) { const sc = SC.find(x => x.title === t); if (sc) { const tk = createTicket(sc, v.room); if (tk) { tk.vip = v; tk.p = Math.max(1, sc.p - 1); log(tk, `VIP prep for ${v.name} (${v.level}), arriving ${fmtT(v.eta)}.`); } } } }
    if (v.status === 'Arriving' && S.t >= v.eta && curbFree()) spawnVipArrival(v);
    if (v.status === 'In house' && v.departs && S.t >= v.departs && curbFree()) { v.status = 'Departed'; dirtyVip = true; spawnCar('depart', v.name, v.level === 'VIP 1'); say(`VIP departure: ${v.name} checked out of ${roomLabel(v)}.`, 0); if (viewFloor === roomZone(v).floor) buildInterior(viewFloor); }
  }
  if (S.t > nextVip) {
    nextVip = S.t + rnd(360, 600);
    const used = new Set(VIPS.filter(v => v.status !== 'Departed').map(v => v.room)), t = pick(VIP_POOL);
    const pool = ROOMS.filter(r => !used.has(r.room) && (t[2] === 'VIP 1' ? r.kind === 'pres' : t[2] === 'VIP 2' ? r.kind === 'suite' : r.kind === 'room' && r.rtype.includes('Park')));
    if (pool.length) { const z = pick(pool); VIPS.push({ name: t[0], short: t[0].replace(/^(Mrs?\.|Dr\.) /, ''), who: t[1], level: t[2], room: z.room, status: 'Arriving', eta: S.t + rnd(30, 90), notes: t[3], paparazzi: !!t[4], detail: t[2] === 'VIP 1' ? 1 : 0, coat: pick(COATS), departs: S.t + rnd(1440, 2880), prep: { fo: 'VIP arriving in 15 minutes' } });
      dirtyVip = true; say(`New VIP booking: ${t[0]} (${t[2]}) arrives soon in ${z.rtype} ${z.room}.`, 0); }
  }
  for (let i = VIPS.length - 1; i >= 0; i--) if (VIPS[i].status === 'Departed' && S.t - (VIPS[i].departs || 0) > 240) VIPS.splice(i, 1);
}
// gold stars on the tower for VIP rooms
const starTex = (() => { const c = mkCanvas(96, 96, (g) => { g.fillStyle = '#f2d58f'; g.strokeStyle = '#3a2e1a'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 42, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(48 + Math.cos(a) * r, 50 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
const vipStars = new THREE.Group(); scene.add(vipStars);
function syncVipStars() {
  vipStars.visible = viewFloor == null;
  if (!dirtyVip) return; dirtyVip = false;
  while (vipStars.children.length) vipStars.remove(vipStars.children[0]);
  for (const v of VIPS) { if (v.status !== 'In house') continue; const z = roomZone(v);
    const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); st.scale.set(4.2, 4.2, 1);
    st.position.set(z.cx, yOf(z.floor) + 2, z.band === 'n' ? -D / 2 - 1.6 : D / 2 + 1.6); vipStars.add(st); }
  renderDir();
}
function spawnFloorVips(g, n, y) {
  for (const v of VIPS) {
    if (v.status !== 'In house') continue; const z = roomZone(v); if (z.floor !== n) continue;
    const p = makeVipPerson(v), pt = randPt(z); p.position.set(pt.x, y, pt.z); g.add(p);
    ambient.push({ mesh: p, zone: z, y, target: randPt(z), wait: rnd(1, 4), speed: 1 });
    for (let i = 0; i < (v.detail || 0) && i < 2; i++) { const a = makeAgentPerson({ name: 'Protective agent', role: `${v.short}'s security detail`, dept: 'Close protection', status: 'Standing post outside the suite' });
      a.position.set(z.cx + (i ? 1.4 : -1.4), y, z.s * 3.3); a.rotation.y = z.s > 0 ? Math.PI : 0; g.add(a); ambient.push({ mesh: a, seat: true, base: a.rotation.y, t: rnd(0, 6) }); }
    if (z.kind === 'pres') { const b = makePerson(0x111114, { accent: true }); b.position.set(z.x1 - 3, y, zIn(z, 2)); g.add(b); b.userData.info = { name: pick(FIRST) + ' ' + pick(LAST) + '.', role: 'Butler', dept: 'Front Office', status: `Looking after ${v.short}` }; ambient.push({ mesh: b, zone: z, y, target: randPt(z), wait: 3, speed: 1 }); }
  }
}

/* ================= INTERIORS ================= */
let interior = null; const ambient = [];
function floorMat(f) {
  if (f.n < 0) return M.concrete;
  if (f.group === 'Guest rooms') return M.carpet;
  if (f.n === 36 || f.n === 54) return M.woodFloor;
  if (f.n === 3) return M.concrete;
  return M.marble;
}
function plant(g, x, y, z, s = 1) { cyl(g, M.dark, .28 * s, .5 * s, x, y, z); sph(g, M.leaf, .55 * s, x, y + 1.4 * s, z); }
function chair(g, x, y, z, m = M.velvet) { box(g, m, .55, .45, .55, x, y, z); }
function desk(g, x, y, z, rot, seats, s) {
  box(g, M.walnut, 1.7, .06, .8, x, y + .72, z, rot); box(g, M.walnut, .08, .72, .7, x - .78, y, z); box(g, M.walnut, .08, .72, .7, x + .78, y, z);
  box(g, M.screen, .7, .42, .04, x, y + .82, z + s * .2, 0, false); chair(g, x, y, z - s * .75, M.dark);
  if (seats) seats.push({ x, z: z - s * .75, face: s > 0 ? 0 : Math.PI });
}
let workstation = null, eomWall = null;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const simDate = () => new Date(2026, 10, 30 + Math.floor(S.t / 1440));
const monthLabel = d => MONTHS[d.getMonth()] + ' ' + d.getFullYear();
const EOM_WHY = ['Turned 18 rooms on a sold-out Saturday with zero callbacks', 'Calmed a VIP arrival that went sideways and turned it into a five-star review', 'Fixed a guest emergency at 3 am without being asked', 'Named in 14 guest reviews this month', 'Trained four new hires while covering double shifts', 'Spotted a safety hazard before anyone got hurt', 'Remembers every regular guest by name', 'Stayed late through the holiday rush every night'];
const EOM0 = [['November 2026', 'Grace Mensah', 'Room Attendant', 'Housekeeping', 0], ['October 2026', 'Darnell Hayes', 'Bell Captain', 'Front Office', 1], ['September 2026', 'Joe Esposito', 'Plumber', 'Engineering', 2],
  ['August 2026', 'Nadia Haddad', 'Security Officer', 'Security', 5], ['July 2026', 'Sam Rivera', 'IT Support Specialist', 'IT', 2], ['June 2026', 'Bianca Russo', 'In-Room Dining Captain', 'In-Room Dining', 3], ['May 2026', 'Hélène Dubois', 'Chief Concierge', 'Front Office', 6]]
  .map(([month, name, role, dept, w]) => ({ month, name, role, dept, why: EOM_WHY[w] }));
const eomCanvas = document.createElement('canvas'); eomCanvas.width = 1024; eomCanvas.height = 400;
const eomTex = new THREE.CanvasTexture(eomCanvas); eomTex.encoding = THREE.sRGBEncoding; eomTex.anisotropy = 4;
function drawEOM() {
  const g = eomCanvas.getContext('2d'), W = 1024, H = 400, list = S.eom;
  g.fillStyle = '#123336'; g.fillRect(0, 0, W, H); g.strokeStyle = '#cdb38a'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
  g.textAlign = 'center'; g.fillStyle = '#e7d8bd'; g.font = '600 40px "Cormorant Garamond", Georgia, serif'; g.fillText('Employees of the Month', W / 2, 56);
  const face = (x, y, r, dept) => { g.fillStyle = '#' + new THREE.Color(UNIFORM[dept] || 0x34383f).getHexString(); g.beginPath(); g.arc(x, y + r * .55, r * .95, Math.PI, 0); g.fill();
    g.fillStyle = '#d9a882'; g.beginPath(); g.arc(x, y - r * .25, r * .5, 0, 7); g.fill(); g.strokeStyle = '#cdb38a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r * 1.12, 0, 7); g.stroke(); };
  const cur = list[0];
  g.fillStyle = 'rgba(205,179,138,.14)'; g.fillRect(28, 78, 360, 300); g.strokeStyle = '#cdb38a'; g.lineWidth = 3; g.strokeRect(28, 78, 360, 300);
  face(208, 160, 52, cur.dept);
  g.fillStyle = '#cdb38a'; g.font = '500 20px Jost, sans-serif'; g.fillText(cur.month.toUpperCase(), 208, 248);
  g.fillStyle = '#f4efe6'; g.font = '600 32px "Cormorant Garamond", Georgia, serif'; g.fillText(cur.name, 208, 284);
  g.fillStyle = '#9fb1af'; g.font = '400 18px Jost, sans-serif'; g.fillText(cur.role + ' · ' + cur.dept, 208, 310);
  g.fillStyle = '#d9d3c7'; g.font = 'italic 400 16px Jost, sans-serif';
  const words = cur.why.split(' '); let line = '', ly = 340; for (const w of words) { if (g.measureText(line + w).width > 320) { g.fillText(line.trim(), 208, ly); line = ''; ly += 20; } line += w + ' '; } g.fillText(line.trim(), 208, ly);
  list.slice(1, 7).forEach((e, i) => { const cx = 470 + (i % 3) * 185, cy = 92 + Math.floor(i / 3) * 148;
    g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(cx - 80, cy, 160, 136); g.strokeStyle = 'rgba(205,179,138,.6)'; g.lineWidth = 2; g.strokeRect(cx - 80, cy, 160, 136);
    face(cx, cy + 42, 24, e.dept);
    g.fillStyle = '#cdb38a'; g.font = '500 13px Jost, sans-serif'; g.fillText(e.month, cx, cy + 90);
    g.fillStyle = '#f4efe6'; g.font = '600 19px "Cormorant Garamond", Georgia, serif'; g.fillText(e.name, cx, cy + 110);
    g.fillStyle = '#9fb1af'; g.font = '400 12px Jost, sans-serif'; g.fillText(e.dept, cx, cy + 127); });
  eomTex.needsUpdate = true;
}
function announceEOM(byHR) {
  const month = monthLabel(simDate());
  const team = responders.filter(a => !a.player && !a.leaving);
  let w;
  if (team.length && Math.random() < .45) { const a = pick(team); w = { name: a.name, role: a.role, dept: a.dept }; }
  else { const d = pick(Object.keys(JOBS)), job = pick(JOBS[d]); w = { name: newName(), role: job.replace(/(^|\s)\S/g, c => c.toUpperCase()), dept: d }; }
  Object.assign(w, { month, why: pick(EOM_WHY) });
  if (S.eom[0].month === month) S.eom[0] = w; else S.eom.unshift(w);
  S.eom.length = Math.min(S.eom.length, 7); drawEOM();
  peopleLog(`Employee of the Month for ${month}: ${w.name}, ${w.role} in ${w.dept}.${byHR ? ' Announced at lunch and hung on the wall of fame.' : ''}`);
}
function buildEOMWall(g, x, y, z, s) {
  box(g, M.walnut, 9.6, 3.9, .14, x, y, z, 0, false); box(g, M.brass, 9.7, .08, .2, x, y + 3.9, z, 0, false);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.52), new THREE.MeshStandardMaterial({ map: eomTex, emissiveMap: eomTex, emissive: 0xffffff, emissiveIntensity: .35, roughness: .6 }));
  p.position.set(x, y + 1.98, z - s * .09); p.rotation.y = s > 0 ? Math.PI : 0; p.userData.eom = true; g.add(p); eomWall = p;
}
function buildWorkstation(g, x, y, z, s) {
  const w = new THREE.Group(); w.position.set(x, y, z); g.add(w); workstation = w; w.userData.workstation = true;
  const glow = std({ color: 0xcdb38a, emissive: 0xcdb38a, emissiveIntensity: 1.2 });
  box(w, M.walnut, 3, .08, 1, 0, .74, 0); box(w, M.walnut, 2.8, .74, .9, 0, 0, 0);
  for (const [dx, r] of [[-.95, .35], [0, 0], [.95, -.35]]) box(w, M.screen, .9, .55, .05, dx, .86, s * .3, r * s);
  box(w, glow, 3.1, .05, 1.1, 0, .8, 0, 0, false); chair(w, 0, 0, -s * .8, M.leather);
  const lbl = labelSprite(DEPT.key === 'it' ? 'Kevin Delacruz' : 'IT Director', DEPT.key === 'it' ? 'Director of IT' : 'Workstation', 1); lbl.position.set(0, 3, 0); w.add(lbl);
}
function furnish(g, z, y, f) {
  const { x0, x1, s, cx, w } = z, zz = t => zIn(z, t), seats = [], walk = [];
  const K = z.kind;
  if (K === 'office' || K === 'it') {
    const cols = Math.max(1, Math.floor((w - 1.6) / 2.6));
    for (const r of (K === 'it' ? [6.4] : [3.2, 6.4])) for (let c = 0; c < cols; c++) desk(g, x0 + .8 + (c + .5) * (w - 1.6) / cols, y, zz(r), 0, seats, s);
    plant(g, x0 + .6, y, zz(8.4)); plant(g, x1 - .6, y, zz(8.4));
    box(g, M.white, .9, 1, .6, x1 - .8, y, zz(1));
    if (K === 'it') { box(g, M.screen, 4.5, 1.6, .08, cx, y + 1.2, zz(8.8), 0, false); box(g, M.rack, .7, 2, 1, x0 + .7, y, zz(1)); buildWorkstation(g, x1 - 2.6, y, zz(1.8), s); }
  } else if (K === 'exec') {
    box(g, M.rug, w - 3, .02, 5, cx, y, zz(5.2), 0, false);
    box(g, M.walnut, 2.6, .08, 1.1, cx, y + .74, zz(6.2)); box(g, M.walnut, 2.4, .7, .9, cx, y, zz(6.3));
    box(g, M.screen, .8, .45, .04, cx, y + .82, zz(6.6), 0, false);
    chair(g, cx, y, zz(7.2), M.leather); seats.push({ x: cx, z: zz(7.2), face: s > 0 ? Math.PI : 0 });
    chair(g, cx - .8, y, zz(4.9)); chair(g, cx + .8, y, zz(4.9));
    box(g, M.velvet, .9, .7, 2.6, x0 + 1, y, zz(3)); box(g, M.walnut, .5, 2.2, 3.2, x1 - .4, y, zz(5.5));
    plant(g, x1 - 1, y, zz(1.2)); box(g, M.lamp, .25, .25, .25, cx + 1.1, y + .78, zz(6.2), 0, false);
  } else if (K === 'board') {
    box(g, M.walnut, w - 5, .1, 2.2, cx, y + .74, zz(4.8)); box(g, M.walnut, w - 6, .74, 1.2, cx, y, zz(4.8));
    for (let x = x0 + 3; x <= x1 - 3; x += 1.4) { chair(g, x, y, zz(3.3), M.leather); chair(g, x, y, zz(6.3), M.leather); }
    box(g, M.screen, .08, 1.6, 3, x1 - .4, y + 1, zz(4.8), 0, false); seats.push({ x: x0 + 3, z: zz(3.3), face: 0 }, { x: x0 + 4.4, z: zz(6.3), face: Math.PI });
  } else if (K === 'meeting') {
    for (const t of [x0 + w * .3, x0 + w * .72]) { box(g, M.oak, 3, .08, 1.6, t, y + .72, zz(4.8)); box(g, M.oak, .2, .72, .2, t, y, zz(4.8));
      for (const dx of [-1, 0, 1]) { chair(g, t + dx, y, zz(3.6)); chair(g, t + dx, y, zz(6)); } }
    box(g, M.screen, w - 4, 1.2, .08, cx, y + 1, zz(8.8), 0, false); seats.push({ x: x0 + w * .3, z: zz(3.6), face: 0 });
  } else if (K === 'room' || K === 'suite' || K === 'pres') {
    const lux = K !== 'room', bx = x0 + 2.2;
    box(g, M.rug, Math.min(7, w - 3), .02, 5, x0 + w * .45, y, zz(5.3), 0, false);
    box(g, M.teal, .18, 1.3, 2.6, x0 + .25, y, zz(5.6)); box(g, M.white, 2.4, .55, 2.2, bx - .7, y, zz(5.6)); box(g, M.linen, .5, .18, 1.8, x0 + .7, y + .55, zz(5.6));
    for (const dz of [-1.6, 1.6]) { box(g, M.walnut, .5, .5, .5, x0 + .55, y, zz(5.6) + dz); box(g, M.lamp, .2, .25, .2, x0 + .55, y + .5, zz(5.6) + dz, 0, false); }
    box(g, M.dark, .06, .8, 1.5, x0 + w * .7 > bx + 4 ? bx + 3.4 : x1 - .3, y + .9, zz(5.6), 0, false);
    box(g, M.marble, 3.6, .05, 3, x0 + 2, y, zz(1.6), 0, false); box(g, M.wall, 3.8, 1.25, .12, x0 + 2, y, zz(3.15)); box(g, M.white, 1.4, .8, .5, x0 + 1, y, zz(.5));
    box(g, M.velvet, 1.8, .45, .8, x1 - 1.6, y, zz(8)); box(g, M.walnut, 1.2, .74, .55, x1 - 1.2, y, zz(3.6));
    plant(g, x1 - .6, y, zz(1.2), .9);
    if (lux) {
      const lx = x0 + w * .55;
      box(g, M.velvet, 3, .5, .9, lx, y, zz(7.6)); box(g, M.velvet, .9, .5, 2, lx - 2, y, zz(6.2)); box(g, M.brass, 1.4, .35, .8, lx, y, zz(6));
      box(g, M.walnut, 2.6, .76, 1.1, lx + 5, y, zz(4.2)); for (const dx of [-.8, 0, .8]) { chair(g, lx + 5 + dx, y, zz(3.3)); chair(g, lx + 5 + dx, y, zz(5.1)); }
      if (w > 30) { box(g, M.white, 2.2, .55, 2, x1 - 4, y, zz(6.8)); box(g, M.teal, 2.4, 1.2, .18, x1 - 4, y, zz(8.6)); }
    }
    if (K === 'pres') { box(g, M.piano, 1.6, .95, 2, x0 + w * .38, y, zz(2.4)); box(g, M.walnut, 3, 1.1, .6, x0 + w * .78, y, zz(.6)); box(g, M.bottle, 2.6, .5, .2, x0 + w * .78, y + 1.1, zz(.4), 0, false); }
    if (Math.random() < .45) walk.push('guest');
  } else if (K === 'idf' || K === 'server' || K === 'ups') {
    if (K === 'server') { for (const r of [2.2, 4.6, 7]) for (let x = x0 + 1.2; x < x1 - 1; x += .75) box(g, M.rack, .7, 2.1, 1, x, y, zz(r));
      box(g, M.steel, 1.2, 1.9, 1, x1 - .8, y, zz(8.4)); box(g, M.screen, 1.2, .5, .05, x0 + 1.5, y + 1.2, zz(.4), 0, false); }
    else if (K === 'ups') { for (let x = x0 + 1; x < x1 - 1; x += 1.4) box(g, M.grey, 1.1, 1.9, .9, x, y, zz(5)); box(g, M.dark, 2, 2, .4, cx, y, zz(8.6)); }
    else { const n = w > 6 ? 4 : 2; for (let i = 0; i < n; i++) box(g, M.rack, .65, 2, .9, x0 + .9 + i * (w - 1.8) / Math.max(1, n - 1) * (n > 1 ? 1 : 0), y, zz(5.6)); }
  } else if (K === 'pantry') {
    box(g, M.steel, w - 1, 1.8, .5, cx, y, zz(8.6)); box(g, M.white, 1, 1, .6, cx, y, zz(4)); box(g, M.linen, .9, .3, .5, cx, y + 1, zz(4));
  } else if (K === 'lobby') {
    box(g, M.rug, w - 2, .02, 6.5, cx, y, zz(5), 0, false);
    for (const x of [x0 + w * .28, x0 + w * .72]) { box(g, M.velvet, 2.6, .5, .9, x, y, zz(6.8)); box(g, M.velvet, 2.6, .5, .9, x, y, zz(3.2)); box(g, M.brass, 1.2, .4, .8, x, y, zz(5)); }
    cyl(g, M.walnut, .9, .8, cx, y, zz(5)); sph(g, M.flower, .9, cx, y + 1.9, zz(5));
    sph(g, M.lamp, .7, cx, y + 3.4, zz(5)); plant(g, x0 + .8, y, zz(8.4), 1.2); plant(g, x1 - .8, y, zz(8.4), 1.2);
    if (f.n === 1) box(g, M.screen, .08, 1.6, 2.6, x0 + .25, y + .8, zz(5), 0, false);
    for (let i = 0; i < 4; i++) walk.push('guest');
  } else if (K === 'desk') {
    const L = w - 3;
    box(g, M.marble, L, 1.1, .7, cx, y, zz(3.2)); box(g, M.brass, L + .1, .05, .78, cx, y + 1.1, zz(3.2), 0, false);
    box(g, M.walnut, L + 2, 2.6, .25, cx, y, zz(8.7));
    const n = Math.max(2, Math.floor(L / 3));
    for (let i = 0; i < n; i++) { const x = cx - L / 2 + (i + .5) * L / n; box(g, M.screen, .55, .38, .04, x, y + 1.14, zz(3.35), 0, false); seats.push({ x, z: zz(4.2), face: s > 0 ? Math.PI : 0, stand: true }); }
    if (z.name === 'Front Desk') box(g, M.dark, .3, .15, .4, cx + 1, y + 1.12, zz(3.3), 0, false);
    plant(g, x0 + .8, y, zz(8), 1.1); plant(g, x1 - .8, y, zz(8), 1.1);
    for (let i = 0; i < 2; i++) walk.push('guest');
  } else if (K === 'bell') {
    box(g, M.walnut, 3, 1.05, .8, cx, y, zz(3)); seats.push({ x: cx, z: zz(4), face: s > 0 ? Math.PI : 0, stand: true });
    for (const x of [x0 + 2, x1 - 2]) { box(g, M.brass, 1.2, .08, 2, x, y + .3, zz(6.5)); box(g, M.brass, .06, 1.8, .06, x - .5, y, zz(6.5)); box(g, M.leather, .7, .6, .9, x, y + .38, zz(6.4)); }
  } else if (K === 'retail') {
    for (let x = x0 + 2; x < x1 - 1; x += 3.4) { box(g, M.walnut, 1.6, .9, .8, x, y, zz(4.5)); box(g, M.glass, 1.5, .5, .7, x, y + .9, zz(4.5), 0, false); }
    box(g, M.walnut, w - 2, 2.2, .4, cx, y, zz(8.6)); seats.push({ x: cx, z: zz(6.2), face: Math.PI, stand: true }); walk.push('guest');
  } else if (K === 'lunch') {
    for (const t of [2.6, 5.5]) for (let x = x0 + 2.2; x < x1 - 3.4; x += 3.2) {
      box(g, M.oak, 2, .74, .9, x, y, zz(t)); box(g, M.cream, .3, .06, .3, x - .45, y + .74, zz(t), 0, false);
      for (const dx of [-.55, .55]) { chair(g, x + dx, y, zz(t) - .75, M.teal); chair(g, x + dx, y, zz(t) + .75, M.teal);
        seats.push({ x: x + dx, z: zz(t) - .75, face: 0, lunch: true }, { x: x + dx, z: zz(t) + .75, face: Math.PI, lunch: true }); }
    }
    box(g, M.steel, 1.1, 2, .8, x1 - .65, y, zz(1.2));
    box(g, M.walnut, .75, .92, 3.4, x1 - .45, y, zz(3.6)); box(g, M.dark, .5, .3, .42, x1 - .45, y + .92, zz(2.6), 0, false); box(g, M.dark, .5, .3, .42, x1 - .45, y + .92, zz(3.3), 0, false); box(g, M.steel, .4, .45, .35, x1 - .45, y + .92, zz(4.3), 0, false);
    box(g, M.red, .9, 1.9, .8, x1 - .6, y, zz(6.2)); box(g, M.screen, .05, .9, .6, x1 - 1.06, y + .7, zz(6.2), 0, false);
    box(g, M.screen, .06, 1.2, 2.2, x0 + .2, y + 1.1, zz(4), 0, false);
    plant(g, x0 + .7, y, zz(8.4)); plant(g, x1 - .8, y, zz(8.4));
    buildEOMWall(g, cx - 1.2, y, zz(8.8), s);
    walk.push('staff', 'staff');
  } else if (K === 'dining' || K === 'cafeteria') {
    const cafe = K === 'cafeteria';
    for (let x = x0 + 2.4; x < x1 - 1.5; x += 3.6) for (const t of [2.6, 5.4, 8]) {
      if (cafe) { box(g, M.oak, 2.2, .74, .9, x, y, zz(t)); continue; }
      cyl(g, M.white, .75, .76, x, y, zz(t)); sph(g, M.lamp, .08, x, y + .9, zz(t));
      chair(g, x - 1, y, zz(t), M.velvet); chair(g, x + 1, y, zz(t), M.velvet);
      if (Math.random() < .55) seats.push({ x: x - 1, z: zz(t), face: Math.PI / 2, guest: true }, { x: x + 1, z: zz(t), face: -Math.PI / 2, guest: true });
    }
    if (cafe) { box(g, M.steel, w - 4, 1, .8, cx, y, zz(.8)); for (let i = 0; i < 4; i++) walk.push('staff'); }
    else for (let i = 0; i < 3; i++) walk.push('staff');
  } else if (K === 'privdine') {
    box(g, M.walnut, w - 8, .78, 1.6, cx, y, zz(5)); for (let x = x0 + 5; x < x1 - 4; x += 1.3) { chair(g, x, y, zz(3.7), M.plum); chair(g, x, y, zz(6.3), M.plum); }
    for (let x = x0 + 6; x < x1 - 5; x += 3) sph(g, M.lamp, .1, x, y + .95, zz(5)); sph(g, M.lamp, .5, cx, y + 3.3, zz(5)); walk.push('staff');
  } else if (K === 'cellar') {
    for (let x = x0 + 1.5; x < x1 - 4; x += 2.2) { box(g, M.walnut, 1.6, 2.3, .6, x, y, zz(8.3)); box(g, M.bottle, 1.4, .08, .1, x, y + 1.2, zz(7.95), 0, false); }
    box(g, M.walnut, 1.2, 1.1, .7, x1 - 2.5, y, zz(2)); seats.push({ x: x1 - 2.5, z: zz(2.9), face: Math.PI, stand: true });
  } else if (K === 'bar') {
    box(g, M.marble, w - 6, 1.1, .8, cx, y, zz(5.2)); box(g, M.brass, w - 5.9, .06, .9, cx, y + 1.1, zz(5.2), 0, false);
    box(g, M.walnut, w - 4, 2.6, .35, cx, y, zz(8.6)); box(g, M.bottle, w - 5, .1, .2, cx, y + 1.4, zz(8.35), 0, false); box(g, M.bottle, w - 5, .1, .2, cx, y + 2, zz(8.35), 0, false);
    for (let x = x0 + 3.5; x < x1 - 3; x += 1.3) { cyl(g, M.leather, .22, .75, x, y, zz(4.3)); }
    for (let x = x0 + 3; x < x1 - 2; x += 4) { cyl(g, M.dark, .5, .7, x, y, zz(1.6)); chair(g, x - .8, y, zz(1.6), M.velvet); chair(g, x + .8, y, zz(1.6), M.velvet); }
    seats.push({ x: cx - 2, z: zz(6.6), face: s > 0 ? Math.PI : 0, stand: true }, { x: cx + 3, z: zz(6.6), face: s > 0 ? Math.PI : 0, stand: true });
    for (let i = 0; i < 3; i++) walk.push('guest');
  } else if (K === 'kitchen') {
    for (const t of [2.2, 5]) box(g, M.steel, w - 3, .92, .9, cx, y, zz(t));
    box(g, M.dark, w - 4, .92, 1, cx, y, zz(8.3)); box(g, M.steel, w - 4, .5, 1.2, cx, y + 2.4, zz(8.3)); box(g, M.fire, w - 6, .04, .5, cx, y + .93, zz(8.3), 0, false);
    for (let i = 0; i < Math.max(2, Math.floor(w / 6)); i++) walk.push('staff');
  } else if (K === 'ird') {
    box(g, M.steel, w - 3, .95, .8, cx, y, zz(3)); box(g, M.screen, 1.6, .9, .05, cx, y + 1.4, zz(8.8), 0, false);
    for (let x = x0 + 2; x < x1 - 1; x += 2.6) { box(g, M.white, 1.4, .8, .8, x, y, zz(6.2)); box(g, M.brass, .5, .25, .5, x, y + .8, zz(6.2), 0, false); }
    seats.push({ x: cx, z: zz(4), face: s > 0 ? Math.PI : 0, stand: true }); walk.push('staff', 'staff');
  } else if (K === 'ballroom') {
    box(g, M.walnut, 8, .5, 4, x0 + 5, y, zz(4.6)); box(g, M.screen, 7, 2.6, .1, x0 + 5, y + .6, zz(7.2), 0, false);
    for (let x = x0 + 11; x < x1 - 2; x += 4.2) for (const t of [2.5, 5.2, 7.8]) { cyl(g, M.white, .9, .76, x, y, zz(t)); sph(g, M.flower, .2, x, y + 1, zz(t)); }
    for (const x of [x0 + 14, cx + 4, x1 - 6]) { sph(g, M.lamp, .9, x, y + 3.6, zz(5)); }
    for (let i = 0; i < 5; i++) walk.push('staff');
  } else if (K === 'av') {
    for (let i = 0; i < 3; i++) box(g, M.rack, .7, 2, 1, x0 + 1 + i * .8, y, zz(8.2));
    box(g, M.steel, 3, .9, 1, x1 - 3, y, zz(4)); for (let x = x0 + 4.5; x < x1 - 5; x += 1.4) box(g, M.dark, 1, .7, .7, x, y, zz(6.6));
  } else if (K === 'spa') {
    for (let x = x0 + 2.5; x < x1 - 2; x += 4.2) { box(g, M.white, 2.1, .7, .8, x, y, zz(6)); box(g, M.wall, .1, 1.25, 4, x + 2, y, zz(6.4)); }
    box(g, M.water, w - 4, .08, 1.2, cx, y, zz(2), 0, false); plant(g, x0 + 1, y, zz(1)); plant(g, x1 - 1, y, zz(1)); walk.push('staff', 'guest');
  } else if (K === 'gym') {
    for (let x = x0 + 2; x < x1 - 1; x += 2.2) box(g, M.dark, .9, 1.1, 2, x, y, zz(6.8));
    box(g, M.glass, w - 2, 2.4, .05, cx, y, zz(1), 0, false); box(g, M.steel, 3, .8, .6, cx, y, zz(3.6)); walk.push('guest', 'guest');
  } else if (K === 'pool') {
    box(g, M.marble, w - 2, .1, 6.8, cx, y, zz(5), 0, false); box(g, M.water, w - 4, .12, 5, cx, y + .02, zz(5), 0, false);
    for (let x = x0 + 2; x < x1 - 1; x += 2.6) box(g, M.white, .8, .3, 1.8, x, y, zz(1.4)); walk.push('staff', 'guest');
  } else if (K === 'security') {
    box(g, M.cams, w - 3, 2, .08, cx, y + .7, zz(8.7), 0, false);
    box(g, M.dark, w - 4, .8, 1, cx, y, zz(6.6)); for (const dx of [-2, 0, 2]) { box(g, M.screen, .6, .4, .04, cx + dx, y + .85, zz(6.9), 0, false); }
    seats.push({ x: cx - 2, z: zz(5.6), face: s > 0 ? 0 : Math.PI }, { x: cx + 1, z: zz(5.6), face: s > 0 ? 0 : Math.PI });
  } else if (K === 'stores') {
    for (const t of [3, 6]) box(g, M.steel, w - 2.4, 2.2, .7, cx, y, zz(t));
    for (let i = 0; i < 8; i++) box(g, M.cream, rnd(.5, .9), rnd(.4, .7), rnd(.4, .7), rnd(x0 + 1, x1 - 1), y + 2.2, zz(pick([3, 6])), 0, false); walk.push('staff');
  } else if (K === 'workshop') {
    box(g, M.oak, w - 3, .9, 1, cx, y, zz(4)); box(g, M.grey, w - 2, 2, .2, cx, y, zz(8.8)); box(g, M.steel, 2, 1.8, .7, x0 + 1.4, y, zz(7)); walk.push('staff', 'staff');
  } else if (K === 'dock') {
    box(g, M.grey, w - 2, 3, .2, cx, y, zz(8.9)); for (let i = 0; i < 6; i++) { const x = rnd(x0 + 1.5, x1 - 1.5), t = rnd(2, 7); box(g, M.oak, 1.2, .14, 1.2, x, y, zz(t)); box(g, M.cream, 1, .8, 1, x, y + .14, zz(t)); }
    walk.push('staff');
  } else if (K === 'hk') {
    box(g, M.walnut, 2, .74, .9, x0 + 3, y, zz(5)); seats.push({ x: x0 + 3, z: zz(5.8), face: s > 0 ? Math.PI : 0 });
    box(g, M.steel, w - 6, 2, .5, cx + 2, y, zz(8.6)); for (let x = x0 + 6; x < x1 - 1; x += 2) { box(g, M.white, 1, 1, .6, x, y, zz(4)); box(g, M.linen, .9, .3, .5, x, y + 1, zz(4)); }
    walk.push('staff', 'staff');
  } else if (K === 'laundry') {
    for (let x = x0 + 1.2; x < x1 - .8; x += 1.4) { box(g, M.white, 1.2, 1.3, 1, x, y, zz(8.2)); cyl(g, M.dark, .35, .02, x, y + .5, zz(7.69)); }
    box(g, M.steel, w - 4, .9, 1.2, cx, y, zz(4)); walk.push('staff', 'staff');
  } else if (K === 'lockers') {
    for (const t of [3, 6.5]) for (let x = x0 + 1; x < x1 - .5; x += .55) box(g, M.grey, .5, 1.9, .5, x, y, zz(t));
    box(g, M.screen, .5, .6, .06, x0 + .8, y + 1.1, zz(.3), 0, false); walk.push('staff');
  } else if (K === 'terrace') {
    box(g, M.oak, w - 1, .05, 8, cx, y, zz(4.8), 0, false);
    for (let x = x0 + 2; x < x1 - 1; x += 2.4) { box(g, M.white, .8, .35, 1.9, x, y, zz(7.5)); plant(g, x + 1.1, y, zz(8.6), .7); }
    cyl(g, M.dark, 1, .5, cx, y, zz(3.6)); box(g, M.fire, 1.2, .08, 1.2, cx, y + .5, zz(3.6), 0, false);
    for (let i = 0; i < 4; i++) walk.push('guest');
  }
  return { seats, walk };
}
function buildInterior(n) {
  if (interior) { scene.remove(interior); interior.traverse(o => { if (o.material && o.material.map && o.isSprite) { o.material.map.dispose(); o.material.dispose(); } }); }
  ambient.length = 0; workstation = null; eomWall = null;
  const f = FL[n], y = yOf(n) + .12, g = new THREE.Group(); interior = g; scene.add(g);
  const plate = new THREE.Mesh(BOX, floorMat(f)); plate.scale.set(W, .24, D); plate.position.set(0, y - .12, 0); plate.receiveShadow = true; g.add(plate);
  // facade glass & mullions
  for (const [w, d, x, z] of [[W, .06, 0, -D / 2], [W, .06, 0, D / 2], [.06, D, -W / 2, 0], [.06, D, W / 2, 0]]) box(g, M.glass, w, 3.4, d, x, y, z, 0, false);
  for (let x = -W / 2; x <= W / 2; x += 4) { box(g, M.brass, .12, 3.4, .12, x, y, -D / 2, 0, false); box(g, M.brass, .12, 3.4, .12, x, y, D / 2, 0, false); }
  for (let z = -D / 2 + 4; z < D / 2; z += 4) { box(g, M.brass, .12, 3.4, .12, -W / 2, y, z, 0, false); box(g, M.brass, .12, 3.4, .12, W / 2, y, z, 0, false); }
  // core & corridor
  box(g, M.walnut, 9, 3.2, 5, 0, y, 0);
  for (const sz of [-1, 1]) for (const dx of [-2.6, 0, 2.6]) box(g, M.brass, 1.5, 2.3, .06, dx, y, sz * 2.53, 0, false);
  if (f.zones.some(z => z.room)) box(g, M.rug, W - 2, .015, 1.6, 0, y, -3.4, 0, false), box(g, M.rug, W - 2, .015, 1.6, 0, y, 3.4, 0, false);
  const coreL = labelSprite('Elevators', fLabel(n) === '1' ? 'Lobby level' : 'Floor ' + fLabel(n), .8); coreL.position.set(0, y + 4.6, 0); g.add(coreL);
  // zones
  const open = new Set(['lobby', 'desk', 'bell', 'dining', 'bar', 'terrace', 'retail', 'cellar']);
  const glassy = new Set(['office', 'it', 'exec', 'board', 'meeting', 'security']);
  for (const z of f.zones) {
    const wm = glassy.has(z.kind) ? M.glass : M.wall, wh = glassy.has(z.kind) ? 2.4 : 1.25;
    if (!open.has(z.kind)) {
      const dz = z.s * 4, gap = z.kind === 'ballroom' ? 6 : 1.6, segL = (z.w - gap) / 2;
      box(g, wm, segL, wh, .12, z.x0 + segL / 2, y, dz, 0, false); box(g, wm, segL, wh, .12, z.x1 - segL / 2, y, dz, 0, false);
      if (glassy.has(z.kind)) box(g, M.walnut, z.w, .12, .14, z.cx, y, dz, 0, false);
    }
    if (z.x1 < W / 2 - .01) box(g, wm, .12, wh, 9, z.x1, y, z.s * 8.5, 0, false);
    const { seats, walk } = furnish(g, z, y, f);
    const sub = z.room ? z.rtype : (z.dept !== z.name && z.dept !== 'Guest' ? z.dept : '');
    const lbl = labelSprite(z.room ? String(z.room) : z.name, sub, z.w < 6 ? .7 : 1.25); lbl.position.set(z.cx, y + 4.2, z.kind === 'lunch' ? zIn(z, .8) : z.cz); g.add(lbl);
    spawnAmbient(g, z, y, seats, walk);
  }
  spawnFloorVips(g, n, y);
  inLight.position.set(18, y + 40, 22); inLight.target.position.set(0, y, 0);
}
function spawnAmbient(g, z, y, seats, walk) {
  const dept = z.dept, isGuestRoom = !!z.room;
  const uni = z.kind === 'kitchen' ? UNIFORM.Kitchen : UNIFORM[dept] || 0x3a3f46;
  const occupied = responders.filter(a => a.home.zone === z && (a.home.seat || DEPT.key !== 'it')).length;
  seats.forEach((s, i) => {
    if (i < occupied || (z.kind === 'it' && DEPT.key === 'it')) return;
    if (s.lunch) {
      const h = S.hour, fill = (h >= 11.5 && h < 14) ? .8 : (h >= 17 && h < 19.5) || (h >= 0.5 && h < 2) ? .5 : .22;
      if (Math.random() > fill) return;
      const dk = pick(LUNCH_DEPTS), p = makePerson(dk === 'Kitchen' ? UNIFORM.Kitchen : UNIFORM[dk]);
      p.position.set(s.x, y - .32, s.z); p.rotation.y = s.face; g.add(p);
      p.userData.info = { name: pick(FIRST) + ' ' + pick(LAST) + '.', role: pick(['On their break', 'Having lunch', 'Grabbing a coffee', 'Off the clock soon']), dept: dk === 'Kitchen' ? 'F&B' : dk, status: 'In the employee lunch room' };
      ambient.push({ mesh: p, seat: true, base: s.face, t: rnd(0, 6) }); return;
    }
    if (!s.guest && Math.random() < .2) return;
    const guest = !!s.guest, p = makePerson(guest ? pick([0x7a2e35, 0x2f3d5c, 0x3d4a3a, 0x8a7558, 0x1e1e22, 0xb7a5c4]) : uni);
    p.position.set(s.x, y - (s.stand ? 0 : .32), s.z); p.rotation.y = s.face; g.add(p);
    const role = guest ? 'Guest' : (z.kind === 'desk' ? z.name + ' agent' : ROLE[z.kind] || 'Team member');
    p.userData.info = { name: pick(FIRST) + ' ' + pick(LAST) + '.', role, dept: guest ? 'Dining' : dept, status: guest ? 'Enjoying the evening' : 'At their station' };
    ambient.push({ mesh: p, seat: true, base: s.face, t: rnd(0, 6) });
  });
  walk.forEach(kind => {
    const guest = kind === 'guest';
    const color = guest ? pick([0x7a2e35, 0x2f3d5c, 0x3d4a3a, 0x8a7558, 0x1e1e22, 0xc9b9a6, 0x5a4a6a]) : (z.kind === 'kitchen' ? UNIFORM.Kitchen : z.kind === 'lunch' ? UNIFORM[pick(LUNCH_DEPTS.filter(d => d !== 'Kitchen'))] : uni);
    const p = makePerson(color), pt = randPt(z); p.position.set(pt.x, y, pt.z); g.add(p);
    p.userData.info = { name: guest ? (isGuestRoom ? 'Guest of ' + z.room : 'Hotel guest') : pick(FIRST) + ' ' + pick(LAST) + '.', role: guest ? (isGuestRoom ? z.rtype : 'Guest') : (ROLE[z.kind] || 'Team member'), dept: guest ? 'Guest' : dept, status: guest ? 'Relaxing' : 'On shift' };
    ambient.push({ mesh: p, zone: z, y, target: randPt(z), wait: rnd(0, 4), speed: rnd(1.1, 1.6) });
  });
  if (z.kind === 'pantry' && S.hour >= 8 && S.hour < 17) {
    const p = makePerson(UNIFORM.Housekeeping), cx = rnd(-18, 18); p.position.set(cx, y, z.s * 3.4); g.add(p);
    const cart = new THREE.Group(); box(cart, M.white, 1, .9, .55, 0, 0, 0); box(cart, M.linen, .9, .3, .5, 0, .9, 0); g.add(cart);
    p.userData.info = { name: pick(FIRST) + ' ' + pick(LAST) + '.', role: 'Room attendant', dept: 'Housekeeping', status: 'Turning rooms' };
    ambient.push({ mesh: p, cart, corridor: z.s * 3.4, y, target: { x: rnd(-20, 20), z: z.s * 3.4 }, wait: 0, speed: .9 });
  }
}

/* ================= SIMULATION STATE ================= */
const S = { t: 16.5 * 60, day: 0, speed: 1, auto: true, load: 'Normal', autoGen: true, tickets: [], resolved: [], seq: 1040, pend: [],
  guest: 4.82, stat: { resolved: 0, inSla: 0, mins: 0, first: 0, decided: 0, auto: 0 }, hour: 16.5,
  staff: {}, eom: [], people: [], rev: null, rateLog: [], rateHist: [], reviews: [], lastGuest: null, nextReview: 0, lastHour: 0, hires: 0, leavers: 0, nextStaff: 16.5 * 60 + 25, nextTurn: 16.5 * 60 + 200 };
const SLA = { 1: 15, 2: 30, 3: 120, 4: 480 };
const LOAD = { Calm: 22, Normal: 11, Busy: 5.5, Storm: 2.5 };
const CAP = { Calm: 8, Normal: 14, Busy: 22, Storm: 34 };

/* ---------- routing on a floor ---------- */
const bandOf = p => p.z < -3.95 ? 'n' : p.z > 3.95 ? 's' : 'c';
const zoneAt = (n, p) => { const b = bandOf(p); return b === 'c' ? null : FL[n].zones.find(z => z.band === b && p.x >= z.x0 - .01 && p.x <= z.x1 + .01); };
function route(n, a, b) {
  const pts = [], za = zoneAt(n, a), zb = zoneAt(n, b), cz = s => s === 'n' ? -3.4 : 3.4;
  if (za && za === zb) return [b];
  let side, lastX = a.x;
  if (za) { pts.push({ x: za.cx, z: za.s * 4.9 }, { x: za.cx, z: za.s * 3.4 }); side = za.band; lastX = za.cx; }
  else { side = a.z < 0 ? 'n' : 's'; pts.push({ x: a.x, z: cz(side) }); }
  const tSide = zb ? zb.band : (b.z < 0 ? 'n' : 's');
  if (side !== tSide) { const xr = lastX >= 0 ? 5.7 : -5.7; pts.push({ x: xr, z: cz(side) }, { x: xr, z: cz(tSide) }); }
  if (zb) pts.push({ x: zb.cx, z: zb.s * 3.4 }, { x: zb.cx, z: zb.s * 4.9 }, b);
  else pts.push({ x: b.x, z: cz(tSide) }, b);
  return pts;
}
const elevPt = zSide => ({ x: rnd(-2.6, 2.6), z: zSide < 0 ? -3.0 : 3.0 });

/* ---------- responders ---------- */
const dotMats = {};
function dotMat(c) {
  if (dotMats[c]) return dotMats[c];
  const cv = mkCanvas(48, 48, (g) => { g.fillStyle = '#' + new THREE.Color(c).getHexString(); g.beginPath(); g.arc(24, 24, 17, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.stroke(); });
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
  return dotMats[c] = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true });
}
class Agent {
  constructor(o) {
    Object.assign(this, o); this.legs = []; this.ticket = null; this.state = 'idle';
    this.floor = this.home.floor; this.x = this.home.x; this.z = this.home.z; this.face = 0;
    this.mesh = makePerson(this.color || UNIFORM[this.dept] || 0x1f3a5f, { accent: !this.lite }); scene.add(this.mesh);
    this.mesh.userData.agent = this;
    if (this.lite) { this.marker = new THREE.Sprite(dotMat(this.color || UNIFORM[this.dept] || 0x888888)); this.marker.renderOrder = 29; this.coreX = rnd(-3.5, 3.5); scene.add(this.marker); return; }
    this.tag = labelSprite(this.player ? 'Kevin (you)' : this.name.split(' ')[0], this.short, .5); this.tag.visible = false; scene.add(this.tag);
    const mc = mkCanvas(96, 96, (g) => { g.fillStyle = this.player ? '#f2d58f' : this.pool === 'AV' ? '#b9a0d8' : this.pool === 'ENG' ? '#9fb6c8' : '#8fd1c4'; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fill();
      g.fillStyle = '#10201f'; g.font = '600 38px Jost, sans-serif'; g.textAlign = 'center'; g.fillText(this.name.split(' ').map(s => s[0]).join(''), 48, 62); });
    const mt = new THREE.CanvasTexture(mc); mt.encoding = THREE.sRGBEncoding;
    this.marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, depthTest: false, transparent: true })); this.marker.scale.set(7, 7, 1); this.marker.renderOrder = 30; scene.add(this.marker);
  }
  get free() { return !this.leaving && (this.state === 'idle' || this.state === 'returning') && !this.riding && !(this.legs[0] && this.legs[0].k === 'arrive'); }
  go(n, x, z) {
    if (n === this.floor) { this.legs.push({ k: 'walk', pts: route(n, this, { x, z }) }); return; }
    const e1 = elevPt(this.z), e2 = elevPt(z);
    this.legs.push({ k: 'walk', pts: route(this.floor, this, e1) });
    this.legs.push({ k: 'ride', from: this.floor, to: n, t: 0, dur: 1.6 + Math.abs(fIdx(n) - fIdx(this.floor)) * .11 });
    this.legs.push({ k: 'arrive', n, x: e2.x, z: e2.z });
    this.legs.push({ k: 'walk', pts: route(n, e2, { x, z }) });
  }
  update(T) {
    let b = T; this.moving = false;
    while (this.legs.length && (b > 0 || ['arrive', 'call'].includes(this.legs[0].k))) {
      const L = this.legs[0];
      if (L.k === 'walk') {
        const p = L.pts[0]; if (!p) { this.legs.shift(); continue; }
        const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz), step = WALK * b;
        if (d > .01) this.face = Math.atan2(dx, dz);
        if (d <= step) { this.x = p.x; this.z = p.z; b -= d / WALK; L.pts.shift(); } else { this.x += dx / d * step; this.z += dz / d * step; b = 0; }
        this.moving = true;
      } else if (L.k === 'ride') {
        this.riding = true; const need = L.dur - L.t;
        if (b >= need) { b -= need; L.t = L.dur; this.legs.shift(); } else { L.t += b; b = 0; }
        this.rideFrac = L.t / L.dur; this.rideFrom = L.from; this.rideTo = L.to;
      } else if (L.k === 'arrive') { this.floor = L.n; this.x = L.x; this.z = L.z; this.riding = false; this.legs.shift(); }
      else if (L.k === 'work') {
        this.working = true; const need = L.dur - L.t;
        if (b >= need) { b -= need; this.working = false; this.legs.shift(); L.done && L.done(); } else { L.t += b; b = 0; }
      } else if (L.k === 'call') { this.legs.shift(); L.fn(); }
    }
    if (!this.legs.length && this.state === 'returning') this.state = 'idle';
  }
  where() { return this.riding ? `In elevator to ${fLabel(this.rideTo)}` : `Floor ${fLabel(this.floor)}`; }
}
const WALK = 2.6;
const homeSeat = (zoneName, i) => { const z = zoneByName(zoneName)[0]; const cols = Math.max(1, Math.floor((z.w - 1.6) / 2.6)); const r = z.kind === 'it' ? 6.4 : [3.2, 6.4][Math.floor(i / cols) % 2]; const c = i % cols;
  const x = z.x0 + .8 + (c + .5) * (z.w - 1.6) / cols; return { floor: z.floor, zone: z, x, z: zIn(z, r - .75), seat: true }; };
const kevinHome = () => { const z = zoneByName('Information Technology')[0]; return { floor: z.floor, zone: z, x: z.x1 - 2.6, z: zIn(z, 1.8) - z.s * .8 }; };
const ptHome = (zoneName, t, dx = 0) => { const z = zoneByName(zoneName)[0]; return { floor: z.floor, zone: z, x: z.cx + dx, z: zIn(z, t) }; };
let responders = [];
const homeOf = h => h.kevin ? kevinHome() : h.seat != null ? homeSeat('Information Technology', h.seat) : ptHome(h.zone, h.t, h.dx || 0);
const mkMember = m => new Agent({ ...m, pool: m.pool || 'TEAM', rank: m.rank || 1, home: homeOf(m.home), spec: m });
function removeAgent(a) { scene.remove(a.mesh); scene.remove(a.tag); scene.remove(a.marker); responders = responders.filter(x => x !== a); }
const LASTN = ['Walker', 'Santos', 'Kim', 'Patel', 'Nguyen', 'Ortiz', 'Murphy', 'Haddad', 'Ferreira', 'Kowalski', 'Bianchi', 'Osei', 'Larsen', 'Moreno', 'Cohen', 'Ibrahim', 'Reyes', 'Fischer', 'Tan', 'Duarte'];
const newName = () => pick(FIRST) + ' ' + pick(LASTN);
// hotel headcount and comings and goings
const STAFF0 = { 'Front Office': 46, Housekeeping: 92, 'F&B': 118, 'In-Room Dining': 18, Engineering: 24, Security: 20, IT: 4, 'Human Resources': 5, Finance: 12, Sales: 10, Marketing: 6, Executive: 7, Spa: 16, Events: 14 };
const JOBS = { 'Front Office': ['front desk agent', 'concierge', 'bell attendant', 'doorman'], Housekeeping: ['room attendant', 'houseperson', 'laundry attendant'], 'F&B': ['server', 'line cook', 'bartender', 'dishwasher', 'host'],
  'In-Room Dining': ['in-room dining server'], Engineering: ['engineer', 'HVAC technician', 'painter'], Security: ['security officer'], Finance: ['accountant', 'night auditor'], Sales: ['sales manager'], Marketing: ['marketing coordinator'],
  Executive: ['executive assistant'], Spa: ['massage therapist', 'spa attendant'], Events: ['banquet server', 'banquet captain'] };
function peopleLog(txt, quiet) { S.people.unshift({ t: S.t, txt }); DB.put('people', { uid: DB.uid(), saveId: S.saveId, dept: DEPT.key, t: S.t, txt }); S.people.length = Math.min(S.people.length, 30); if (!quiet) say('People: ' + txt, 0); }
function hotelStaffEvent() {
  const depts = Object.keys(JOBS).filter(d => d !== DEPT.uniform);
  const d = pick(depts), job = pick(JOBS[d]), who = newName(), r = Math.random();
  if (r < .55) { S.staff[d]++; S.hires++; peopleLog(`${who} was hired as a ${job} in ${d}.`); if (DEPT.key === 'hr' && Math.random() < .5) trigTitle("New hires' first day"); }
  else if (r < .82) { S.staff[d] = Math.max(1, S.staff[d] - 1); S.leavers++; peopleLog(`${who}, ${job} in ${d}, resigned.`); if (DEPT.key === 'hr' && Math.random() < .5) trigTitle("Resignation with two weeks' notice"); }
  else { S.staff[d] = Math.max(1, S.staff[d] - 1); S.leavers++; peopleLog(`${who}, ${job} in ${d}, was let go.`); if (DEPT.key === 'hr' && Math.random() < .6) trigTitle('Offboard a terminated employee'); }
}
function trigTitle(t) { const sc = SC.find(s => s.title === t); if (sc) createTicket(sc); }
function applyEffect(eff) {
  if (!eff) return; if (eff === 'eom') { announceEOM(true); return; } const [kind, rest] = eff.split(':'); const parts = eff.slice(kind.length + 1).split(',');
  for (const p of parts) { const [d, n] = p.split(':'); const k = +n || 1; if (!(d in S.staff)) continue;
    if (kind === 'hire') { S.staff[d] += k; S.hires += k; peopleLog(`${k} new ${k > 1 ? 'people' : 'person'} joined ${d}.`, true); }
    else { S.staff[d] = Math.max(1, S.staff[d] - k); S.leavers += k; peopleLog(`${k} ${k > 1 ? 'people' : 'person'} left ${d}.`, true); } }
}
function teamTurnover() {
  const pool = responders.filter(a => !a.player && !a.leaving && !a.newHire && a.pool === 'TEAM' || (DEPT.key === 'it' && !a.player && !a.leaving && !a.newHire && a.pool === 'TEAM'));
  if (responders.filter(a => !a.player && !a.leaving).length < 3 || !pool.length) return;
  const a = pick(pool), why = pick(['resigned to take a job at another hotel', 'was let go after a final written warning', 'resigned to go back to school', 'was let go for repeated no-shows', 'moved to a sister hotel']);
  a.leaving = why; peopleLog(`${a.name}, your ${a.role}, ${why}. HR is opening the role.`); S.leavers++; S.staff[DEPT.uniform] = Math.max(1, (S.staff[DEPT.uniform] || 2) - 1);
}
function processLeavers() {
  for (const a of responders) {
    if (!a.leaving || a.exiting || a.ticket || a.riding) continue;
    a.exiting = true; a.legs = []; a.state = 'busy';
    const z = zoneByName('Time Clock & Lockers')[0];
    a.go(z.floor, z.cx, zIn(z, 4.8));
    a.legs.push({ k: 'call', fn: () => {
      removeAgent(a);
      at(rnd(60, 150), () => {
        const m = { ...a.spec, name: newName() }; const b = mkMember(m);
        b.floor = z.floor; b.x = z.cx; b.z = zIn(z, 4.8); b.newHire = true; b.joined = S.t; b.legs = []; b.state = 'returning';
        b.go(b.home.floor, b.home.x, b.home.z); responders.push(b); S.hires++; S.staff[DEPT.uniform] = (S.staff[DEPT.uniform] || 1) + 1;
        peopleLog(`${b.name} joined your team as ${b.role}. HR finished onboarding and they're heading to their station.`);
        if (viewFloor != null) buildInterior(viewFloor);
      });
    } });
  }
}
/* ---------- the workforce: staff moving around the building on their own ---------- */
const GUEST_FLOORS = FLOORS.filter(f => f.zones.some(z => z.room)).map(f => f.n);
const roomsOn = n => ROOMS.filter(r => r.floor === n);
const zoneOf = name => zoneByName(name)[0];
const corridorPt = () => ({ x: rnd(-18, 18), z: pick([-3.4, 3.4]) });
const onShift = (h, a, b) => a < b ? h >= a && h < b : h >= a || h < b;
const WTYPES = [
  { role: 'Room Attendant', dept: 'Housekeeping', n: 10, base: 'Housekeeping', task(w) {
      if (!onShift(S.hour, 8, 17.5)) return { zone: zoneOf('Time Clock & Lockers'), dur: rnd(30, 60), label: 'Off shift' };
      if (!w.floorJob || w.done >= w.quota) { w.floorJob = pick(GUEST_FLOORS); w.done = 0; w.quota = ri(3, 5); }
      w.done++; const r = pick(roomsOn(w.floorJob)); return { zone: r, dur: rnd(18, 32), label: `Cleaning ${r.kind === 'room' ? 'room' : 'suite'} ${r.room}` }; } },
  { role: 'In-Room Dining Server', dept: 'In-Room Dining', n: 4, base: 'In-Room Dining', task(w) {
      if (w.out) { w.out = false; return { zone: zoneOf('In-Room Dining'), dur: rnd(4, 10), label: 'Waiting for the next order' }; }
      w.out = true; const r = pick(ROOMS); return { zone: r, dur: rnd(2, 4), label: `Delivering room service to ${r.room}` }; } },
  { role: 'Bell Attendant', dept: 'Front Office', n: 3, base: 'Bell & Luggage', task(w) {
      if (w.out) { w.out = false; return { zone: zoneOf('Bell & Luggage'), dur: rnd(3, 9), label: 'At the bell desk' }; }
      w.out = true; const r = pick(ROOMS); return { zone: r, dur: rnd(2, 4), label: `Taking luggage up to ${r.room}` }; } },
  { role: 'Security Officer', dept: 'Security', n: 3, base: 'Security Command Center', task() {
      const n = pick(FLOORS).n; return { floor: n, pt: corridorPt(), dur: rnd(2, 5), label: `Patrolling ${n === 1 ? 'the lobby' : 'floor ' + fLabel(n)}` }; } },
  { role: 'Engineer', dept: 'Engineering', n: 3, base: 'Engineering', task() {
      const z = Math.random() < .35 ? pick(ROOMS) : pick(ZONES.filter(q => !q.room && q.kind !== 'pantry'));
      return { zone: z, dur: rnd(8, 20), label: `Preventive maintenance in ${z.room ? 'room ' + z.room : z.name}` }; } },
  { role: 'Houseperson', dept: 'Housekeeping', n: 2, base: 'Uniform Room', task() {
      const z = pick(ZONES.filter(q => q.kind === 'pantry')); return { zone: z, dur: rnd(6, 12), label: `Restocking linen on floor ${fLabel(z.floor)}` }; } },
  { role: 'Minibar Attendant', dept: 'Housekeeping', n: 1, base: 'Housekeeping', task() {
      const r = pick(ROOMS); return { zone: r, dur: rnd(3, 5), label: `Restocking the minibar in ${r.room}` }; } },
  { role: 'Banquet Server', dept: 'Events', n: 3, base: 'Grand Ballroom', task(w) {
      w.out = !w.out; return w.out ? { zone: zoneOf('Main Kitchen'), dur: rnd(3, 6), label: 'Collecting plates from the main kitchen' } : { zone: zoneOf('Grand Ballroom'), dur: rnd(8, 15), label: 'Setting tables in the ballroom' }; } },
  { role: 'Restaurant Runner', dept: 'F&B', n: 2, base: 'Aurelia Kitchen', task(w) {
      w.out = !w.out; return w.out ? { zone: zoneOf('Aurelia Restaurant'), dur: rnd(2, 5), label: 'Running plates in Aurelia' } : { zone: zoneOf('Aurelia Kitchen'), dur: rnd(2, 5), label: 'Picking up from the pass' }; } },
  { role: 'Server', dept: 'F&B', n: 2, base: 'Halcyon Sky Bar', task() {
      const z = pick([zoneOf('Halcyon Sky Bar'), zoneOf('Club Lounge'), zoneOf('Sky Terrace')]); return { zone: z, dur: rnd(4, 9), label: `Serving guests in the ${z.name}` }; } },
];
const workers = [];
function workerNext(w) {
  const t = w.type.task(w); w.task = t.label;
  const n = t.floor != null ? t.floor : t.zone.floor, pt = t.pt || randPt(t.zone);
  w.go(n, pt.x, pt.z);
  w.legs.push({ k: 'call', fn: () => { w.task = t.label; } });
  w.legs.push({ k: 'work', t: 0, dur: t.dur, done: () => {} });
}
function spawnWorkforce() {
  for (const type of WTYPES) for (let i = 0; i < type.n; i++) {
    const z = zoneOf(type.base), home = { floor: z.floor, zone: z, x: z.cx, z: zIn(z, 4) };
    const w = new Agent({ name: newName(), role: type.role, short: type.role, dept: type.dept, lite: true, home, pool: 'WORK' });
    w.type = type;
    const t = type.task(w), n = t.floor != null ? t.floor : t.zone.floor, pt = t.pt || randPt(t.zone);
    w.floor = n; w.x = pt.x; w.z = pt.z; w.task = t.label; w.legs.push({ k: 'work', t: rnd(0, t.dur), dur: t.dur, done: () => {} });
    workers.push(w);
  }
}
const staffOn = n => workers.filter(w => !w.riding && w.floor === n).length + responders.filter(a => !a.riding && a.floor === n).length;

function setDept(key, opts = {}) {
  DEPT = DEPTS.find(d => d.key === key) || DEPTS[0];
  [...responders].forEach(removeAgent);
  const me = { name: 'Kevin Delacruz', role: DEPT.title, short: DEPT.title, dept: DEPT.uniform, player: true, color: 0x2a2d33, rank: 3, pool: 'TEAM', home: DEPT.player };
  responders = [mkMember(me), ...DEPT.team.map(mkMember)];
  SC = parseSC(listFor(DEPT)); CATS = [...new Set(SC.map(s => s.cat))];
  S.tickets = []; S.resolved = []; S.pend = []; S.stat = { resolved: 0, inSla: 0, mins: 0, first: 0, decided: 0, auto: 0 }; S.nextTurn = S.t + rnd(180, 360);
  openId = null; tab = 'queue';
  document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x.dataset.tab === 'queue'));
  catSel.innerHTML = '<option value="">All categories</option>' + CATS.map(c => `<option>${esc(c)}</option>`).join('');
  $('#opsTitle').textContent = DEPT.short + ' Operations'; $('#deptBtn').innerHTML = `<span class="dl">${esc(DEPT.name)}</span><span class="ds">${esc(DEPT.short)}</span> ▾`;
  $('#opsBody')._h = ''; $('#opsBody').dataset.v = '';
  syncMarkers(true);
  if (!opts.noSeed) shuffle(SC.filter(s => s.p >= 2 && hourIn(s.hours, S.hour))).slice(0, 3).forEach(sc => createTicket(sc, null, true));
  say(`You're now ${DEPT.title}. ${DEPT.team.length} people on your team.`, 0);
  if (viewFloor != null) buildInterior(viewFloor);
  renderDir(); renderOps();
}

/* ---------- tickets ---------- */
const hourIn = (hours, h) => !hours || hours.split(',').some(r => { const [a, b] = r.split('-').map(Number); return a <= b ? h >= a && h < b : h >= a || h < b; });
function resolveLoc(sc, roomNo, zoneOv) {
  const L = sc.loc; let z = zoneOv || null;
  const roomish = ['room', 'suite', 'pres', 'anyroom'].includes(L);
  if (!z && roomNo && roomish) z = ROOMS.find(r => r.room === roomNo);
  if (!z) {
    if (L === 'anyroom') z = pick(ROOMS);
    else if (L === 'room' || L === 'suite' || L === 'pres') z = pick(ROOMS.filter(r => r.kind === L));
    else if (L === 'idf') z = pick(ZONES.filter(q => q.kind === 'idf' && q.name.startsWith('IDF')));
    else if (L === 'remote') z = zoneByName(DEPT.office)[0];
    else if (L === 'pantry') z = pick(ZONES.filter(q => q.kind === 'pantry'));
    else z = pick(zoneByName(L));
  }
  if (!z) return null;
  const pt = randPt(z);
  return { floor: z.floor, zone: z, pt, label: z.room ? `${z.rtype} · ${z.room}` : `${z.name} · Floor ${fLabel(z.floor)}` };
}
const fmtT = m => { const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60); return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function log(tk, txt) { tk.log.push({ t: S.t, txt }); markDirty(tk); }
function at(dt, fn) { S.pend.push({ t: S.t + dt, fn }); }
function createTicket(sc, roomNo, quiet, zoneOv) {
  const loc = resolveLoc(sc, roomNo, zoneOv); if (!loc) return null;
  const ch = sc.from === 'guest' ? 'InTell' : sc.from === 'monitor' ? 'Switchboard' : 'Playbook';
  const others = shuffle(SC.filter(o => o.fix !== sc.fix && o.cat === sc.cat)).slice(0, 2).map(o => o.fix);
  while (others.length < 2) others.push(pick(SC.filter(o => o.fix !== sc.fix)).fix);
  const tk = { id: 'HT-' + (++S.seq), sc, loc, ch, created: S.t, status: 'New', stage: 0, log: [], tried: [], choice: null, tech: null,
    remote: sc.resp === 'IT-R' || sc.resp === 'R' || sc.loc === 'remote', options: shuffle([sc.fix, ...others]), hint: false, v: 0, p: sc.p };
  const vip = loc.zone.room && VIPS.find(v => v.room === loc.zone.room && v.status !== 'Departed');
  if (vip) { tk.vip = vip; tk.p = Math.max(1, sc.p - 1); }
  const who = sc.from === 'guest' ? `Guest in ${loc.zone.room ? 'room ' + loc.zone.room : loc.zone.name}` : sc.from === 'monitor' ? 'Monitoring' : sc.from;
  log(tk, `${ch} received: “${sc.report}” (${who})`);
  if (tk.vip) log(tk, `VIP guest: ${tk.vip.name} (${tk.vip.level}). Priority raised to P${tk.p}.`);
  S.tickets.unshift(tk);
  at(.6, () => { tk.stage = 1; tk.status = 'Routed';
    log(tk, ch === 'InTell' ? `InTell routed to IT · ${sc.cat} · ${ri(88, 98)}% confidence` : ch === 'Switchboard' ? `Switchboard matched the alert to ${sc.sys} and opened a ticket` : `Playbook categorized the ticket: ${sc.cat} · ${sc.sys}`); });
  at(1.3, () => { tk.stage = 2; tk.status = 'Fix suggested'; log(tk, `Playbook suggests: ${sc.fix}`);
    if (S.auto) choose(tk, sc.fix, true); else { tk.status = 'Awaiting you'; log(tk, 'Waiting for your decision'); } });
  if (sc.cascade.length) sc.cascade.forEach((t, i) => { const c = SC.find(o => o.title === t); if (c) at(2 + i * rnd(1.5, 3.5), () => createTicket(c)); });
  if (!quiet) say(`${tk.vip ? 'VIP · ' : ''}${tk.id} · ${sc.title} — ${loc.label}`, tk.p);
  renderDir(); return tk;
}
function choose(tk, fix, auto) {
  tk.choice = fix; tk.status = 'Queued'; tk.stage = 3;
  if (!auto) { S.stat.decided++; log(tk, `You chose: ${fix}`); } else log(tk, 'Automation applied the Playbook fix and queued dispatch');
  tk.auto = !!auto && !tk.tried.length;
}
function dispatch() {
  const q = S.tickets.filter(t => t.status === 'Queued').sort((a, b) => a.p - b.p || a.created - b.created);
  for (const tk of q) {
    const pool = tk.sc.resp === 'AV' ? ['AV', 'TEAM'] : ['TEAM'];
    let best = null, bd = 1e9;
    for (const a of responders) {
      if (!a.free || !pool.includes(a.pool)) continue;
      const d = Math.abs(fIdx(a.floor) - fIdx(tk.loc.floor)) + a.rank * 6 + (a.pool === pool[0] ? 0 : 20) - (a.role === 'Network Engineer' && /Network|Servers|Interfaces/.test(tk.sc.cat) ? 12 : 0) - (a.role === 'Systems Administrator' && /Servers|Cyber|PMS|Back Office/.test(tk.sc.cat) ? 8 : 0);
      if (d < bd) { bd = d; best = a; }
    }
    if (best) assign(tk, best);
  }
}
function assign(tk, a) {
  a.legs = []; a.state = 'busy'; a.ticket = tk; tk.tech = a; tk.stage = 4;
  const ok = tk.choice === tk.sc.fix, dur = tk.sc.min * (ok ? 1 : .5) * rnd(.85, 1.15);
  if (tk.remote) {
    tk.status = 'Working remotely'; log(tk, `${a.name} (${a.role}) picked it up remotely from their desk`);
    if (a.floor !== a.home.floor || Math.hypot(a.x - a.home.x, a.z - a.home.z) > .5) a.go(a.home.floor, a.home.x, a.home.z);
    a.legs.push({ k: 'call', fn: () => { tk.stage = 5; } });
    a.legs.push({ k: 'work', t: 0, dur: dur * .7, done: () => finish(tk, a, ok) });
  } else {
    tk.status = 'Dispatched'; log(tk, `${a.name} (${a.role}) dispatched to ${tk.loc.label}`);
    a.go(tk.loc.floor, tk.loc.pt.x, tk.loc.pt.z);
    a.legs.push({ k: 'call', fn: () => { tk.status = 'On site'; tk.stage = 5; log(tk, `${a.name.split(' ')[0]} is on site and working: ${tk.choice}`); } });
    a.legs.push({ k: 'work', t: 0, dur, done: () => finish(tk, a, ok) });
    if (tk.sc.resp === 'ENG') { const e = responders.find(r => r.pool === 'ENG'); if (e && e.free) { e.legs = []; e.state = 'busy'; e.ticket = tk; e.go(tk.loc.floor, tk.loc.pt.x + 1, tk.loc.pt.z); e.legs.push({ k: 'work', t: 0, dur, done: () => { e.ticket = null; e.state = 'returning'; e.go(e.home.floor, e.home.x, e.home.z); } }); log(tk, `${e.name} from Engineering is joining`); } }
  }
  markDirty(tk);
}
function finish(tk, a, ok) {
  a.ticket = null; a.state = 'returning';
  if (a.floor !== a.home.floor || Math.hypot(a.x - a.home.x, a.z - a.home.z) > .5) a.go(a.home.floor, a.home.x, a.home.z);
  if (ok) {
    tk.status = 'Resolved'; tk.stage = 6; tk.resolvedAt = S.t; tk.tech = a;
    const mins = S.t - tk.created, inSla = mins <= SLA[tk.p];
    S.stat.resolved++; S.stat.mins += mins; if (inSla) S.stat.inSla++; if (!tk.tried.length && !tk.auto && tk.choice) S.stat.first++; if (tk.auto) S.stat.auto++;
    if (tk.sc.from === 'guest' || tk.vip) {
      rate((inSla ? .012 : -.035) * (tk.vip ? 2 : 1), `${tk.vip ? 'VIP · ' : ''}${tk.sc.title}: ${inSla ? 'fixed in ' + Math.round(mins) + ' min' : 'fixed late, after ' + Math.round(mins) + ' min'}`);
      S.lastGuest = { title: tk.sc.title, mins: Math.round(mins), inSla };
      if (!inSla) addLoss(tk.vip ? rnd(1500, 3000) : rnd(75, 250), `Service credit: ${tk.sc.title}${tk.vip ? ' (VIP ' + tk.vip.short + ')' : ''}`);
    }
    if (/walked/i.test(tk.sc.title)) addLoss(900, 'Walked a guest to a partner hotel for the night');
    if (tk.lostRev > 25) addLoss(tk.lostRev, `Lost sales during “${tk.sc.title}”`, true);
    log(tk, `Resolved by ${a.name} in ${Math.round(mins)} min${inSla ? '' : ' (SLA missed)'}${tk.ch === 'InTell' ? '. InTell let the guest know.' : ''}`);
    S.tickets = S.tickets.filter(t => t !== tk); S.resolved.unshift(tk); S.resolved.length = Math.min(S.resolved.length, 60);
    applyEffect(tk.sc.effect); recordTicket(tk, a, mins, inSla);
    say(`${tk.id} resolved · ${tk.sc.title}`, 0);
  } else {
    tk.tried.push(tk.choice); log(tk, `“${tk.choice}” didn't fix it. Symptoms persist.`);
    if (tk.sc.from === 'guest' || tk.vip) rate(-.02, `Wrong fix tried first: ${tk.sc.title}`);
    tk.choice = null; tk.tech = null; tk.stage = 2;
    if (S.auto) choose(tk, tk.sc.fix, true); else tk.status = 'Awaiting you';
    say(`${tk.id}: that fix didn't work. Try another.`, 2);
  }
  markDirty(tk); renderDir();
}
function randomScenario() {
  const h = S.hour, wts = SC.map(sc => ({ 1: .35, 2: 1, 3: 1.6, 4: 1.2 })[sc.p] * (sc.hours ? (hourIn(sc.hours, h) ? 3 : .15) : 1));
  let r = Math.random() * wts.reduce((a, b) => a + b, 0);
  for (let i = 0; i < SC.length; i++) { r -= wts[i]; if (r <= 0) return SC[i]; } return SC[0];
}

/* ================= UI ================= */
let tab = 'queue', openId = null, dirty = true;
const markDirty = tk => { if (tk) tk.v++; dirty = true; };
let toastT = 0;
function say(txt, p) {
  $('#tkTime').textContent = fmtT(S.t); $('#tkText').textContent = txt;
  if (p === 1) { const t = $('#toast'); t.textContent = '⚠ ' + txt; t.style.display = 'block'; toastT = 4; }
}
function renderDir() {
  const open = {}; S.tickets.forEach(t => { const o = open[t.loc.floor] || (open[t.loc.floor] = { n: 0, p: 9 }); o.n++; o.p = Math.min(o.p, t.p); });
  const groups = ['Sky floor', 'Offices', 'Presidential suites', 'Master suites', 'Views & events', 'Guest rooms', 'Public floors', 'Back of house'];
  const vf = new Set(VIPS.filter(v => v.status === 'In house').map(v => roomZone(v).floor));
  const rows = f => { const o = open[f.n]; return `<button class="fl${viewFloor === f.n ? ' cur' : ''}" data-f="${f.n}"><span class="n">${fLabel(f.n)}</span><span class="t">${vf.has(f.n) ? '<span class="vstar">★</span> ' : ''}${esc(f.title)}<small>${esc(f.group === 'Guest rooms' ? 'Deluxe rooms · park and city views' : f.zones.filter(z => !/^IDF|Pantry/.test(z.name)).slice(0, 3).map(z => z.name).join(', '))}</small></span>${o ? `<span class="badge ${o.p === 1 ? 'p1' : o.p >= 3 ? 'lo' : ''}">${o.n}</span>` : ''}</button>`; };
  const html = groups.map(g => {
    const fs = FLOORS.filter(f => f.group === g).sort((a, b) => b.n - a.n); const cnt = fs.reduce((a, f) => a + (open[f.n] ? open[f.n].n : 0), 0);
    const opened = g !== 'Guest rooms' || (viewFloor != null && FL[viewFloor].group === 'Guest rooms') || dirOpen;
    return `<details ${opened ? 'open' : ''} data-g="${g}"><summary>${g}${cnt ? ` · ${cnt} open` : ''}</summary>${fs.map(rows).join('')}</details>`;
  }).join('');
  const dl = $('#dirList'); if (dl._h !== html) { dl.innerHTML = html; dl._h = html; }
  const mc = S.tickets.length; $('#mobCount').textContent = mc ? `(${mc})` : '';
}
let dirOpen = false;
$('#dirList').addEventListener('click', e => { const b = e.target.closest('.fl'); if (b && e.detail === 0) { enterFloor(+b.dataset.f); closeSheets(); } });
$('#dirList').addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.g === 'Guest rooms') dirOpen = e.target.open; }, true);

const pClass = p => 'p' + p;
const stClass = s => /Awaiting|Queued/.test(s) ? 'wait' : s === 'Resolved' ? 'done' : 'go';
const age = tk => Math.round(((tk.resolvedAt || S.t) - tk.created));
function renderOps() {
  const st = S.stat, avg = st.resolved ? Math.round(st.mins / st.resolved) : 0;
  const k = [[S.tickets.length, 'Open tickets'], [st.resolved, 'Resolved'], [avg ? avg + ' min' : '—', 'Avg time to fix'],
    [st.resolved ? Math.round(st.inSla / st.resolved * 100) + '%' : '—', 'Within SLA'], ['★ ' + S.guest.toFixed(2), 'Guest score'],
    S.auto ? [st.resolved ? Math.round(st.auto / st.resolved * 100) + '%' : '—', 'Auto-resolved'] : [st.decided ? Math.round(st.first / Math.max(1, st.decided) * 100) + '%' : '—', 'Your first-time fix']];
  $('#kpis').innerHTML = k.map(([v, l]) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`).join('');
  const body = $('#opsBody');
  if (openId) { const tk = S.tickets.find(t => t.id === openId) || S.resolved.find(t => t.id === openId); if (tk) { if (body.dataset.v !== tk.id + tk.v) { body.innerHTML = detail(tk); body.dataset.v = tk.id + tk.v; } const da = $('#detAge'); if (da) { da.textContent = `${age(tk)} of ${SLA[tk.p]} min SLA`; da.style.color = age(tk) > SLA[tk.p] ? 'var(--p1)' : ''; } return; } openId = null; }
  body.dataset.v = ''; let html;
  if (tab === 'queue') {
    const list = [...S.tickets].sort((a, b) => (a.status === 'Awaiting you' ? -1 : 0) - (b.status === 'Awaiting you' ? -1 : 0) || a.p - b.p || a.created - b.created);
    html = list.length ? list.map(tk => `<button class="tk" data-id="${tk.id}"><span class="pri ${pClass(tk.p)}">P${tk.p}</span><span class="tt">${tk.vip ? '<span class="vchip">VIP</span>' : ''}${esc(tk.sc.title)}</span><span class="age" data-age="${tk.id}"></span><span class="tm"><span class="st ${stClass(tk.status)}">${esc(tk.status)}</span><span>${esc(tk.loc.label)}</span><span>${tk.ch}</span></span></button>`).join('')
      : `<div class="empty">All quiet. No open tickets.<br>Trigger a scenario to test your team.</div>`;
  } else if (tab === 'done') {
    html = S.resolved.length ? S.resolved.map(tk => `<button class="tk" data-id="${tk.id}"><span class="pri ${pClass(tk.p)}">P${tk.p}</span><span class="tt">${esc(tk.sc.title)}</span><span class="age">${age(tk)} min</span><span class="tm"><span class="st done">${age(tk) <= SLA[tk.p] ? 'Within SLA' : 'SLA missed'}</span><span>${esc(tk.loc.label)}</span><span>${esc(tk.tech ? tk.tech.name : '')}</span></span></button>`).join('') : `<div class="empty">Resolved tickets will show here.</div>`;
  } else if (tab === 'vip') {
    const act = VIPS.filter(v => v.status !== 'Departed'), ord = v => v.status === 'Arriving now' ? 0 : v.status === 'Arriving' ? 1 : 2;
    act.sort((a, b) => ord(a) - ord(b) || (a.eta || 0) - (b.eta || 0) || a.level.localeCompare(b.level));
    const day = m => Math.floor(m / 1440) === Math.floor(S.t / 1440) ? 'today' : DAYS[Math.floor(m / 1440) % 7];
    html = `<div class="ppl"><b>${act.length}</b> VIPs and special guests<span>${act.filter(v => v.status.startsWith('Arriving')).length} arriving · ${act.filter(v => v.status === 'In house').length} in house</span></div>` + act.map(v => {
      const open = S.tickets.filter(t => t.vip === v).length;
      const st = v.status === 'Arriving' ? `Arriving ${day(v.eta)} ${fmtT(v.eta)}` : v.status === 'Arriving now' ? 'Arriving now' : v.departs ? `In house · departs ${day(v.departs)} ${fmtT(v.departs)}` : 'In house';
      return `<div class="vip"><div class="vh"><span class="vl" style="background:${vipColor(v)}">${esc(v.level)}</span><b>${esc(v.name)}</b></div><small>${esc(v.who)}</small>
        <div class="vm">${esc(roomLabel(v))} · <span class="${v.status === 'In house' ? 'st done' : 'st wait'}">${st}</span>${open ? ` · <span style="color:var(--p2)">${open} open ticket${open > 1 ? 's' : ''}</span>` : ''}</div>
        <ul>${v.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
        <div class="acts" style="margin:6px 0 0"><button class="btn" data-vroom="${v.room}" style="min-height:34px;padding:0 12px">Go to room</button>${v.status.startsWith('Arriving') ? '<button class="btn" data-ent style="min-height:34px;padding:0 12px">Watch the entrance</button>' : ''}</div></div>`;
    }).join('');
  } else {
    const tot = Object.values(S.staff).reduce((x, y) => x + y, 0);
    html = `<div class="ppl"><b>${tot}</b> people work at The Halcyon<span>${S.hires} hired · ${S.leavers} left since you started</span></div>` + responders.map((a, i) => `<div class="team"><span><span class="dot ${a.ticket || a.leaving ? 'busy' : ''}"></span><b>${esc(a.name)}</b>${a.player ? ' (you)' : ''} · ${esc(a.role)}${a.newHire ? ' <em class="tagn">New hire</em>' : ''}${a.leaving ? ' <em class="tagl">Leaving</em>' : ''}</span><button class="btn" data-follow="${i}" style="min-height:34px;padding:0 12px">Follow</button><small>${a.leaving ? esc(a.leaving) + (a.exiting ? ' · clearing out their locker' : ' · finishing current work') : a.ticket ? esc(`${a.ticket.id} · ${a.ticket.status} · ${a.ticket.loc.label}`) : a.state === 'returning' ? 'Heading back to base' : 'Available'} · ${esc(a.where())}</small></div>`).join('')
      + `<div class="log" style="margin:12px 14px 16px"><p style="color:var(--champ)">Comings and goings</p>${S.people.length ? S.people.slice(0, 10).map(p => `<p><b>${fmtT(p.t)}</b>${esc(p.txt)}</p>`).join('') : '<p>No staffing changes yet.</p>'}</div>`;
  }
  if (body._h !== html) { body.innerHTML = html; body._h = html; }
  if (tab === 'queue') body.querySelectorAll('[data-age]').forEach(el => { const tk = S.tickets.find(t => t.id === el.dataset.age); if (!tk) return; const a = age(tk); el.textContent = a + ' min'; el.parentNode.classList.toggle('breach', a > SLA[tk.p]); });
}
function detail(tk) {
  const sc = tk.sc, steps = ['Intake', 'Routed', 'Playbook', 'Dispatch', 'Resolved'], si = [0, 1, 2, 3, 3, 3, 4][tk.stage];
  const chanH = tk.ch === 'InTell' ? 'Guest message via InTell' : tk.ch === 'Switchboard' ? 'System alert via Switchboard' : `Staff ticket via Playbook · ${esc(sc.from)}`;
  const manualOpen = tk.status === 'Awaiting you';
  const showPB = !manualOpen || tk.hint;
  return `<div class="det"><button class="back" data-back>← Back to ${tab === 'done' ? 'resolved' : 'queue'}</button>
  <div style="display:flex;gap:8px;align-items:center;margin-top:4px"><span class="pri ${pClass(tk.p)}">P${tk.p}</span><b>${tk.id}</b>${tk.vip ? '<span class="vchip">VIP</span>' : ''}<span class="st ${stClass(tk.status)}">${esc(tk.status)}</span></div>
  <h3>${esc(sc.title)}</h3>
  <div class="meta"><span>${esc(tk.loc.label)}</span><span>${esc(sc.sys)}</span><span>${esc(sc.cat)}</span><span>Opened ${fmtT(tk.created)}</span><span id="detAge">${age(tk)} of ${SLA[tk.p]} min SLA</span></div>
  <div class="pipe">${steps.map((s, i) => `<div class="${i < si || tk.stage === 6 ? 'done' : i === si ? 'now' : ''}">${s}</div>`).join('')}</div>
  ${tk.vip ? `<div class="card" style="border-color:${vipColor(tk.vip)}"><h4 style="color:${vipColor(tk.vip)}">★ ${esc(tk.vip.level)} guest · ${esc(tk.vip.name)}</h4><div style="font-size:13.5px">${esc(tk.vip.who)}</div><ol>${tk.vip.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ol></div>` : ''}
  <div class="card"><h4>${chanH}</h4><div class="bubble">${esc(sc.report)}</div></div>
  ${manualOpen ? `<div class="card"><h4>Your call: choose the fix${tk.tried.length ? ' · ' + tk.tried.length + ' tried' : ''}</h4>${tk.options.map((o, i) => `<button class="opt" data-opt="${i}" ${tk.tried.includes(o) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}
    ${tk.hint ? '' : `<div class="acts"><button class="btn" data-hint>Ask Playbook</button></div>`}</div>` : ''}
  ${showPB ? `<div class="card"><h4>Playbook suggestion</h4><b style="font-weight:500">${esc(sc.fix)}</b><ol>${sc.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
  <div class="acts">${tk.status !== 'Resolved' ? `<button class="btn" data-goto>Go to location</button>` : ''}${tk.tech && tk.status !== 'Resolved' ? `<button class="btn" data-follow="${responders.indexOf(tk.tech)}">Follow ${esc(tk.tech.name.split(' ')[0])}</button>` : ''}</div>
  <div class="log">${tk.log.slice().reverse().map(l => `<p><b>${fmtT(l.t)}</b>${esc(l.txt)}</p>`).join('')}</div></div>`;
}
$('#opsBody').addEventListener('pointerdown', e => { const t = e.target.closest('.tk'); if (t && e.button === 0) { openId = t.dataset.id; $('#opsBody')._h = ''; renderOps(); } });
$('#dirList').addEventListener('pointerdown', e => { const b = e.target.closest('.fl'); if (b && e.button === 0) { e.preventDefault(); enterFloor(+b.dataset.f); closeSheets(); } });
$('#opsBody').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const tk = S.tickets.find(x => x.id === openId) || S.resolved.find(x => x.id === openId);
  if (t.dataset.id) { openId = t.dataset.id; }
  else if (t.hasAttribute('data-back')) openId = null;
  else if (t.dataset.opt != null && tk) choose(tk, tk.options[+t.dataset.opt], false);
  else if (t.hasAttribute('data-hint') && tk) { tk.hint = true; markDirty(tk); }
  else if (t.hasAttribute('data-goto') && tk) { enterFloor(tk.loc.floor); closeSheets(); }
  else if (t.dataset.vroom) { const z = ROOMS.find(r => r.room === +t.dataset.vroom); following = null; enterFloor(z.floor); closeSheets(); }
  else if (t.hasAttribute('data-ent')) { $('#entBtn').click(); }
  else if (t.dataset.follow != null) { const a = responders[+t.dataset.follow]; following = a; enterFloor(a.riding ? a.rideTo : a.floor); closeSheets(); }
  $('#opsBody').dataset.v = ''; $('#opsBody')._h = ''; renderOps();
});
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; openId = null; $('#opsBody')._h = ''; document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b)); renderOps(); });
$('#speed').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setSpeed(+b.dataset.s); });
let lastSpeed = 1;
function setSpeed(s) { if (s) lastSpeed = s; S.speed = s; document.querySelectorAll('#speed button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.s === s)); }
$('#mode').onclick = () => {
  S.auto = !S.auto; const b = $('#mode');
  b.textContent = S.auto ? 'Automation on' : 'Manual: you fix it'; b.className = 'btn ' + (S.auto ? 'on' : 'manual'); b.setAttribute('aria-pressed', S.auto);
  if (S.auto) S.tickets.filter(t => t.status === 'Awaiting you').forEach(t => choose(t, t.sc.fix, true));
  say(S.auto ? 'Automation on. Playbook applies fixes and dispatches your team.' : 'Manual mode. New tickets wait for you to choose the fix.', 0); renderOps();
};
$('#load').onchange = e => { S.load = e.target.value; };
$('#autoGen').onchange = e => { S.autoGen = e.target.checked; };
// scenario library
const catSel = $('#cat'); CATS.forEach(c => catSel.insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`));
const LOCN = sc => ({ anyroom: 'Any guest room', room: 'Deluxe room', suite: 'Master suite', pres: 'Presidential suite', idf: 'Floor network closet', remote: 'Remote / systems' })[sc.loc] || sc.loc;
function renderLib() {
  const q = $('#q').value.trim().toLowerCase(), c = catSel.value;
  const list = SC.filter(s => (!c || s.cat === c) && (!q || (s.title + s.sys + s.cat + s.from + s.loc + s.report).toLowerCase().includes(q)));
  $('#scList').innerHTML = list.length ? list.map(s => `<div class="sc"><span class="pri ${pClass(s.p)}">P${s.p}</span><span class="tt">${esc(s.title)}${s.custom ? ' <span class="tagn">Custom</span>' : ''}</span><button class="btn" data-sc="${s.id}">Trigger</button><small>${esc(s.cat)} · ${esc(LOCN(s))} · ${s.from === 'guest' ? 'InTell' : s.from === 'monitor' ? 'Switchboard' : 'Playbook'} · ${esc(s.sys)}</small></div>`).join('')
    : `<div class="empty">No scenarios match.</div>`;
  $('#libH').textContent = `${DEPT.short} scenarios · ${list.length} of ${SC.length}`;
}
$('#q').oninput = renderLib; catSel.onchange = renderLib;
$('#libBtn').onclick = () => { $('#lib').classList.add('show'); renderLib(); setTimeout(() => $('#q').focus(), 50); };
$('#libClose').onclick = () => $('#lib').classList.remove('show');
$('#lib').addEventListener('click', e => { if (e.target.id === 'lib') $('#lib').classList.remove('show'); });
const trig = sc => { const rn = parseInt($('#room').value, 10); const tk = createTicket(sc, rn || null); if (tk) toast(`${tk.id} created · ${tk.loc.label}`); };
$('#scList').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (b) trig(SC[+b.dataset.sc]); });
$('#randBtn').onclick = () => trig(pick(SC));
function toast(t) { const el = $('#toast'); el.textContent = t; el.style.display = 'block'; toastT = 3; }
// mobile sheets
function closeSheets() { if (innerWidth > 900) return; document.querySelectorAll('.side').forEach(s => s.classList.remove('open')); document.body.classList.remove('sheet'); document.querySelectorAll('.mobnav button').forEach(x => x.setAttribute('aria-pressed', x.dataset.p === 'none')); }
document.querySelector('.mobnav').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const p = b.dataset.p;
  document.querySelectorAll('.side').forEach(s => s.classList.toggle('open', s.id === p));
  document.body.classList.toggle('sheet', p !== 'none');
  document.querySelectorAll('.mobnav button').forEach(x => x.setAttribute('aria-pressed', x === b));
});
/* ================= PERFORMANCE: five-star rating and revenue ================= */
const FIVE_STAR = 4.70, AT_RISK = 4.50;
const rateStatus = g => g >= FIVE_STAR ? { label: 'Five-Star', cls: 'five' } : g >= AT_RISK ? { label: 'Five-Star at risk', cls: 'risk' } : { label: 'Below five-star', cls: 'low' };
const starStr = g => { const n = Math.max(0, Math.min(5, Math.round(g))); return '★'.repeat(n) + '☆'.repeat(5 - n); };
function rate(d, reason) {
  const before = rateStatus(S.guest).cls;
  S.guest = Math.min(5, Math.max(3, S.guest + d));
  S.rateLog.unshift({ t: S.t, d, reason }); S.rateLog.length = Math.min(S.rateLog.length, 40);
  const after = rateStatus(S.guest).cls;
  if (before !== after) { if (after === 'five') say(`The Halcyon is back at a five-star rating: ${S.guest.toFixed(2)}.`, 0); else toast(`⚠ Guest rating ${S.guest.toFixed(2)}: ${rateStatus(S.guest).label}.`); }
}
const RATES = { 'Deluxe Park View': 1450, 'Deluxe City View': 1195, 'Park Master Suite': 4800, 'Skyline Master Suite': 4200, 'Presidential Suite · Central Park': 18500, 'Presidential Suite · Skyline': 16000 };
const OUTLETS = [
  { key: 'aurelia', name: 'Aurelia Restaurant', daily: 38000, w: [0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 0, 1, 4, 4, 2, 1, 1, 2, 6, 9, 9, 8, 5, 2] },
  { key: 'ird', name: 'In-Room Dining', daily: 14000, w: [1, 1, .5, .3, .3, 1, 4, 7, 7, 5, 2, 2, 3, 3, 2, 1, 1, 2, 4, 5, 5, 4, 3, 2] },
  { key: 'champ', name: 'Champagne Bar', daily: 9000, w: [2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 3, 4, 6, 7, 7, 6, 5, 3] },
  { key: 'sky', name: 'Sky Bar & Terrace', daily: 16000, w: [5, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 4, 6, 8, 9, 9, 8, 7] },
  { key: 'club', name: 'Club Lounge', daily: 3000, w: [0, 0, 0, 0, 0, 0, 2, 5, 5, 3, 1, 1, 1, 1, 1, 1, 2, 4, 4, 3, 1, 0, 0, 0] },
  { key: 'events', name: 'Banquets & events', daily: 42000, w: [0, 0, 0, 0, 0, 0, 0, 1, 3, 4, 4, 5, 6, 5, 3, 2, 2, 3, 6, 8, 8, 6, 3, 1] },
  { key: 'spa', name: 'Spa, pool & fitness', daily: 17000, w: [0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 3, 2, 0, 0] },
  { key: 'other', name: 'Boutique, valet & minibar', daily: 8000, w: [1, 0, 0, 0, 0, 0, 1, 2, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 2, 1] }];
OUTLETS.forEach(o => { o.sum = o.w.reduce((a, b) => a + b, 0); });
const FNB = ['aurelia', 'ird', 'champ', 'sky', 'club'];
const ZONE_OUTLET = { 'Aurelia Restaurant': 'aurelia', 'Aurelia Kitchen': 'aurelia', 'Private Dining': 'aurelia', 'Wine Cellar & Host': 'aurelia', 'Champagne Bar': 'champ',
  'Halcyon Sky Bar': 'sky', 'Sky Terrace': 'sky', 'Sky Kitchen': 'sky', 'Club Lounge': 'club', 'In-Room Dining': 'ird', 'Main Kitchen': 'ird', 'Grand Ballroom': 'events',
  'Sales & Catering': 'events', 'Meeting Rooms': 'events', 'Event Tech & AV': 'events', 'Spa': 'spa', 'Spa Reception': 'spa', 'Pool': 'spa', 'Fitness': 'spa', 'Halcyon Boutique': 'other' };
const occRate = () => .88 + .04 * Math.sin(S.t / 300);
const newRevDay = () => ({ rooms: 0, roomNights: 0, lost: 0, ...Object.fromEntries(OUTLETS.map(o => [o.key, 0])) });
const revTotal = d => d.rooms + OUTLETS.reduce((a, o) => a + d[o.key], 0);
const fnbTotal = d => FNB.reduce((a, k) => a + d[k], 0);
const money = (n, compact) => compact && n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : compact && n >= 1e4 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n).toLocaleString('en-US');
function outOfOrder() { const o = new Set(); S.tickets.forEach(t => { if (t.loc.zone.room && /bed bugs|leaking from ceiling/i.test(t.sc.title)) o.add(t.loc.zone.room); }); return o; }
function roomDaily() {
  const ooo = outOfOrder(), vipRooms = new Set(VIPS.filter(v => v.status === 'In house').map(v => v.room)), occ = occRate();
  let rev = 0, nights = 0, lost = 0;
  for (const r of ROOMS) { const rt = RATES[r.rtype] || 1200, o = vipRooms.has(r.room) ? 1 : occ; if (ooo.has(r.room)) { lost += rt * o; continue; } rev += rt * o; nights += o; }
  return { rev, nights, lost };
}
const PARTY = { room: 1.7, suite: 2.6, pres: 3.8 };
function inHouse() {
  const ooo = outOfOrder(), vip = new Map(VIPS.filter(v => v.status === 'In house').map(v => [v.room, v])), occ = occRate();
  let rooms = 0, guests = 0;
  for (const r of ROOMS) { if (ooo.has(r.room)) continue; const v = vip.get(r.room), o = v ? 1 : occ; rooms += o; guests += o * (PARTY[r.kind] || 1.7) + (v ? (v.detail || 0) : 0); }
  return { rooms: Math.round(rooms), guests: Math.round(guests), vips: vip.size };
}
function outletHit(key) {
  let f = 1, worst = null;
  for (const t of S.tickets) {
    const o = ZONE_OUTLET[t.loc.zone.name];
    const hit = o === key || (!o && FNB.includes(key) && t.p <= 2 && /Payments|POS|Internet edge|Ordering/i.test(t.sc.sys + ' ' + t.sc.cat));
    if (hit) { const k = [0, .35, .6, .85, .95][t.p]; if (k < f) { f = k; worst = t; } }
  }
  return { f, worst };
}
function accrue(T, hour, live) {
  const R = S.rev.today, rd = roomDaily(), m = T / 1440;
  R.rooms += rd.rev * m; R.roomNights += rd.nights * m; R.lost += rd.lost * m;
  for (const o of OUTLETS) {
    const base = o.daily * o.w[hour] / o.sum * T / 60, hit = live ? outletHit(o.key) : { f: 1 };
    R[o.key] += base * hit.f;
    if (hit.f < 1) { const l = base * (1 - hit.f); R.lost += l; hit.worst.lostRev = (hit.worst.lostRev || 0) + l; }
  }
}
function closeDay(newDay) {
  const R = S.rev.today, total = revTotal(R);
  if (total > 0) {
    S.rev.hist.unshift({ day: S.rev.day, total, rooms: R.rooms, fnb: fnbTotal(R), events: R.events, spa: R.spa, lost: R.lost, adr: R.roomNights ? R.rooms / R.roomNights : 0, revpar: R.rooms / ROOMS.length, occ: Math.min(1, R.roomNights / ROOMS.length), rating: S.guest });
    S.rev.hist.length = Math.min(S.rev.hist.length, 14);
    say(`Night audit closed ${DAYS[S.rev.day % 7]}: ${money(total)} in revenue, RevPAR ${money(R.rooms / ROOMS.length)}.`, 0);
  }
  S.rev.day = newDay; S.rev.today = newRevDay(); S.rev.losses = [];
}
function addLoss(amount, reason, counted) { if (!counted) S.rev.today.lost += amount; S.rev.losses.unshift({ t: S.t, amount: Math.round(amount), reason }); S.rev.losses.length = Math.min(S.rev.losses.length, 40); }
const REV5 = ['Flawless stay. The view of Central Park from our room was unreal.', 'The concierge got us Broadway tickets in under an hour.', 'Dinner at Aurelia on the 36th floor was the highlight of our trip.',
  'The staff remembered our names from the first day.', 'The Sky Bar at sunset is worth the trip on its own.', 'Every single person here made us feel looked after.'];
const REV4 = ['Beautiful hotel. Room service took a little longer than expected one night.', 'Great stay overall, though the Wi-Fi was slow one evening.', 'Lovely suite and staff. Check-in was a bit busy.'];
const REV3 = ['Gorgeous property, but a problem in our room took too long to sort out.', 'The staff were kind, but we waited a long time for help.'];
function reviewTick() {
  const g = S.guest, lg = S.lastGuest, r = Math.random();
  let stars = g >= 4.85 ? 5 : g >= FIVE_STAR ? (r < .8 ? 5 : 4) : g >= AT_RISK ? (r < .5 ? 4 : 3) : (r < .3 ? 4 : 3), text;
  if (lg && !lg.used && Math.random() < .6) { lg.used = true;
    if (lg.inSla) { stars = Math.max(stars, 5); text = `Our “${lg.title.toLowerCase()}” issue was fixed in ${lg.mins} minutes. That's real five-star service.`; }
    else { stars = Math.min(stars, 3); text = `“${lg.title}” took ${lg.mins} minutes to fix. Not what I expect from a five-star hotel.`; } }
  else text = pick(stars === 5 ? REV5 : stars === 4 ? REV4 : REV3);
  const who = pick(['A couple from London', 'A family from Madrid', 'A business traveler from Chicago', 'A guest from Tokyo', 'A couple from Toronto', 'A returning guest', 'A guest from São Paulo', 'A guest from Dubai']);
  S.reviews.unshift({ t: S.t, stars, text, who }); S.reviews.length = Math.min(S.reviews.length, 20);
  say(`New review ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)} “${text}”`, 0);
}
function perfTick(T) {
  const day = Math.floor(S.t / 1440); if (day !== S.rev.day) closeDay(day);
  accrue(T, Math.floor(S.hour), true);
  const hr = Math.floor(S.t / 60);
  if (hr !== S.lastHour) { S.lastHour = hr; S.guest += (4.80 - S.guest) * .06; S.rateHist.push({ t: S.t, g: S.guest }); if (S.rateHist.length > 48) S.rateHist.shift(); }
  if (S.t > S.nextReview) { S.nextReview = S.t + rnd(90, 180); reviewTick(); }
}
function seedPerformance() {
  const day = Math.floor(S.t / 1440);
  S.rev = { day, today: newRevDay(), losses: [], hist: [] };
  for (let m = day * 1440; m < S.t; m += 10) accrue(Math.min(10, S.t - m), Math.floor((m / 60) % 24), false);
  for (let i = 1; i <= 6; i++) { const total = rnd(470000, 545000), rooms = total * rnd(.68, .72), occ = rnd(.84, .93);
    S.rev.hist.push({ day: day - i, total, rooms, fnb: total * .16, events: total * .08, spa: total * .03, lost: rnd(1200, 9000), adr: rooms / (occ * ROOMS.length), revpar: rooms / ROOMS.length, occ, rating: rnd(4.74, 4.88) }); }
  S.rateHist = Array.from({ length: 24 }, (_, i) => ({ t: S.t - (24 - i) * 60, g: 4.8 + Math.sin(i / 3) * .03 + rnd(-.015, .015) }));
  S.rateLog = []; S.reviews = []; S.nextReview = S.t + 40; S.lastHour = Math.floor(S.t / 60);
}

/* ================= SAVES (local database) ================= */
let DAYLOG = { total: 0, byDept: {}, best: {} };
const MILESTONES = [7, 14, 30, 50, 100, 180, 365, 500, 1000];
function countDay(n) {
  if (!started || n <= 0) return;
  S.shiftDays = (S.shiftDays || 0) + n; DAYLOG.total += n;
  DAYLOG.byDept[DEPT.key] = (DAYLOG.byDept[DEPT.key] || 0) + n;
  DAYLOG.best[DEPT.key] = Math.max(DAYLOG.best[DEPT.key] || 0, S.shiftDays);
  DB.put('meta', DAYLOG, 'days').catch(() => {});
  const m = MILESTONES.find(x => x === DAYLOG.total);
  say(m ? `Milestone: ${m} days cycled through at The Halcyon. Day ${S.shiftDays + 1} of this ${DEPT.short} shift begins.` : `Day ${S.shiftDays + 1} of your ${DEPT.short} shift begins. ${DAYLOG.total} day${DAYLOG.total === 1 ? '' : 's'} cycled through in total.`, 0);
  if (m) toast(`${m} days cycled through. Nice run.`);
}
let started = false, SLOTS = {}, LASTSAVE = null, playerName = 'Kevin Delacruz', saveT = 0, lastSaved = 0;
const SEED_VERSION = 1;
async function seedScenarios() {
  const have = await DB.all('scenarios'), v = await DB.get('meta', 'seedVersion');
  if (v === SEED_VERSION && have.length) return;
  const ex = new Map(have.map(r => [r.key, r]));
  const out = DEPTS.flatMap(d => rawFor(d).map(l => parseLine(l, d.key))).map(r => { const e = ex.get(r.key); return !e ? r : e.edited ? e : { ...r, enabled: e.enabled !== false }; });
  await DB.bulkPut('scenarios', out); await DB.put('meta', SEED_VERSION, 'seedVersion');
}
async function reloadScenarios() {
  const recs = await DB.all('scenarios'); if (recs.length) SCEN = recs;
  SC = parseSC(listFor(DEPT)); CATS = [...new Set(SC.map(x => x.cat))];
  catSel.innerHTML = '<option value="">All categories</option>' + CATS.map(c => `<option>${esc(c)}</option>`).join('');
}
async function loadSlots() {
  const saves = await DB.all('saves'); SLOTS = {};
  for (const sv of saves) if (!SLOTS[sv.dept] || SLOTS[sv.dept].savedAt < sv.savedAt) SLOTS[sv.dept] = sv;
  const l = await DB.get('meta', 'last'); LASTSAVE = l && SLOTS[l.dept] && SLOTS[l.dept].id === l.id ? SLOTS[l.dept] : null;
}
function snapshot() {
  return { id: S.saveId, dept: DEPT.key, t: S.t, days: S.shiftDays || 0, guest: S.guest, stat: { ...S.stat }, staff: { ...S.staff }, hires: S.hires, leavers: S.leavers,
    eom: S.eom.map(e => ({ ...e })), people: S.people.slice(0, 30), seq: S.seq, nextStaff: S.nextStaff, nextTurn: S.nextTurn, nextVip,
    speed: S.speed || lastSpeed, auto: S.auto, load: S.load, autoGen: S.autoGen,
    team: responders.filter(a => !a.player && !a.leaving).map(a => ({ spec: a.spec, name: a.name, newHire: !!a.newHire, joined: a.joined || 0 })),
    vips: VIPS.map(v => ({ ...v })),
    open: S.tickets.map(t => ({ key: t.sc.key, zone: t.loc.zone.name, floor: t.loc.floor, room: t.loc.zone.room || null, created: t.created, breached: !!t.breached, lostRev: t.lostRev || 0 })),
    rev: JSON.parse(JSON.stringify(S.rev)), rateLog: S.rateLog.slice(0, 40), rateHist: S.rateHist.slice(-48), reviews: S.reviews.slice(0, 20), lastGuest: S.lastGuest, nextReview: S.nextReview,
    savedAt: Date.now(), version: 2 };
}
async function autosave() {
  if (!started || !S.saveId || resetting) return;
  const sv = snapshot();
  await DB.put('saves', sv); await DB.put('meta', { id: sv.id, dept: sv.dept }, 'last');
  SLOTS[sv.dept] = sv; LASTSAVE = sv; lastSaved = Date.now();
  $('#saveState').textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') autosave(); });
addEventListener('pagehide', () => { autosave(); });
function syncControls() {
  const b = $('#mode'); b.textContent = S.auto ? 'Automation on' : 'Manual: you fix it'; b.className = 'btn ' + (S.auto ? 'on' : 'manual'); b.setAttribute('aria-pressed', S.auto);
  $('#load').value = S.load; $('#autoGen').checked = S.autoGen;
}
function restoreGame(sv) {
  setDept(sv.dept, { noSeed: true });
  Object.assign(S, { t: sv.t, guest: sv.guest, stat: { ...sv.stat }, staff: { ...sv.staff }, hires: sv.hires || 0, leavers: sv.leavers || 0, eom: sv.eom || S.eom, people: sv.people || [],
    nextStaff: sv.nextStaff, nextTurn: sv.nextTurn, auto: sv.auto !== false, load: sv.load || 'Normal', autoGen: sv.autoGen !== false, seq: sv.seq || S.seq, saveId: sv.id, shiftDays: sv.days != null ? sv.days : Math.floor(sv.t / 1440) });
  S.hour = (S.t / 60) % 24; S.day = Math.floor(S.t / 1440); skyT = -1;
  responders.filter(a => !a.player).forEach(removeAgent);
  (sv.team || []).forEach(m => { const b = mkMember({ ...m.spec, name: m.name }); if (m.newHire) { b.newHire = true; b.joined = m.joined; } responders.push(b); });
  VIPS.length = 0; (sv.vips || []).forEach(v => { if (v.status === 'Arriving now') { v.status = 'Arriving'; v.eta = S.t + 1; } VIPS.push(v); });
  nextVip = sv.nextVip || S.t + 400; dirtyVip = true;
  if (sv.rev) { S.rev = sv.rev; S.rateLog = sv.rateLog || []; S.rateHist = sv.rateHist || []; S.reviews = sv.reviews || []; S.lastGuest = sv.lastGuest || null; S.nextReview = sv.nextReview || S.t + 60; S.lastHour = Math.floor(S.t / 60); } else seedPerformance();
  (sv.open || []).forEach(o => { const sc = SC.find(x => x.key === o.key); if (!sc) return; const z = ZONES.find(q => q.name === o.zone && q.floor === o.floor); const tk = createTicket(sc, o.room, true, z); if (tk) { tk.created = o.created; tk.breached = !!o.breached; tk.lostRev = o.lostRev || 0; } });
  drawEOM(); syncControls(); setSpeed(sv.speed || 1);
  say(`Welcome back, ${DEPT.title}. Your shift picked up where you left off.`, 0);
  if (viewFloor != null) buildInterior(viewFloor);
  renderDir(); renderOps();
}
function newShift(key) { setDept(key); S.saveId = key + '-' + DB.uid(); S.people = []; S.hires = 0; S.leavers = 0; S.shiftDays = 0; }
async function pickDept(key, fresh) {
  const office = () => zoneByName(DEPT.office)[0].floor;
  if (started && DEPT.key === key && !fresh) { $('#intro').classList.add('hide'); enterFloor(office()); return; }
  if (started && S.saveId) await autosave();
  let restored = false;
  if (SLOTS[key] && !fresh) { const sv = await DB.get('saves', SLOTS[key].id); if (sv) { restoreGame(sv); restored = true; } }
  if (!restored) newShift(key);
  started = true; following = null; $('#intro').classList.add('hide'); enterFloor(office());
  autosave();
}
const slotLine = sv => `Day ${(sv.days != null ? sv.days : Math.floor(sv.t / 1440)) + 1} · ${DAYS[Math.floor(sv.t / 1440) % 7]} ${fmtT(sv.t)} · ${sv.stat.resolved} resolved · saved ${new Date(sv.savedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
function renderPicker() {
  $('#contWrap').innerHTML = LASTSAVE && !started ? `<button class="btn gold cont" id="contBtn">Continue as ${esc(DEPTS.find(d => d.key === LASTSAVE.dept).title)} · ${esc(slotLine(LASTSAVE))}</button>` : '';
  $('#dgrid').innerHTML = DEPTS.map(d => { const z = zoneByName(d.office)[0], sv = SLOTS[d.key];
    return `<div class="dcard${started && DEPT.key === d.key ? ' cur' : ''}"><button class="dmain" data-dept="${d.key}"><b>${esc(d.name)}</b><span>You: ${esc(d.title)}</span><small>${esc(d.blurb)}</small><small class="m">Team of ${d.team.length + 1} · ${listFor(d).length} scenarios · ${esc(d.office)}, ${z.floor === 1 ? 'lobby' : 'floor ' + fLabel(z.floor)}</small>${sv ? `<small class="sv">Saved shift: ${esc(slotLine(sv))}</small>` : ''}</button>${sv ? `<button class="dnew" data-dept="${d.key}" data-new="1">Start a new shift</button>` : ''}</div>`; }).join('');
}
$('#dgrid').addEventListener('click', e => { const b = e.target.closest('[data-dept]'); if (b) pickDept(b.dataset.dept, !!b.dataset.new); });
$('#contWrap').addEventListener('click', e => { if (e.target.closest('#contBtn') && LASTSAVE) pickDept(LASTSAVE.dept, false); });
$('#introSkip').onclick = () => { started = true; if (!S.saveId) S.saveId = DEPT.key + '-' + DB.uid(); $('#intro').classList.add('hide'); autosave(); };
$('#deptBtn').onclick = () => { renderPicker(); $('#intro').classList.remove('hide'); };
function recordTicket(tk, a, mins, inSla) {
  const rec = { uid: (S.saveId || 'unsaved') + ':' + tk.id, saveId: S.saveId, dept: DEPT.key, id: tk.id, key: tk.sc.key, title: tk.sc.title, cat: tk.sc.cat, sys: tk.sc.sys, p: tk.p,
    vip: tk.vip ? tk.vip.name : null, loc: tk.loc.label, ch: tk.ch, created: tk.created, resolvedAt: S.t, mins: Math.round(mins), inSla, tech: a.name,
    auto: !!tk.auto, firstTime: !tk.tried.length, tried: tk.tried.length, at: Date.now() };
  DB.put('tickets', rec);
  if (Cloud.ready) Cloud.addTicket(rec, playerName);
}

/* ================= RECORDS ================= */
let recTab = 'overview', histDept = null, histScope = 'all', scEditing = null;
const recEl = $('#rec');
const whenTxt = m => `${DAYS[Math.floor(m / 1440) % 7]} ${fmtT(m)}`;
const scoreOf = list => list.reduce((x, r) => x + 2 + (r.inSla ? 3 : 0) + (r.firstTime && !r.auto ? 5 : 0) + (r.vip ? 2 : 0), 0);
function summary(list) {
  const n = list.length, man = list.filter(r => !r.auto);
  return { n, avg: n ? Math.round(list.reduce((x, r) => x + r.mins, 0) / n) : 0, sla: n ? Math.round(list.filter(r => r.inSla).length / n * 100) : 0,
    ft: man.length ? Math.round(man.filter(r => r.firstTime).length / man.length * 100) : null, vip: list.filter(r => r.vip).length, score: scoreOf(list) };
}
const tilesHtml = s => `<div class="rk">${[[s.n, 'Resolved'], [s.n ? s.avg + ' min' : '—', 'Avg time to fix'], [s.n ? s.sla + '%' : '—', 'Within SLA'], [s.ft == null ? '—' : s.ft + '%', 'First-time fix, by hand'], [s.vip, 'VIP tickets'], [s.score, 'Score']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
async function openRecords(t) {
  recTab = t; recEl.classList.add('show');
  document.querySelectorAll('#recTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.rt === t));
  const body = $('#recBody'); body.innerHTML = '<div class="empty">Loading…</div>';
  body.innerHTML = await ({ perf: recPerf, overview: recOverview, history: recHistory, scen: recScenarios, staff: recStaff, data: recData })[t]();
  body.scrollTop = 0;
}
function sparkline(pts) {
  if (pts.length < 2) return '';
  const W = 600, H = 96, lo = 4.3, hi = 5, x = i => i / (pts.length - 1) * W, y = g => H - (Math.max(lo, Math.min(hi, g)) - lo) / (hi - lo) * H, ty = y(FIVE_STAR);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.g).toFixed(1)}`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="spark" role="img" aria-label="Guest rating over the last ${pts.length} hours"><line x1="0" x2="${W}" y1="${ty}" y2="${ty}" stroke="#f2d58f" stroke-dasharray="6 6" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="#7cc5c9" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`;
}
async function recPerf() {
  const Rv = S.rev.today, tot = revTotal(Rv), frac = Math.max(.04, (S.t % 1440) / 1440), st = rateStatus(S.guest), rd = roomDaily(), occ = occRate();
  const adr = rd.nights ? rd.rev / rd.nights : 0, revpar = rd.rev / ROOMS.length, ih = inHouse();
  const lines = [['Rooms', Rv.rooms], ...OUTLETS.map(o => [o.name, Rv[o.key]])].sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...lines.map(l => l[1]));
  const statusTxt = st.cls === 'five' ? `At or above the five-star standard of ${FIVE_STAR.toFixed(2)}.` : st.cls === 'risk' ? `Below the five-star standard of ${FIVE_STAR.toFixed(2)}. Fix guest issues inside their SLA to win it back.` : `Well below the five-star standard. Guests are waiting too long for help.`;
  return `<div class="rsec"><h3>Guest rating</h3>
    <div class="rate ${st.cls}"><div><span class="big">${S.guest.toFixed(2)}</span><span class="stars">${starStr(S.guest)}</span></div><div><b>${st.label}</b><p class="mute" style="margin:4px 0 0">${statusTxt}</p></div></div>
    <h4>Last ${S.rateHist.length} hours · dashed line is the five-star standard</h4>${sparkline(S.rateHist)}
    <h4>What moved it</h4>${S.rateLog.length ? `<div class="log">${S.rateLog.slice(0, 10).map(e => `<p><b>${whenTxt(e.t)}</b><span class="${e.d >= 0 ? 'ok' : 'bad'}">${e.d >= 0 ? '+' : ''}${e.d.toFixed(3)}</span> ${esc(e.reason)}</p>`).join('')}</div>` : '<p class="mute">Guest issues you fix on time raise it. Late or wrong fixes lower it. VIP guests count double.</p>'}
    <h4>Latest reviews</h4>${S.reviews.length ? S.reviews.slice(0, 5).map(rv => `<div class="rev"><span class="stars sm">${'★'.repeat(rv.stars)}${'☆'.repeat(5 - rv.stars)}</span><p>“${esc(rv.text)}”</p><small>${esc(rv.who)} · ${whenTxt(rv.t)}</small></div>`).join('') : '<p class="mute">Reviews come in as guests check out.</p>'}</div>
  <div class="rsec"><h3>Revenue today · ${DAYS[S.rev.day % 7]}</h3>
    <div class="rk"><div><b>${ih.guests}</b><span>Guests in house</span></div><div><b>${ih.rooms} of ${ROOMS.length}</b><span>Rooms occupied</span></div><div><b>${money(tot)}</b><span>Revenue so far</span></div><div><b>${money(tot / frac, true)}</b><span>On pace for today</span></div><div><b>${Math.round(occ * 100)}%</b><span>Occupancy</span></div><div><b>${money(adr)}</b><span>ADR, average room rate</span></div><div><b>${money(revpar)}</b><span>RevPAR, revenue per room</span></div><div><b class="bad">${money(Rv.lost)}</b><span>Lost to issues today</span></div></div>
    <h4>By outlet</h4>${lines.map(([n, v]) => `<div class="bar"><span>${esc(n)}</span><i><em style="width:${Math.round(v / mx * 100)}%"></em></i><b>${money(v, true)}</b></div>`).join('')}
    <h4>Where money was lost</h4>${S.rev.losses.length ? `<div class="scroll"><table class="rt"><tbody>${S.rev.losses.slice(0, 12).map(l => `<tr><td class="nw">${whenTxt(l.t)}</td><td>${esc(l.reason)}</td><td class="r bad">−${money(l.amount)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">Nothing yet. Outages in restaurants, bars, spa and events cut their sales; late fixes for guests cost service credits; rooms out of order lose their rate.</p>'}</div>
  <div class="rsec"><h3>Past days</h3><div class="scroll"><table class="rt"><thead><tr><th>Day</th><th class="r">Revenue</th><th class="r">Occupancy</th><th class="r">ADR</th><th class="r">RevPAR</th><th class="r">Lost</th><th class="r">Rating</th></tr></thead><tbody>
    ${S.rev.hist.map(h => `<tr><td>${DAYS[((h.day % 7) + 7) % 7]}</td><td class="r">${money(h.total)}</td><td class="r">${Math.round(h.occ * 100)}%</td><td class="r">${money(h.adr)}</td><td class="r">${money(h.revpar)}</td><td class="r">${money(h.lost)}</td><td class="r">${h.rating.toFixed(2)}</td></tr>`).join('')}</tbody></table></div>
    <p class="mute small" style="padding:8px 0 0">Simulated figures for a fictional hotel. Room rates run from $1,195 for a Deluxe City View to $18,500 for the Presidential Suite.</p></div>`;
}
async function recOverview() {
  const all = await DB.all('tickets'), mine = all.filter(r => r.dept === DEPT.key);
  const cats = {}; mine.forEach(r => cats[r.cat] = (cats[r.cat] || 0) + 1);
  const top = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 6), mx = top.length ? top[0][1] : 1;
  const dd = DAYLOG.byDept[DEPT.key] || 0, bestD = DEPTS.reduce((a, d) => (DAYLOG.byDept[d.key] || 0) > (DAYLOG.byDept[a.key] || 0) ? d : a, DEPTS[0]);
  let h = `<div class="rsec"><h3>Days cycled through</h3><div class="rk">${[[(S.shiftDays || 0) + 1, 'Current day of this shift'], [S.shiftDays || 0, 'Days completed this shift'], [dd, 'Days in ' + esc(DEPT.short) + ', all shifts'], [DAYLOG.best[DEPT.key] || 0, 'Longest ' + esc(DEPT.short) + ' shift'], [DAYLOG.total, 'Days in total, every department'], [DAYLOG.total ? esc(bestD.short) : '—', 'Most days worked in']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <p class="mute" style="margin-top:10px">A day counts each time the hotel clock passes midnight while you're on shift. ${(() => { const nx = MILESTONES.find(x => x > DAYLOG.total); return nx ? `Next milestone: ${nx} days.` : ''; })()}</p></div>
    <div class="rsec"><h3>This shift · ${esc(DEPT.title)}</h3>${tilesHtml(summary(all.filter(r => r.saveId === S.saveId)))}</div>
    <div class="rsec"><h3>Your record in ${esc(DEPT.name)}, all shifts</h3>${tilesHtml(summary(mine))}
    ${top.length ? `<h4>Most common problems</h4>${top.map(([c, n]) => `<div class="bar"><span>${esc(c)}</span><i><em style="width:${Math.round(n / mx * 100)}%"></em></i><b>${n}</b></div>`).join('')}` : '<p class="mute">Resolve tickets to build your record.</p>'}</div>
    <div class="rsec"><h3>Every department</h3><div class="scroll"><table class="rt"><thead><tr><th>Department</th><th class="r">Resolved</th><th class="r">Avg min</th><th class="r">SLA</th><th class="r">Score</th><th class="r">Days</th></tr></thead><tbody>
    ${DEPTS.map(d => { const x = summary(all.filter(r => r.dept === d.key)); return `<tr${d.key === DEPT.key ? ' class="cur"' : ''}><td>${esc(d.name)}</td><td class="r">${x.n}</td><td class="r">${x.n ? x.avg : '—'}</td><td class="r">${x.n ? x.sla + '%' : '—'}</td><td class="r">${x.score}</td><td class="r">${DAYLOG.byDept[d.key] || 0}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  if (!Cloud.configured) h += `<div class="rsec"><h3>Cloud leaderboard</h3><p class="mute">Not connected yet. See the Data tab to set it up.</p></div>`;
  else if (!Cloud.ready) h += `<div class="rsec"><h3>Cloud leaderboard</h3><p class="mute">Couldn't reach the cloud database: ${esc(Cloud.error || 'unknown error')}</p></div>`;
  else { const rows = await Cloud.leaderboard(DEPT.key);
    h += `<div class="rsec"><h3>Cloud leaderboard · ${esc(DEPT.name)}</h3>${rows.length ? `<div class="scroll"><table class="rt"><thead><tr><th>#</th><th>Player</th><th class="r">Resolved</th><th class="r">SLA</th><th class="r">Score</th></tr></thead><tbody>${rows.map((r, i) => `<tr${r.player_name === playerName ? ' class="cur"' : ''}><td>${i + 1}</td><td>${esc(r.player_name)}</td><td class="r">${esc(r.resolved)}</td><td class="r">${esc(r.sla_pct)}%</td><td class="r">${esc(r.score)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">No scores yet. Yours will be first.</p>'}</div>`; }
  return h + `<p class="mute small">${all.length} resolved tickets on record ${DB.persistent ? 'in this browser’s database' : 'for this session only (this browser blocked storage)'}.</p>`;
}
async function histList() {
  let list = (await DB.all('tickets', 'dept', histDept || DEPT.key)).sort((a, b) => b.at - a.at);
  return histScope === 'shift' ? list.filter(r => r.saveId === S.saveId) : list;
}
async function recHistory() {
  const d = histDept || DEPT.key, list = await histList(), shown = list.slice(0, 300);
  return `<div class="rbar"><label>Department <select id="hDept">${DEPTS.map(x => `<option value="${x.key}" ${x.key === d ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label>Show <select id="hScope"><option value="all" ${histScope === 'all' ? 'selected' : ''}>All shifts</option><option value="shift" ${histScope === 'shift' ? 'selected' : ''}>This shift</option></select></label>
    <button class="btn" id="hCsv">Download CSV</button><button class="btn" id="hCopy">Copy CSV</button></div>
    ${shown.length ? `<div class="scroll"><table class="rt"><thead><tr><th>Resolved</th><th>Ticket</th><th>Location</th><th class="r">P</th><th class="r">Min</th><th>SLA</th><th>Fixed by</th></tr></thead><tbody>
    ${shown.map(r => `<tr><td class="nw">${whenTxt(r.resolvedAt)}</td><td>${r.vip ? '<span class="vchip">VIP</span>' : ''}${esc(r.title)}<small>${esc(r.id)} · ${esc(r.ch)} · ${r.auto ? 'automated' : r.firstTime ? 'fixed first time' : r.tried + ' wrong fix' + (r.tried > 1 ? 'es' : '')}</small></td><td>${esc(r.loc)}</td><td class="r">P${r.p}</td><td class="r">${r.mins}</td><td>${r.inSla ? '<span class="ok">Met</span>' : '<span class="bad">Missed</span>'}</td><td>${esc(r.tech)}</td></tr>`).join('')}
    </tbody></table></div><p class="mute small">Showing ${shown.length} of ${list.length}.</p>` : '<div class="empty">No resolved tickets yet here.</div>'}`;
}
const csvCell = v => { const t = String(v ?? ''); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
async function historyCsv() {
  const list = (await histList()).reverse();
  const head = ['ticket', 'title', 'category', 'system', 'priority', 'vip_guest', 'location', 'channel', 'opened', 'resolved', 'minutes', 'within_sla', 'fixed_by', 'automated', 'first_time', 'wrong_fixes'];
  return [head.join(','), ...list.map(r => [r.id, r.title, r.cat, r.sys, r.p, r.vip || '', r.loc, r.ch, whenTxt(r.created), whenTxt(r.resolvedAt), r.mins, r.inSla, r.tech, r.auto, r.firstTime, r.tried].map(csvCell).join(','))].join('\n');
}
const LOC_OPTS = () => [['anyroom', 'Any guest room'], ['room', 'Deluxe room'], ['suite', 'Master suite'], ['pres', 'Presidential suite'], ['idf', 'Floor network closet'], ['pantry', 'Floor pantry'], ['remote', 'From the office'],
  ...[...new Set(ZONES.filter(z => !z.room && !/^IDF |^Pantry$/.test(z.name)).map(z => z.name))].sort().map(n => [n, n])];
async function recScenarios() {
  if (scEditing) return scForm(scEditing === 'new' ? null : SCEN.find(x => x.key === scEditing));
  const list = SCEN.filter(x => x.dept === DEPT.key).sort((a, b) => a.cat.localeCompare(b.cat) || a.title.localeCompare(b.title));
  return `<div class="rbar"><span>${list.filter(x => x.enabled !== false).length} of ${list.length} ${esc(DEPT.short)} scenarios are on. Turned-off scenarios never happen.</span><button class="btn gold" id="scAdd">Add a scenario</button></div>
    <div class="scroll"><table class="rt"><thead><tr><th>On</th><th>Scenario</th><th class="r">P</th><th>Comes in through</th><th></th></tr></thead><tbody>
    ${list.map(x => `<tr><td><input type="checkbox" class="chk" data-toggle="${esc(x.key)}" ${x.enabled !== false ? 'checked' : ''} aria-label="${esc(x.title)} on or off"></td><td>${esc(x.title)}${x.custom ? ' <span class="tagn">Custom</span>' : x.edited ? ' <span class="tagl">Edited</span>' : ''}<small>${esc(x.cat)} · ${esc(x.sys)} · ${esc(LOCN(x))}</small></td><td class="r">P${x.p}</td><td>${x.from === 'guest' ? 'InTell' : x.from === 'monitor' ? 'Switchboard' : 'Playbook'}</td><td class="nw"><button class="btn sm" data-edit="${esc(x.key)}">Edit</button>${x.custom ? ` <button class="btn sm" data-del="${esc(x.key)}">Delete</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function scForm(x) {
  const v = x || { cat: CATS[0] || '', title: '', from: 'guest', loc: 'anyroom', p: 3, min: 15, sys: '', report: '', fix: '', steps: [], hours: '', resp: 'T' };
  const fromSel = ['guest', 'monitor'].includes(v.from) ? v.from : 'staff', remote = v.resp === 'R' || v.resp === 'IT-R';
  return `<form id="scFormEl" class="frm" novalidate><h3 class="w2">${x ? 'Edit scenario' : 'New ' + esc(DEPT.short) + ' scenario'}</h3>
    <label class="w2">Title<input name="title" maxlength="80" value="${esc(v.title)}" placeholder="e.g. Guest locked out of the gym"></label>
    <label>Category<input name="cat" list="catList" maxlength="40" value="${esc(v.cat)}"><datalist id="catList">${CATS.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
    <label>System<input name="sys" maxlength="40" value="${esc(v.sys)}" placeholder="e.g. Door locks"></label>
    <label>Comes in through<select name="fromSel"><option value="guest" ${fromSel === 'guest' ? 'selected' : ''}>InTell: a guest message</option><option value="monitor" ${fromSel === 'monitor' ? 'selected' : ''}>Switchboard: a system alert</option><option value="staff" ${fromSel === 'staff' ? 'selected' : ''}>Playbook: a staff ticket</option></select></label>
    <label>Reported by (staff tickets)<input name="fromDept" maxlength="40" value="${esc(fromSel === 'staff' ? v.from : '')}" placeholder="e.g. Front Desk"></label>
    <label>Where it happens<select name="loc">${LOC_OPTS().map(([k, l]) => `<option value="${esc(k)}" ${k === v.loc ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <label>Priority<select name="p">${[1, 2, 3, 4].map(n => `<option value="${n}" ${+v.p === n ? 'selected' : ''}>P${n} · ${['Critical', 'High', 'Normal', 'Low'][n - 1]}</option>`).join('')}</select></label>
    <label>Minutes to fix<input name="min" type="number" inputmode="numeric" min="1" max="600" value="${esc(v.min)}"></label>
    <label>Handled<select name="resp"><option value="T" ${remote ? '' : 'selected'}>On site: the team goes there</option><option value="R" ${remote ? 'selected' : ''}>From the office</option></select></label>
    <label class="w2">Busy hours (optional)<input name="hours" maxlength="30" value="${esc(v.hours)}" placeholder="e.g. 14-20, or 17-02 for overnight"></label>
    <label class="w2">What they report<textarea name="report" rows="2" maxlength="300">${esc(v.report)}</textarea></label>
    <label class="w2">The correct fix<input name="fix" maxlength="160" value="${esc(v.fix)}"></label>
    <label class="w2">Playbook steps, one per line<textarea name="steps" rows="4" maxlength="800">${esc((v.steps || []).join('\n'))}</textarea></label>
    <p class="err w2" id="scErr" role="alert"></p>
    <div class="acts w2"><button type="submit" class="btn gold">${x ? 'Save changes' : 'Add scenario'}</button><button type="button" class="btn" id="scCancel">Cancel</button>${x && !x.custom && x.edited ? '<button type="button" class="btn" id="scRevert">Restore the original</button>' : ''}</div></form>`;
}
async function recStaff() {
  const list = (await DB.all('people', 'saveId', S.saveId)).sort((a, b) => b.t - a.t), tot = Object.values(S.staff).reduce((x, y) => x + y, 0);
  return `<div class="rsec"><h3>Headcount · ${tot} people</h3><div class="scroll"><table class="rt"><thead><tr><th>Department</th><th class="r">Staff</th></tr></thead><tbody>${Object.entries(S.staff).sort((a, b) => b[1] - a[1]).map(([d, n]) => `<tr><td>${esc(d)}</td><td class="r">${n}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="rsec"><h3>Comings and goings this shift</h3>${list.length ? `<div class="log">${list.slice(0, 200).map(p => `<p><b>${whenTxt(p.t)}</b>${esc(p.txt)}</p>`).join('')}</div>` : '<p class="mute">No staffing changes yet this shift.</p>'}</div>`;
}
async function recData() {
  const ls = lastSaved ? new Date(lastSaved).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'not yet';
  return `<div class="rsec"><h3>Saving</h3><p class="mute">Your shift saves itself every 20 seconds and whenever you leave the page, ${DB.persistent ? 'in this browser’s database' : 'but only for this session, because this browser blocked storage'}. Last saved: ${ls}.</p>
    <div class="rbar"><button class="btn gold" id="saveNow">Save now</button><button class="btn" id="expJson">Download a backup</button><button class="btn" id="copyJson">Copy the backup</button><label class="btn" for="impFile">Restore a backup</label><input type="file" id="impFile" accept="application/json,.json" hidden></div></div>
    <div class="rsec"><h3>Player name</h3><p class="mute">Used on the cloud leaderboard.</p><div class="rbar"><input id="pName" class="inp" maxlength="40" value="${esc(playerName)}" aria-label="Player name"><button class="btn" id="saveName">Save name</button></div></div>
    <div class="rsec"><h3>Cloud database</h3><p class="mute">${Cloud.configured ? (Cloud.ready ? 'Connected. Every ticket you resolve is also added to the shared history and the leaderboard.' : 'Set up, but not reachable right now: ' + esc(Cloud.error)) : 'Not connected yet. Create a free Supabase project, run supabase/schema.sql in its SQL editor, then paste the project URL and anon key into config.js. The README has the steps.'}</p></div>
    <div class="rsec"><h3>Start over</h3><p class="mute">Start a fresh ${esc(DEPT.name)} shift. Your ticket history stays on record.</p><button class="btn" id="resetShift">Start a new ${esc(DEPT.short)} shift</button></div>
    <div class="rsec"><h3>Reset the whole game</h3><p class="mute">Erase every saved shift, ticket, stat and review on this device and start a brand-new hotel.</p><button class="btn" id="resetOpen" style="border-color:var(--p1);color:var(--p1)">Reset game</button></div>`;
}
function download(name, text, type) {
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); toast(`Downloading ${name}. If nothing appears, use Copy instead.`); }
  catch (e) { toast('Downloads are blocked here. Use Copy instead.'); }
}
function copyText(text) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Copied to your clipboard.'), () => toast('This browser blocked copying.')); }
$('#recBtn').onclick = () => openRecords('overview');
let resetting = false;
function openReset() { $('#keepCustom').checked = false; $('#resetDlg').classList.add('show'); setTimeout(() => $('#resetNo').focus(), 30); }
function closeReset() { $('#resetDlg').classList.remove('show'); }
$('#resetOpen2').onclick = openReset;
$('#resetNo').onclick = closeReset;
$('#resetDlg').addEventListener('click', e => { if (e.target.id === 'resetDlg') closeReset(); });
$('#resetYes').onclick = async () => {
  const b = $('#resetYes'); b.disabled = true; b.textContent = 'Erasing…'; resetting = true;
  const keep = $('#keepCustom').checked ? (await DB.all('scenarios')).filter(x => x.custom || x.edited) : [];
  for (const n of ['saves', 'tickets', 'people', 'scenarios', 'meta']) await DB.clear(n);
  if (keep.length) await DB.bulkPut('scenarios', keep);
  try { localStorage.removeItem('halcyon'); } catch (e) {}
  location.reload();
};
$('#rateChip').onclick = $('#revChip').onclick = $('#ghChip').onclick = () => openRecords('perf');
$('#recClose').onclick = () => recEl.classList.remove('show');
recEl.addEventListener('click', e => { if (e.target.id === 'rec') recEl.classList.remove('show'); });
$('#recTabs').addEventListener('click', e => { const b = e.target.closest('[data-rt]'); if (b) { if (b.dataset.rt !== 'scen') scEditing = null; openRecords(b.dataset.rt); } });
$('#recBody').addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'hDept') { histDept = t.value; openRecords('history'); }
  else if (t.id === 'hScope') { histScope = t.value; openRecords('history'); }
  else if (t.dataset.toggle) { const x = SCEN.find(q => q.key === t.dataset.toggle); if (!x) return; x.enabled = t.checked; await DB.put('scenarios', x); await reloadScenarios(); toast(`${x.title} turned ${t.checked ? 'on' : 'off'}.`); openRecords('scen'); }
  else if (t.id === 'impFile' && t.files[0]) {
    try { const data = JSON.parse(await t.files[0].text()); await DB.importAll(data); await reloadScenarios(); await loadSlots(); const pn = await DB.get('meta', 'playerName'); if (pn) playerName = pn; const dl = await DB.get('meta', 'days'); if (dl) DAYLOG = { total: dl.total || 0, byDept: dl.byDept || {}, best: dl.best || {} };
      recEl.classList.remove('show'); renderPicker(); $('#intro').classList.remove('hide'); toast('Backup restored. Pick a department to continue.'); }
    catch (err) { toast('That backup could not be read: ' + err.message); }
  }
});
$('#recBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'hCsv') download(`halcyon-${histDept || DEPT.key}-tickets.csv`, await historyCsv(), 'text/csv');
  else if (b.id === 'hCopy') copyText(await historyCsv());
  else if (b.id === 'scAdd') { scEditing = 'new'; openRecords('scen'); }
  else if (b.dataset.edit) { scEditing = b.dataset.edit; openRecords('scen'); }
  else if (b.id === 'scCancel') { scEditing = null; openRecords('scen'); }
  else if (b.id === 'scRevert') { const orig = DEPTS.flatMap(d => rawFor(d).map(l => parseLine(l, d.key))).find(r => r.key === scEditing); if (orig) { const cur = SCEN.find(q => q.key === scEditing); orig.enabled = !cur || cur.enabled !== false; await DB.put('scenarios', orig); await reloadScenarios(); } scEditing = null; toast('Original scenario restored.'); openRecords('scen'); }
  else if (b.dataset.del) { if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to delete'; return; } await DB.del('scenarios', b.dataset.del); await reloadScenarios(); toast('Scenario deleted.'); openRecords('scen'); }
  else if (b.id === 'resetOpen') openReset();
  else if (b.id === 'saveNow') { await autosave(); toast(S.saveId ? 'Saved.' : 'Pick a department first.'); openRecords('data'); }
  else if (b.id === 'expJson') download(`halcyon-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await DB.exportAll()), 'application/json');
  else if (b.id === 'copyJson') copyText(JSON.stringify(await DB.exportAll()));
  else if (b.id === 'saveName') { const v = $('#pName').value.trim().slice(0, 40); if (!v) { toast('Enter a name first.'); return; } playerName = v; await DB.put('meta', v, 'playerName'); toast('Player name saved.'); }
  else if (b.id === 'resetShift') { if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to start over'; return; } newShift(DEPT.key); started = true; await autosave(); recEl.classList.remove('show'); toast(`New ${DEPT.short} shift started.`); }
});
$('#recBody').addEventListener('submit', async e => {
  if (e.target.id !== 'scFormEl') return; e.preventDefault();
  const f = new FormData(e.target), g = k => String(f.get(k) || '').trim(), err = $('#scErr');
  const title = g('title'), cat = g('cat'), report = g('report'), fix = g('fix'), hours = g('hours');
  if (!title || !cat || !report || !fix) { err.textContent = 'Add a title, a category, what they report and the correct fix.'; return; }
  if (hours && !/^\d{1,2}-\d{1,2}(,\d{1,2}-\d{1,2})*$/.test(hours)) { err.textContent = 'Write busy hours like 14-20, or 17-02 for overnight.'; return; }
  const base = scEditing && scEditing !== 'new' ? SCEN.find(q => q.key === scEditing) : null;
  if (!base && SCEN.some(q => q.dept === DEPT.key && q.title.toLowerCase() === title.toLowerCase())) { err.textContent = 'A scenario with that title already exists here.'; return; }
  const steps = g('steps').split('\n').map(q => q.trim()).filter(Boolean), remote = g('resp') === 'R';
  const rec = { ...(base || {}), key: base ? base.key : `${DEPT.key}:custom-${slug(title)}-${DB.uid().slice(-4)}`, dept: DEPT.key, cat, title,
    from: g('fromSel') === 'staff' ? (g('fromDept') || DEPT.name) : g('fromSel'), loc: g('loc'), p: +g('p') || 3, min: Math.max(1, Math.min(600, +g('min') || 15)),
    sys: g('sys') || cat, report, fix, steps: steps.length ? steps : [fix], hours,
    resp: remote ? (DEPT.key === 'it' ? 'IT-R' : 'R') : (base && !['R', 'IT-R'].includes(base.resp) ? base.resp : (DEPT.key === 'it' ? 'IT' : 'T')),
    cascade: base ? base.cascade || [] : [], effect: base ? base.effect || '' : '', enabled: base ? base.enabled !== false : true, custom: base ? !!base.custom : true, edited: base ? !base.custom : false };
  delete rec.id;
  await DB.put('scenarios', rec); await reloadScenarios(); scEditing = null;
  toast(base ? 'Scenario saved.' : 'Scenario added. It can now happen in the hotel.'); openRecords('scen');
});
$('#towerBtn').onclick = $('#fTower').onclick = () => enterTower();
$('#entBtn').onclick = () => { enterTower(); flyTo(new THREE.Vector3(ENT_X + 15, 7.5, -40), new THREE.Vector3(ENT_X, 1.6, -15.5), 1.8); closeSheets(); };
$('#fUp').onclick = () => stepFloor(1); $('#fDown').onclick = () => stepFloor(-1);
function stepFloor(d) { if (viewFloor == null) return; const i = FLOORS.findIndex(f => f.n === viewFloor) + d; if (FLOORS[i]) enterFloor(FLOORS[i].n); }
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if (e.key === 'Escape') { if ($('#resetDlg').classList.contains('show')) closeReset(); else if (recEl.classList.contains('show')) recEl.classList.remove('show'); else if (started && !$('#intro').classList.contains('hide')) $('#intro').classList.add('hide'); else if ($('#lib').classList.contains('show')) $('#lib').classList.remove('show'); else if (openId) { openId = null; renderOps(); } else if (viewFloor != null) enterTower(); }
  else if (e.key === ' ') { e.preventDefault(); setSpeed(S.speed ? 0 : lastSpeed); }
  else if (e.key === 'ArrowUp' && viewFloor != null) { e.preventDefault(); stepFloor(1); }
  else if (e.key === 'ArrowDown' && viewFloor != null) { e.preventDefault(); stepFloor(-1); }
});

/* ================= VIEWS ================= */
let viewFloor = null, fly = null, following = null;
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
function flyTo(pos, tgt, dur = 1.5) { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos, t1: tgt, k: 0, dur }; }
function enterFloor(n) {
  const first = viewFloor == null; viewFloor = n; buildInterior(n);
  for (const f of FLOORS) slabs[f.n].visible = f.n < n;
  crown.visible = false; if (sign) sign.visible = n > 1; bands.count = FLOORS.filter(f => f.n < n).length; setFins(Math.max(24.01, yOf(n)));
  const gy = yOf(n) + FH, gh = TOP + 30 - gy; ghost.visible = gh > 1; ghost.scale.set(W, gh, D); ghost.position.set(0, gy + gh / 2, 0);
  outdoor.visible = n > 0; inLight.visible = true;
  controls.minDistance = 10; controls.maxDistance = 160; controls.maxPolarAngle = 1.32;
  const y = yOf(n);
  if (n === 6) flyTo(new THREE.Vector3(2, y + 22, 30), new THREE.Vector3(-11, y + .5, 5));
  else if (first) flyTo(new THREE.Vector3(20, y + 30, 36), new THREE.Vector3(0, y + .5, 0));
  else { const off = camera.position.clone().sub(controls.target); flyTo(new THREE.Vector3(0, y + .5, 0).add(off), new THREE.Vector3(0, y + .5, 0), .9); }
  const f = FL[n];
  $('#fName').textContent = (n === 1 ? 'Lobby · ' : `Floor ${fLabel(n)} · `) + f.title;
  $('#fSub').textContent = f.zones.filter(z => !/^IDF|Pantry/.test(z.name)).length + ' areas · ' + f.group;
  $('#ftitle').classList.add('show'); syncMarkers(true); renderDir();
}
function enterTower() {
  viewFloor = null; following = null;
  if (interior) { scene.remove(interior); interior = null; } ambient.length = 0;
  for (const f of FLOORS) slabs[f.n].visible = true;
  crown.visible = true; if (sign) sign.visible = true; bands.count = FLOORS.length; setFins(TOP); ghost.visible = false; outdoor.visible = true; inLight.visible = false;
  controls.minDistance = 6; controls.maxDistance = 1100; controls.maxPolarAngle = Math.PI * .495;
  flyTo(new THREE.Vector3(150, 70, -330), new THREE.Vector3(0, 100, 0), 1.6);
  $('#ftitle').classList.remove('show'); syncMarkers(true); renderDir();
}
// ticket beacons on the current floor
const beacons = new Map();
const beaconGeo = new THREE.CylinderGeometry(.55, .55, 1, 24, 1, true), ringGeo = new THREE.TorusGeometry(.9, .07, 8, 32);
const pCol = p => [0, 0xff7a63, 0xe8b75c, 0x7cc5c9, 0x9aa7b3][p];
function syncMarkers(force) {
  const want = new Set(viewFloor == null ? [] : S.tickets.filter(t => t.loc.floor === viewFloor && !t.remote).map(t => t.id));
  for (const [id, m] of beacons) if (!want.has(id) || force) { scene.remove(m); beacons.delete(id); }
  for (const tk of S.tickets) if (want.has(tk.id) && !beacons.has(tk.id)) {
    const g = new THREE.Group(), c = pCol(tk.p);
    const beam = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide })); beam.scale.y = 5; beam.position.y = 2.5; g.add(beam);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c })); ring.rotation.x = Math.PI / 2; ring.position.y = .08; g.add(ring);
    g.position.set(tk.loc.pt.x, yOf(viewFloor) + .12, tk.loc.pt.z); g.userData.tk = tk.id; g.userData.ring = ring; scene.add(g); beacons.set(tk.id, g);
  }
}

/* ================= INPUT ================= */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
let downAt = null, hoverFloor = null;
const tip = $('#tip');
function setMouse(e) { const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); }
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; fly = null; if (e.pointerType !== 'mouse' || e.button === 0) following = null; });
canvas.addEventListener('pointermove', e => {
  if (viewFloor != null || e.pointerType !== 'mouse') return;
  setMouse(e); const hit = ray.intersectObjects(Object.values(slabs).filter(s => s.visible))[0];
  const n = hit ? hit.object.userData.floor : null;
  if (n !== hoverFloor) { hoverFloor = n; }
  if (n != null) { const f = FL[n], o = S.tickets.filter(t => t.loc.floor === n).length;
    const sw = staffOn(n); tip.innerHTML = `<b>${n === 1 ? 'Lobby' : 'Floor ' + fLabel(n)} · ${esc(f.title)}</b><span>${sw} staff working here${o ? ' · ' + o + ' open ticket' + (o > 1 ? 's' : '') : ''} · Click to step inside</span>`;
    tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - 270, e.clientX + 16) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; canvas.style.cursor = 'pointer';
  } else { tip.style.display = 'none'; canvas.style.cursor = ''; }
});
canvas.addEventListener('pointerleave', () => { tip.style.display = 'none'; hoverFloor = null; });
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return; setMouse(e);
  const people = [...doormen.map(d => d.mesh), bell, ...evs.flatMap(e => e.people.filter(o => !o.done).map(o => o.mesh))];
  if (viewFloor == null) { const ph = ray.intersectObjects(people, true)[0], hit = ray.intersectObjects(Object.values(slabs))[0];
    if (ph && (!hit || ph.distance < hit.distance)) { let o = ph.object; while (o && !o.userData.info) o = o.parent; const i = o.userData.info; tip.innerHTML = `<b>${esc(i.name)}</b><span>${esc(i.role)} · ${esc(i.dept)}<br>${esc(i.status)}</span>`; tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - 270, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; return; }
    if (hit) { tip.style.display = 'none'; enterFloor(hit.object.userData.floor); } return; }
  const objs = [...people, ...ambient.map(a => a.mesh), ...responders.filter(a => a.mesh.visible).map(a => a.mesh), ...workers.filter(w => w.mesh.visible).map(w => w.mesh), ...beacons.values(), ...(workstation ? [workstation] : []), ...(eomWall ? [eomWall] : [])];
  const hit = ray.intersectObjects(objs, true)[0];
  if (!hit) { tip.style.display = 'none'; return; }
  let o = hit.object; while (o && !o.userData.info && !o.userData.agent && !o.userData.tk && !o.userData.eom && !(o.userData.workstation && DEPT.key === 'it')) o = o.parent;
  if (!o) return;
  if (o.userData.eom) { const c = S.eom[0]; tip.innerHTML = `<b>Employee of the Month · ${esc(c.month)}</b><span>${esc(c.name)}, ${esc(c.role)} · ${esc(c.dept)}<br>“${esc(c.why)}”<br>Past winners: ${esc(S.eom.slice(1, 4).map(e => e.name).join(', '))}</span>`; tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - 270, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; return; }
  if (o.userData.workstation && DEPT.key === 'it') { const k = responders[0]; tip.innerHTML = `<b>Kevin Delacruz</b><span>Director of IT · IT<br>${esc(k.ticket ? k.ticket.id + ' · ' + k.ticket.status : k.floor === 6 ? 'At his desk in the IT office' : 'Out on the floor')}</span>`; tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - 270, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; return; }
  if (o.userData.tk) { openId = o.userData.tk; tab = 'queue'; renderOps(); if (innerWidth <= 900) document.querySelector('.mobnav [data-p=ops]').click(); tip.style.display = 'none'; return; }
  const ag = o.userData.agent, i = ag ? { name: ag.name, role: ag.role, dept: ag.dept, status: ag.lite ? ag.task : ag.ticket ? `${ag.ticket.id} · ${ag.ticket.status}` : 'Available' } : o.userData.info;
  tip.innerHTML = `<b>${esc(i.name)}</b><span>${esc(i.role)} · ${esc(i.dept)}<br>${esc(i.status)}</span>`;
  tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - 270, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
});

/* ================= LOOP ================= */
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
{ const hdr = $('.top'), setTop = () => document.documentElement.style.setProperty('--top', Math.round(hdr.getBoundingClientRect().bottom + 10) + 'px'); new ResizeObserver(setTop).observe(hdr); setTop(); }
const clock = new THREE.Clock(); let uiT = 0, skyT = -1, real = 0;
const m4 = new THREE.Matrix4();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), .1); real += dt;
  const T = dt * S.speed;
  // sim time
  if (T > 0) {
    S.t += T; S.hour = (S.t / 60) % 24; const d = Math.floor(S.t / 1440); if (d !== S.day) { if (d > S.day) countDay(d - S.day); S.day = d; }
    S.pend.sort((a, b) => a.t - b.t); while (S.pend.length && S.pend[0].t <= S.t) S.pend.shift().fn();
    if (S.autoGen && S.tickets.length < CAP[S.load]) {
      const h = S.hour, hf = h < 5 ? .45 : (h >= 7 && h < 10) ? 1.25 : (h >= 15 && h < 20) ? 1.45 : 1;
      if (Math.random() < T / LOAD[S.load] * hf) createTicket(randomScenario());
    }
    dispatch();
    responders.forEach(a => a.update(T));
    workers.forEach(w => { w.update(T); if (!w.legs.length) workerNext(w); });
    if (S.hour >= 12 && S.hour < 12.5 && S.eom[0].month !== monthLabel(simDate())) announceEOM(false);
    if (S.t > S.nextStaff) { S.nextStaff = S.t + rnd(45, 110); hotelStaffEvent(); }
    if (S.t > S.nextTurn) { S.nextTurn = S.t + rnd(300, 560); teamTurnover(); }
    processLeavers(); vipTick(); perfTick(T);
    responders.forEach(a => { if (a.newHire && S.t - a.joined > 240) a.newHire = false; });
    for (const tk of S.tickets) if (!tk.breached && S.t - tk.created > SLA[tk.p]) { tk.breached = true; if (tk.sc.from === 'guest' || tk.vip) rate(tk.vip ? -.04 : -.015, `Guest kept waiting: ${tk.sc.title}`); log(tk, `SLA of ${SLA[tk.p]} min missed. Escalated to Kevin Delacruz, ${DEPT.title}.`); if (tk.p <= 2) say(`${tk.id} breached SLA · ${tk.sc.title}`, 2); }
  }
  if (Math.abs(S.hour - skyT) > .08) { skyT = S.hour; applySky(S.hour); }
  // traffic
  carData.forEach((c, i) => { c.x += (c.lane ? -1 : 1) * c.v * dt * 3; if (c.x > 950) c.x = -950; if (c.x < -950) c.x = 950; m4.makeTranslation(c.x, .8, c.lane ? -24.2 : -20.3); cars.setMatrixAt(i, m4); });
  cars.instanceMatrix.needsUpdate = true;
  crown.userData.beacon.material.emissiveIntensity = (real % 1.6) < .3 ? 4 : .2;
  // alert pulses on tower floors
  const alertP = {}; S.tickets.forEach(t => { alertP[t.loc.floor] = Math.min(alertP[t.loc.floor] || 9, t.p); });
  const pulse = .5 + .5 * Math.sin(real * 4);
  for (const f of FLOORS) {
    const m = slabs[f.n].userData.mat, p = alertP[f.n];
    if (p && p <= 2 && viewFloor == null) { m.userData.alert = true; m.emissive.setHex(p === 1 ? 0xff5a45 : 0xffb347); m.emissiveIntensity = .6 + pulse * 1.4; }
    else if (f.n === hoverFloor && viewFloor == null) { m.userData.alert = false; m.emissive.setHex(0xfff0c8); m.emissiveIntensity = 2; }
    else if (m.userData.alert || m.emissive.getHex() !== 0xffffff) { m.userData.alert = false; m.emissive.setHex(0xffffff); m.emissiveIntensity = .25 + (1 - dayF); }
  }
  // responders render
  for (const a of responders) {
    const onFloor = viewFloor != null && !a.riding && a.floor === viewFloor;
    a.mesh.visible = onFloor; a.tag.visible = onFloor && (!!a.ticket || a.player || a.newHire);
    const y = yOf(a.floor) + .12;
    if (onFloor) {
      a.mesh.position.set(a.x, y + (a.moving ? Math.abs(Math.sin(real * 9)) * .06 : 0), a.z); a.mesh.rotation.y = a.face;
      if (a.working) a.mesh.rotation.y += Math.sin(real * 3) * .3;
      a.tag.position.set(a.x, y + 2.4, a.z);
    }
    const my = a.riding ? yOf(a.rideFrom) + (yOf(a.rideTo) - yOf(a.rideFrom)) * a.rideFrac + 2 : y + 2;
    a.marker.visible = viewFloor == null || a.riding || a.floor !== viewFloor;
    a.marker.position.set(a.riding ? 0 : a.x, my, a.riding ? 0 : a.z);
    a.marker.scale.setScalar(viewFloor == null ? Math.min(7, Math.max(1.1, camera.position.distanceTo(a.marker.position) * .022)) : 2.2);
    if (viewFloor != null && a.floor !== viewFloor && !a.riding) a.marker.visible = false;
  }
  for (const w of workers) {
    const on = viewFloor != null && !w.riding && w.floor === viewFloor; w.mesh.visible = on;
    if (on) { const y = yOf(w.floor) + .12; w.mesh.position.set(w.x, y + (w.moving ? Math.abs(Math.sin(real * 9 + w.coreX)) * .06 : 0), w.z); w.mesh.rotation.y = w.face + (w.working ? Math.sin(real * 2 + w.coreX) * .4 : 0); }
    w.marker.visible = viewFloor == null;
    if (viewFloor == null) { const my = w.riding ? yOf(w.rideFrom) + (yOf(w.rideTo) - yOf(w.rideFrom)) * w.rideFrac + 2 : yOf(w.floor) + 2;
      w.marker.position.set(w.riding ? w.coreX : w.x, my, w.riding ? 0 : w.z); w.marker.scale.setScalar(Math.min(3.4, Math.max(.7, camera.position.distanceTo(w.marker.position) * .011))); }
  }
  // ambient life
  const amSp = S.speed ? Math.min(Math.max(S.speed, 1), 3) : 0;
  for (const p of ambient) {
    if (p.path) {
      if (p.wait > 0) { p.wait -= dt * amSp; continue; }
      const q = p.path[0];
      if (!q) { if (p.then) p.then(p); else p.dead = true; continue; }
      const dx = q.x - p.mesh.position.x, dz = q.z - p.mesh.position.z, d = Math.hypot(dx, dz), st = p.speed * dt * amSp;
      if (d > .01) p.mesh.rotation.y = Math.atan2(dx, dz);
      if (d <= st) { p.mesh.position.x = q.x; p.mesh.position.z = q.z; p.path.shift(); } else { p.mesh.position.x += dx / d * st; p.mesh.position.z += dz / d * st; }
      p.mesh.position.y = p.y + (st ? Math.abs(Math.sin(real * 8)) * .05 : 0); continue;
    }
    if (p.seat) { p.t += dt; p.mesh.rotation.y = p.base + Math.sin(p.t * .6) * .22; continue; }
    if (p.wait > 0) { p.wait -= dt; continue; }
    const dx = p.target.x - p.mesh.position.x, dz = p.target.z - p.mesh.position.z, d = Math.hypot(dx, dz), st = p.speed * dt * Math.max(1, Math.min(S.speed, 3));
    if (d < st || S.speed === 0) { if (S.speed) { p.wait = rnd(1.5, 6); p.target = p.corridor != null ? { x: rnd(-20, 20), z: p.corridor } : randPt(p.zone); } }
    else { p.mesh.position.x += dx / d * st; p.mesh.position.z += dz / d * st; p.mesh.rotation.y = Math.atan2(dx, dz); p.mesh.position.y = p.y + Math.abs(Math.sin(real * 8)) * .05; }
    if (p.cart) { p.cart.position.set(p.mesh.position.x + Math.sin(p.mesh.rotation.y) * .9, p.y, p.mesh.position.z + Math.cos(p.mesh.rotation.y) * .9); p.cart.rotation.y = p.mesh.rotation.y; }
  }
  for (let i = ambient.length - 1; i >= 0; i--) if (ambient[i].dead) { if (interior) interior.remove(ambient[i].mesh); ambient.splice(i, 1); }
  updateStreet(dt * amSp);
  // beacons
  for (const b of beacons.values()) { b.userData.ring.scale.setScalar(1 + (real * 1.2 % 1) * .8); b.children[0].material.opacity = .18 + pulse * .2; }
  // camera
  if (following && viewFloor != null) {
    if (following.riding) { if (following.rideTo !== viewFloor && following.rideFrac > .95) enterFloor(following.rideTo); }
    else if (following.floor !== viewFloor) enterFloor(following.floor);
    else if (!fly) { const tgt = new THREE.Vector3(following.x, yOf(viewFloor) + .5, following.z); const off = camera.position.clone().sub(controls.target); controls.target.lerp(tgt, .08); camera.position.copy(controls.target).add(off); }
  }
  if (fly) { fly.k = Math.min(1, fly.k + dt / fly.dur); const e = ease(fly.k); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.k >= 1) fly = null; }
  controls.update();
  renderer.render(scene, camera);
  // UI
  uiT += dt;
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('#toast').style.display = 'none'; }
  if (uiT > .25) {
    uiT = 0; saveT += .25; if (saveT > 20) { saveT = 0; autosave(); }
    $('#time').textContent = fmtT(S.t); $('#day').textContent = `Day ${(S.shiftDays || 0) + 1} · ${DAYS[S.day % 7]}`;
    $('#occ').textContent = 'Occupancy ' + Math.round(occRate() * 100) + '%';
    { const st = rateStatus(S.guest), c = $('#rateChip'); c.className = 'chip ' + st.cls; $('#rateStars').textContent = starStr(S.guest); $('#rateVal').textContent = S.guest.toFixed(2); $('#rateLbl').textContent = st.label;
      $('#revVal').textContent = money(revTotal(S.rev.today), true); $('#ghVal').textContent = inHouse().guests; }
    syncMarkers(false); syncVipStars();
    if (viewFloor != null) { const f = FL[viewFloor]; $('#fSub').textContent = `${staffOn(viewFloor)} staff working here · ${f.zones.filter(z => !/^IDF|Pantry/.test(z.name)).length} areas`; }
    renderOps(); dirty = false;
    if ((real * 4 | 0) % 8 === 0) renderDir();
  }
}

/* ================= START ================= */
camera.position.set(420, 380, -760); controls.target.set(0, 100, 0);
controls.minDistance = 6; controls.maxDistance = 1100;
applySky(S.hour);
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { if (!sign) makeSign(); });
setTimeout(() => { if (!sign) makeSign(); }, 2500);
flyTo(new THREE.Vector3(150, 70, -330), new THREE.Vector3(0, 100, 0), 3.2);
spawnWorkforce(); seedPerformance(); S.staff = { ...STAFF0 }; S.eom = EOM0.map(e => ({ ...e })); drawEOM(); (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(drawEOM); setDept('it'); renderPicker(); tick();
(async () => {
  await DB.open(); await seedScenarios(); await reloadScenarios();
  const pn = await DB.get('meta', 'playerName'); if (pn) playerName = pn;
  const dl = await DB.get('meta', 'days'); if (dl) DAYLOG = { total: dl.total || 0, byDept: dl.byDept || {}, best: dl.best || {} };
  await loadSlots(); renderPicker();
  if (await Cloud.init()) say('Cloud database connected. Your fixes now count on the shared leaderboard.', 0);
})();
window.HALCYON = { DB, autosave, pickDept, get SCEN() { return SCEN; }, VIPS, evs, workers, camera, controls, S, get SC() { return SC; }, FLOORS, ROOMS, enterFloor, enterTower, createTicket, setDept, teamTurnover, get responders() { return responders; }, get flying() { return !!fly; } };
}
