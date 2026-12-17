// Short 3D kartun 2.5D: "Karyawan Ini Tolak Patungan Kado Bos, Satu Kantor Menyindir"
// Satu lokasi (pantry kantor), 5 tokoh, ~50 detik. Semua gerak deterministik dari t/k.
// Timing: kalau ada timing.json di folder ini ({"audio": 51.3} = durasi mp3 narasi dalam detik),
// semua adegan & caption otomatis diskalakan ke durasi audio itu. Kalau tidak ada, dipakai perkiraan.
import {makeLook} from '/cartoon/look.js';

const FONT = '"Arial Rounded MT Bold", "Nunito", "Arial Black", "Segoe UI Black", "DejaVu Sans", sans-serif';

// ====================== NARASI (harus sama persis dengan teks yang di-TTS) ======================
const LINES = [
  'Satu kantor sudah transfer dua ratus ribu untuk kado ulang tahun bos.',          // 0
  'Tinggal Dimas yang belum.',                                                       // 1
  'Dimas bilang, maaf, saya tidak ikut.',                                            // 2
  'Seisi pantry langsung hening.',                                                   // 3
  'Rina, si koordinator, langsung menyindir.',                                       // 4
  'Kamu nggak solid banget sih! Ini buat bos kita sendiri!',                         // 5
  'Yang lain ikut berbisik. Pelit banget.',                                          // 6
  'Tapi Dimas tetap tenang.',                                                        // 7
  'Bulan lalu kita patungan tiga ratus ribu untuk kado Bu Sari.',                    // 8
  'Saya cuma minta satu hal. Mana nota belanjanya?',                                 // 9
  'Wajah Rina langsung pucat.',                                                      // 10
  'Eh, notanya ketinggalan di rumah.',                                               // 11
  'Tiba-tiba Pak Hendra masuk. Nota apa?',                                           // 12
  'Dimas menjelaskan semuanya. Pak Hendra mengangguk pelan.',                        // 13
  'Bu Sari bilang, bulan lalu dia tidak terima kado apa pun.',                       // 14
  'Rina, ke ruangan saya. Bawa semua catatan uangnya.',                              // 15
  'Pantry mendadak sunyi.',                                                          // 16
  'Pak Hendra menoleh ke Dimas. Terima kasih sudah berani bertanya.',                // 17
  'Patungan itu boleh. Asal uangnya jelas ke mana.',                                 // 18
];

// ====================== TIMING ======================
let override = null;
try { const r = await fetch('/scene/timing.json'); if (r.ok) override = await r.json(); } catch {}
const words = s => s.trim().split(/\s+/);
const est = LINES.map(s => words(s).length * 0.37 + 0.30);
const estTotal = est.reduce((a, b) => a + b, 0);
const AUDIO = override?.audio ?? estTotal;
const scale = AUDIO / estTotal, LEAD = 0.1, TAIL = 0.7;
const T0 = [], T1 = []; { let t = LEAD; est.forEach((d, i) => { T0[i] = t; t += d * scale; T1[i] = t; }); }
const TOTAL = LEAD + AUDIO + TAIL;
const at_ = (i, f = 0) => T0[i] + (T1[i] - T0[i]) * f;     // waktu di dalam kalimat i (f: 0..1)

// caption 1-3 kata, dibagi menurut panjang huruf
const captions = [];
LINES.forEach((ln, i) => {
  const groups = []; let cur = [];
  for (const w of words(ln)) {
    if (cur.length && (cur.length === 3 || (cur.join(' ') + ' ' + w).length > 15)) { groups.push(cur); cur = []; }   // maks 3 kata / ±15 huruf, supaya muat di layar
    cur.push(w);
    if (/[,.!?]$/.test(w)) { groups.push(cur); cur = []; }
  }
  if (cur.length) groups.push(cur);
  const wt = groups.map(g => g.join(' ').length + 3), sum = wt.reduce((a, b) => a + b, 0);
  let t = T0[i];
  groups.forEach((g, j) => { const d = (T1[i] - T0[i]) * wt[j] / sum; captions.push([t, t + d, g.join(' ').replace(/[,.]$/, '')]); t += d; });
});

// ====================== LOOK ======================
const L = makeLook({bg: '#d9e6df', fog: '#dfeae3', fogDensity: 0.010, exposure: 0.95, focus: 2.4, blur: 6.0,
                    bloom: [0.26, 0.45, 0.95], seed: 31});
const {THREE, scene, camera, rnd, tex, line, brush, shade, paint, add, box, at, mix, smooth} = L;
camera.position.set(0, 1.35, 4.5);

// ---------- tekstur ----------
const floorTex = tex(1024, 1024, (g, w, h) => {
  const n = 8, t = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = shade((i + j) % 2 ? '#ece3cc' : '#cdc3aa', (rnd() - 0.5) * 0.05); g.fillRect(i * t, j * t, t, t); }
  brush(g, w, h, '#ffffff', 40, 50, 0.08);
  for (let i = 0; i <= n; i++) { line(g, i * t, 0, i * t, h, 4); line(g, 0, i * t, w, i * t, 4); }
}, [4, 6]);
const wallTex = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#e4efe8'; g.fillRect(0, 0, w, h); brush(g, w, h, '#f2f8f3', 120, 60, 0.3); brush(g, w, h, '#c9dbd1', 70, 50, 0.2);
  g.fillStyle = '#6fae9f'; g.fillRect(0, h * 0.62, w, h * 0.38);               // lis bawah warna teal
  brush(g, w, h, '#5c9a8b', 50, 50, 0.2);
  line(g, 0, h * 0.62, w, h * 0.62, 5);
}, [3, 1]);
const ceilTex = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); const t = w / 4;
  for (let i = 0; i <= 4; i++) { line(g, i * t, 0, i * t, h, 4); line(g, 0, i * t, w, i * t, 4); }
}, [6, 6]);
const frame = (g, w, h, k = 10) => { line(g, k, k, w - k, k, 11); line(g, w - k, k, w - k, h - k, 13); line(g, w - k, h - k, k, h - k, 13); line(g, k, h - k, k, k, 10); };

const posterTex = tex(768, 1024, (g, w, h) => {
  g.fillStyle = '#fff6d8'; g.fillRect(0, 0, w, h); brush(g, w, h, '#f6e7b8', 40, 60, 0.25);
  g.fillStyle = '#e2483d'; g.fillRect(0, 0, w, 175);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff'; g.font = `900 104px ${FONT}`; g.fillText('KADO BOS', w / 2, 92);
  g.fillStyle = '#2b211c'; g.font = `900 50px ${FONT}`; g.fillText('PATUNGAN', w / 2, 235);
  g.fillStyle = '#e2483d'; g.font = `900 62px ${FONT}`; g.fillText('Rp200.000', w / 2, 300);
  line(g, 90, 345, w - 90, 345, 6);
  const rows = [['Rina', 1], ['Bima', 1], ['Lia', 1], ['Andi', 1], ['Sinta', 1], ['Dimas', 0]];
  rows.forEach(([name, ok], i) => {
    const y = 420 + i * 93, x = 110;
    g.fillStyle = '#ffffff'; g.fillRect(x, y - 32, 64, 64); line(g, x, y - 32, x + 64, y - 32, 6); line(g, x + 64, y - 32, x + 64, y + 32, 7); line(g, x + 64, y + 32, x, y + 32, 7); line(g, x, y + 32, x, y - 32, 6);
    if (ok) { line(g, x + 12, y + 2, x + 28, y + 20, 13, '#2f9e5a'); line(g, x + 28, y + 20, x + 62, y - 30, 13, '#2f9e5a'); }
    g.textAlign = 'left'; g.fillStyle = ok ? '#2b211c' : '#c23b2f'; g.font = `900 58px ${FONT}`; g.fillText(name, x + 105, y + 2);
    if (ok) { g.fillStyle = '#2f9e5a'; g.font = `900 36px ${FONT}`; g.textAlign = 'right'; g.fillText('LUNAS', w - 95, y + 4); }
  });
  frame(g, w, h, 8);
});
const clockTex = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill();
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; line(g, 128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98, 128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110, 6); }
  line(g, 128, 128, 128, 56, 9); line(g, 128, 128, 188, 128, 9);
  g.strokeStyle = '#43291c'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke();
});
const doorTex = tex(256, 512, (g, w, h) => {
  g.fillStyle = '#a8734a'; g.fillRect(0, 0, w, h); brush(g, w, h, '#935f3a', 40, 40, 0.3);
  g.fillStyle = '#cfe6ee'; g.fillRect(70, 60, 116, 150); line(g, 70, 60, 186, 60, 6); line(g, 186, 60, 186, 210, 6); line(g, 186, 210, 70, 210, 6); line(g, 70, 210, 70, 60, 6);
  frame(g, w, h, 6);
});

// ---------- bahan ----------
const M = {floor: paint({map: floorTex, roughness: 0.55}), wall: paint({map: wallTex}), ceil: paint({map: ceilTex}),
  poster: paint({map: posterTex, roughness: 0.8}), clock: paint({map: clockTex}), door: paint({map: doorTex}),
  white: paint({color: '#f1f0ec', roughness: 0.5}), steel: paint({color: '#b9bec4', metalness: 0.4, roughness: 0.35}),
  wood: paint({color: '#b98a5b', roughness: 0.7}), woodDark: paint({color: '#8f6540', roughness: 0.7}),
  jug: paint({color: '#4aa3df', roughness: 0.3, emissive: '#2a7fb8', emissiveIntensity: 0.12}), dispenser: paint({color: '#e6edf2', roughness: 0.5}),
  tube: new THREE.MeshBasicMaterial({color: '#fff8e6', toneMapped: false}), mug: [paint({color: '#e2483d'}), paint({color: '#f2b632'}), paint({color: '#3b8fd9'}), paint({color: '#f7f4ea'})],
  snack: paint({color: '#f2b632'}), trim: paint({color: '#e8e2d0'})};
M.tube.color.multiplyScalar(1.25);

// ---------- ruangan pantry ----------
const WALL_Z = -3.1;
add(new THREE.PlaneGeometry(6, 14), M.floor, [0, 0, 2], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(6, 14), M.ceil, [0, 3.0, 2], [Math.PI / 2, 0, 0], false);
box(5.4, 3.0, 0.2, M.wall, [0, 1.5, WALL_Z], 0.01);
box(0.2, 3.0, 14, M.wall, [-2.7, 1.5, 2], 0.01); box(0.2, 3.0, 14, M.wall, [2.7, 1.5, 2], 0.01);
for (const z of [1.5, -0.6, -2.6]) box(0.16, 0.05, 1.2, M.tube, [0, 2.97, z], 0.01);

// poster patungan di dinding belakang
box(1.5, 1.95, 0.04, M.poster, [-0.55, 1.78, WALL_Z + 0.12], 0.008);
box(1.58, 2.03, 0.03, M.trim, [-0.55, 1.78, WALL_Z + 0.105], 0.008);
// jam dinding
add(new THREE.CircleGeometry(0.2, 32), M.clock, [0.95, 2.55, WALL_Z + 0.11], [0, 0, 0], false);
// pintu belakang (Pak Hendra masuk dari sini)
box(1.05, 2.2, 0.05, M.trim, [2.05, 1.1, WALL_Z + 0.1], 0.01);
add(new THREE.PlaneGeometry(0.9, 2.1), M.door, [2.05, 1.07, WALL_Z + 0.14], [0, 0, 0], false);
add(new THREE.SphereGeometry(0.03, 12, 10), M.steel, [1.7, 1.0, WALL_Z + 0.17], [0, 0, 0], false);
// kulkas
box(0.75, 1.75, 0.65, M.white, [1.0, 0.875, WALL_Z + 0.45], 0.02);
box(0.03, 0.5, 0.04, M.steel, [1.3, 1.25, WALL_Z + 0.8], 0.01); box(0.74, 0.015, 0.02, M.steel, [1.0, 1.18, WALL_Z + 0.78], 0.004);
// dispenser + galon (pemandangan wajib pantry Indonesia)
box(0.38, 1.05, 0.38, M.dispenser, [-2.05, 0.525, WALL_Z + 0.45], 0.02);
add(new THREE.CylinderGeometry(0.19, 0.19, 0.42, 24), M.jug, [-2.05, 1.26, WALL_Z + 0.45]);
add(new THREE.CylinderGeometry(0.08, 0.19, 0.12, 24), M.jug, [-2.05, 1.53, WALL_Z + 0.45]);
box(0.06, 0.03, 0.08, M.steel, [-2.05, 0.8, WALL_Z + 0.68], 0.005);
// meja kecil di belakang tokoh + gelas + kardus snack
const TZ = -1.9;
box(1.5, 0.05, 0.7, M.wood, [-0.1, 0.78, TZ], 0.01);
for (const [dx, dz] of [[-0.68, -0.3], [0.68, -0.3], [-0.68, 0.3], [0.68, 0.3]]) box(0.05, 0.78, 0.05, M.woodDark, [-0.1 + dx, 0.39, TZ + dz], 0.005);
[[-0.55, 0.08, 0], [-0.3, -0.1, 1], [0.35, 0.12, 2], [0.62, -0.05, 3]].forEach(([dx, dz, k]) => add(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 16), M.mug[k], [-0.1 + dx, 0.855, TZ + dz]));
box(0.34, 0.14, 0.24, M.snack, [0.1, 0.87, TZ + 0.02], 0.01, [0, 0.3, 0]);

// ---------- cahaya ----------
scene.add(new THREE.HemisphereLight('#fff6e6', '#8a8a78', 1.05));
const sun = new THREE.DirectionalLight('#fff0d6', 1.15); sun.position.set(2.5, 5, 5); sun.target.position.set(0, 0, -1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -5; sun.shadow.camera.right = 5; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
sun.shadow.bias = -0.0015; sun.shadow.radius = 5; scene.add(sun, sun.target);
for (const z of [1.2, -0.8, -2.4]) { const p = new THREE.PointLight('#fff4e0', 1.3, 6, 1.8); p.position.set(0, 2.8, z); scene.add(p); }
const air = L.dust(26, [-1.8, 0.4, -2.5], [1.8, 2.5, 1.5], '#fff4dc', 0.02, 0.45);

// ---------- tokoh ----------
const mk = (looks, pos, h, glow = 0.25) => L.person({apron: null, hat: false, buttons: false, zip: false, flour: false, holding: 'none', ...looks}, pos, h, glow);
const dimas  = mk({seed: 4,  hair: '#2b211c', top: '#3b7dd8', topShade: '#2c5fa8', collar: '#ffffff', face: 'smirk'}, [0.62, 0, 0.3], 1.74);
const rina   = mk({seed: 12, hair: '#3a2a22', top: '#d9456b', topShade: '#ad3153', face: 'happy', holding: 'phone', screen: '#9fe0b5'}, [-0.55, 0, 0.15], 1.66);
const bima   = mk({seed: 7,  hair: '#2b211c', top: '#4a9d6b', topShade: '#35794f', collar: '#ffffff', face: 'smirk'}, [-1.15, 0, -0.7], 1.7);
const lia    = mk({seed: 21, hair: '#4a2f22', top: '#e0a030', topShade: '#b57d1c', face: 'smirk'}, [1.2, 0, -0.7], 1.62);
const hendra = mk({seed: 3,  hair: '#8f8a86', top: '#f4f1ea', topShade: '#cfc8d4', collar: '#ffffff', tie: '#b3262e', face: 'angry'}, [2.05, 0, -2.8], 1.8, 0.22);
const P = {dimas, rina, bima, lia, hendra};
const HOME = {dimas: [0.62, 0.3], rina: [-0.55, 0.15], bima: [-1.15, -0.7], lia: [1.2, -0.7], hendra: [2.05, -2.8]};
const BASE = {dimas: {face: 'smirk'}, rina: {face: 'happy'}, bima: {face: 'smirk'}, lia: {face: 'smirk'}, hendra: {face: 'angry'}};

// Setiap bidikan menyebut siapa yang tampil dan posenya; yang tidak disebut disembunyikan.
// Jadi hasilnya sama persis baik dirender berurutan maupun per potongan paralel.
function stage(over) {
  for (const [n, p] of Object.entries(P)) {
    const o = over[n];
    p.visible = !!o;
    if (!o) continue;
    const {pos, ...pose} = o, [x, z] = pos || HOME[n];
    p.position.set(x, p.position.y, z);
    L.face(p);
    L.act(p, {...BASE[n], ...pose});
  }
}
const cam = (a, b, la, lb, k) => { camera.position.set(...mix(a, b, k)); camera.lookAt(...mix(la, lb, k)); };
const sway = (t, f = 6, a = 3) => Math.sin(t * f) * a;
const talk = (t, a = 2.5) => ({tilt: sway(t, 7.5, a), bob: -Math.abs(Math.sin(t * 9)) * 5});
const blinkAt = (t, t0) => t > t0 && t < t0 + 0.07;
const pt = n => P[n].position.toArray();

// ---------- bidikan ----------
// cut: [indeks kalimat, pecahan di dalam kalimat]; tiap bidikan berjalan sampai cut berikutnya.
const defs = [];
const S = (cut, def) => defs.push({cut, ...def});

// 0 Kado & hook: tilt dari poster turun ke kerumunan
S([0, 0], {zoom: {punches: [[0, 0.1]]}, focus: () => [0, 1.6, -2.9], fn(t, k) {
  k = smooth(k); cam([-0.2, 1.7, 1.9], [-0.1, 1.45, 1.7], [-0.55, 1.95, WALL_Z], [-0.3, 1.15, -0.5], k);
  stage({rina: {pos: [-0.75, -0.9], face: 'happy', ...talk(t, 1.5)}, bima: {pos: [-0.15, -1.1], face: 'happy'}, lia: {pos: [0.55, -1.0], face: 'happy', blink: blinkAt(t, 1.2)}});
}});
// 1 Tinggal Dimas
S([1, 0], {zoom: {punches: [[0, 0.2, 0.25]]}, focus: () => pt('dimas'), fn(t, k) {
  k = smooth(k); cam([0.62, 1.4, 2.55], [0.55, 1.4, 2.3], [0.62, 1.3, 0.3], [0.62, 1.3, 0.3], k);
  stage({dimas: {face: 'smirk', lean: 2 + 2 * k, blink: blinkAt(t, T0[1] + 0.6)}, rina: {pos: [-0.5, -0.9], face: 'smirk'}});
}});
// 2 "Maaf, saya tidak ikut"
S([2, 0], {zoom: {punches: [[0, 0.1], [0.9, 0.1]]}, focus: () => pt('dimas'), fn(t, k) {
  k = smooth(k); cam([1.1, 1.35, 3.1], [0.9, 1.38, 2.8], [0.5, 1.25, 0.3], [0.5, 1.25, 0.3], k);
  const s = Math.sin((t - T0[2]) * 8) * (1 - k) * 0;
  stage({dimas: {face: 'smirk', tilt: -7 * Math.sin(Math.min(1, k * 3) * 3.14 * 2) , ...talk(t, 1.5)}, rina: {pos: [-0.9, -0.4], face: 'shock'}});
}});
// 3 Hening: bidikan lebar semua orang
S([3, 0], {zoom: {punches: [[0, 0.06]]}, focus: () => [0, 1, -0.2], fn(t, k) {
  cam([0.1, 1.45, 5.2], [0.1, 1.4, 4.7], [0.0, 1.1, -0.3], [0.0, 1.15, -0.3], smooth(k));
  stage({dimas: {face: 'smirk', blink: blinkAt(t, T0[3] + 0.7)}, rina: {face: 'shock'}, bima: {face: 'shock'}, lia: {face: 'shock'}});
}});
// 4-5 Rina menyindir
S([4, 0], {zoom: {punches: [[0, 0.15]]}, focus: () => pt('rina'), fn(t, k) {
  k = smooth(k); cam([-0.4, 1.3, 2.3], [-0.5, 1.32, 2.0], [-0.55, 1.2, 0.15], [-0.55, 1.2, 0.15], k);
  stage({rina: {face: 'angry', holding: 'none', lean: -3 + 5 * k, ...talk(t, 3)}});
}});
S([5, 0], {zoom: {start: 1.1, punches: [[0, 0.1], [0.55, 0.22, 0.25]]}, focus: () => pt('rina'), fn(t, k) {
  cam([-1.2, 1.25, 2.1], [-0.7, 1.3, 1.9], [-0.55, 1.15, 0.15], [-0.55, 1.2, 0.15], smooth(k));
  stage({rina: {face: 'angry', holding: 'none', wave: 28 + 16 * Math.sin(t * 15), lean: 6 + 3 * Math.sin(t * 11), tilt: 6 * Math.sin(t * 9)}});
}});
// 6 Bisik-bisik
S([6, 0], {zoom: {punches: [[0, 0.12], [0.55, 0.1]]}, focus: () => [0, 1.2, -0.7], fn(t, k) {
  cam([0.0, 1.3, 2.8], [0.0, 1.3, 2.5], [0.0, 1.2, -0.7], [0.0, 1.2, -0.7], smooth(k));
  stage({bima: {pos: [-0.45, -0.7], face: 'smirk', tilt: 10 + sway(t, 8, 2), lean: 5}, lia: {pos: [0.4, -0.7], face: 'smirk', tilt: -10 + sway(t, 8, 2), lean: -5, blink: blinkAt(t, T0[6] + 1.0)}});
}});
// 7 Dimas tenang
S([7, 0], {zoom: {punches: [[0, 0.16]]}, focus: () => pt('dimas'), fn(t, k) {
  k = smooth(k); cam([0.3, 1.32, 2.7], [0.5, 1.32, 2.4], [0.62, 1.2, 0.3], [0.62, 1.22, 0.3], k);
  stage({dimas: {face: 'smirk', lean: 1, blink: blinkAt(t, T0[7] + 0.5)}, rina: {pos: [-0.9, -0.3], face: 'angry', holding: 'none'}});
}});
// 8 Bulan lalu / Bu Sari
S([8, 0], {zoom: {punches: [[0, 0.1], [1.4, 0.14]]}, focus: () => pt('dimas'), fn(t, k) {
  k = smooth(k); cam([1.1, 1.38, 2.5], [0.85, 1.38, 2.2], [0.62, 1.25, 0.3], [0.62, 1.25, 0.3], k);
  stage({dimas: {face: 'smirk', wave: 38 + 10 * Math.sin(t * 6), ...talk(t, 2)}, rina: {pos: [-0.95, -0.2], face: 'angry', holding: 'none'}});
}});
// 9 "Mana nota belanjanya?"
S([9, 0], {zoom: {punches: [[0, 0.1], [1.2, 0.3, 0.2]]}, focus: () => pt('dimas'), fn(t, k) {
  cam([0.5, 1.35, 2.6], [0.62, 1.33, 2.0], [0.62, 1.25, 0.3], [0.62, 1.25, 0.3], smooth(k));
  stage({dimas: {face: 'angry', lean: 4 + 3 * k, tilt: -3, ...talk(t, 1.5)}});
}});
// 10 Rina pucat
S([10, 0], {zoom: {punches: [[0, 0.3, 0.2]]}, focus: () => pt('rina'), fn(t, k) {
  cam([-0.3, 1.25, 2.1], [-0.45, 1.25, 1.9], [-0.55, 1.2, 0.15], [-0.55, 1.2, 0.15], smooth(k));
  stage({rina: {face: 'shock', holding: 'none', lean: -2, tilt: sway(t, 20, 2.2), blink: blinkAt(t, T0[10] + 0.9)}});
}});
// 11 "Eh, notanya ketinggalan"
S([11, 0], {zoom: {punches: [[0, 0.1], [1.0, 0.1]]}, focus: () => pt('rina'), fn(t, k) {
  cam([-1.0, 1.3, 2.4], [-0.8, 1.3, 2.2], [-0.55, 1.2, 0.15], [-0.55, 1.2, 0.15], smooth(k));
  stage({rina: {face: 'tired', holding: 'none', wave: 20 + 14 * Math.sin(t * 12), lean: -3, tilt: sway(t, 6, 5)}, dimas: {pos: [0.35, -0.1], face: 'smirk'}});
}});
// 12a Pak Hendra masuk (lebar, dari depan ke pintu belakang)
S([12, 0], {zoom: {punches: [[0, 0.08]]}, focus: () => [1.2, 1.1, -1.5], fn(t, k) {
  cam([0.2, 1.5, 4.6], [0.6, 1.45, 3.6], [0.6, 1.3, -1.2], [1.0, 1.3, -1.2], smooth(k));
  const w = (t - at_(12, 0)) * 9;
  stage({hendra: {pos: [mix([2.05], [1.2], smooth(at(t, at_(12, 0), at_(12, 0.5))))[0], mix([-2.8], [-1.6], smooth(at(t, at_(12, 0), at_(12, 0.5))))[0]], face: 'angry', walk: w, bob: -Math.abs(Math.sin(w)) * 14},
         dimas: {pos: [0.25, 0.0], face: 'smirk', blink: blinkAt(t, T0[12] + 0.4)}, rina: {pos: [-0.6, 0.0], face: 'shock', holding: 'none', tilt: sway(t, 20, 1.5)},
         bima: {pos: [-1.1, -0.7], face: 'shock'}, lia: {pos: [0.95, -0.9], face: 'shock'}});
}});
// 12b "Nota apa?"
S([12, 0.55], {zoom: {punches: [[0, 0.3, 0.2]]}, focus: () => [1.0, 1.2, -0.3], fn(t, k) {
  cam([0.9, 1.3, 2.4], [0.95, 1.32, 2.1], [1.0, 1.2, -0.3], [1.0, 1.2, -0.3], smooth(k));
  stage({hendra: {pos: [1.0, -0.3], face: 'angry', lean: -3 + 2 * k, ...talk(t, 2)}});
}});
// 13a Dimas menjelaskan
S([13, 0], {zoom: {punches: [[0, 0.08]]}, focus: () => [0.2, 1.2, 0.1], fn(t, k) {
  cam([0.0, 1.35, 3.4], [0.1, 1.35, 3.0], [0.1, 1.2, 0.0], [0.1, 1.2, 0.0], smooth(k));
  stage({dimas: {pos: [0.5, 0.35], face: 'smirk', wave: 40 + 12 * Math.sin(t * 7), ...talk(t, 2)}, hendra: {pos: [-0.1, -0.4], face: 'angry', tilt: 0},
         rina: {pos: [-1.1, -0.2], face: 'tired', holding: 'none', lean: -4}});
}});
// 13b Hendra mengangguk
S([13, 0.5], {zoom: {punches: [[0, 0.1]]}, focus: () => pt('hendra'), fn(t, k) {
  cam([0.5, 1.45, 2.6], [0.3, 1.4, 2.3], [0.0, 1.3, -0.2], [0.0, 1.3, -0.2], smooth(k));
  stage({hendra: {pos: [0.0, -0.2], face: 'angry', tilt: 6 * Math.max(0, Math.sin((t - at_(13, 0.5)) * 6)), lean: 2}});
}});
// 14 Bu Sari tidak terima kado
S([14, 0], {zoom: {punches: [[0, 0.12], [1.5, 0.2, 0.25]]}, focus: () => pt('hendra'), fn(t, k) {
  cam([-0.3, 1.38, 2.5], [0.0, 1.4, 2.1], [0.0, 1.3, -0.2], [0.0, 1.3, -0.2], smooth(k));
  stage({hendra: {pos: [0.0, -0.2], face: 'angry', wave: 30 + 8 * Math.sin(t * 8), ...talk(t, 2)}});
}});
// 15a "Rina, ke ruangan saya" (menunjuk)
S([15, 0], {zoom: {punches: [[0, 0.2, 0.2]]}, focus: () => pt('hendra'), fn(t, k) {
  cam([0.3, 1.4, 2.6], [0.1, 1.4, 2.3], [0.0, 1.3, -0.2], [0.0, 1.3, -0.2], smooth(k));
  stage({hendra: {pos: [0.0, -0.2], face: 'angry', wave: 75 + 6 * Math.sin(t * 10), lean: 4}});
}});
// 15b Rina pergi
S([15, 0.45], {zoom: {punches: [[0, 0.06]]}, focus: () => pt('rina'), fn(t, k) {
  cam([-0.6, 1.3, 3.6], [-1.0, 1.3, 3.3], [-1.0, 1.2, 0.0], [-1.6, 1.2, 0.0], smooth(k));
  const u = at(t, at_(15, 0.45), at_(15, 1.0)), w = (t - at_(15, 0.45)) * 8;
  stage({rina: {pos: [mix([-0.5], [-2.7], u)[0], 0.15 - 0.5 * u], face: 'down', holding: 'none', walk: w, bob: -Math.abs(Math.sin(w)) * 14, tilt: 6},
         hendra: {pos: [0.45, -0.7], face: 'angry'}});
}});
// 16 Pantry sunyi (lebar)
S([16, 0], {zoom: {punches: [[0, 0.05]]}, focus: () => [0, 1, -0.3], fn(t, k) {
  cam([0.0, 1.5, 5.2], [0.0, 1.45, 4.7], [0.0, 1.1, -0.4], [0.0, 1.15, -0.4], smooth(k));
  stage({dimas: {face: 'smirk'}, bima: {face: 'shock', pos: [-0.95, -0.4]}, lia: {face: 'shock', pos: [1.0, -0.5]}, hendra: {pos: [-0.1, -0.9], face: 'angry'}});
}});
// 17a Hendra menoleh, terima kasih
S([17, 0], {zoom: {punches: [[0, 0.12]]}, focus: () => pt('hendra'), fn(t, k) {
  cam([-0.3, 1.38, 2.7], [-0.1, 1.38, 2.4], [-0.1, 1.28, -0.2], [-0.1, 1.28, -0.2], smooth(k));
  stage({hendra: {pos: [-0.1, -0.2], face: at(t, at_(17, 0.3), at_(17, 0.31)) > 0 ? 'happy' : 'angry', tilt: -6 * smooth(at(t, at_(17, 0), at_(17, 0.3))), ...talk(t, 1.2)}});
}});
// 17b Dimas terharu
S([17, 0.6], {zoom: {punches: [[0, 0.14, 0.25]]}, focus: () => pt('dimas'), fn(t, k) {
  cam([0.9, 1.35, 2.5], [0.7, 1.36, 2.2], [0.62, 1.25, 0.3], [0.62, 1.25, 0.3], smooth(k));
  stage({dimas: {face: 'happy', tilt: 5, lean: 2, blink: blinkAt(t, at_(17, 0.8))}});
}});
// 18 Penutup: semua lega
S([18, 0], {zoom: {punches: [[0, 0.06], [1.9, 0.16, 0.3]]}, focus: () => [0.1, 1.1, -0.3], fn(t, k) {
  cam([0.0, 1.4, 5.0], [0.0, 1.4, 4.2], [0.0, 1.15, -0.4], [0.0, 1.2, -0.4], smooth(k));
  const cheer = Math.abs(Math.sin(t * 7)) * 0;
  stage({dimas: {pos: [0.45, 0.2], face: 'happy', wave: 40 + 10 * Math.sin(t * 6)}, hendra: {pos: [-0.35, 0.0], face: 'happy', tilt: sway(t, 5, 3)},
         bima: {pos: [-1.15, -0.7], face: 'happy'}, lia: {pos: [1.2, -0.7], face: 'happy', wave: 35 + 14 * Math.sin(t * 9)}});
}});

const shots = defs.map((d, i) => {
  const from = i === 0 ? 0 : at_(d.cut[0], d.cut[1]);
  const to = i === defs.length - 1 ? TOTAL : at_(defs[i + 1].cut[0], defs[i + 1].cut[1]);
  const lens = d.zoom || {};
  const shifted = lens.punches ? {...lens, punches: lens.punches.map(([w, a, o]) => [from + w, a, o])} : lens;
  return {from, to, zoom: shifted, focusOn: d.focus, camera: d.fn, fade: 0};
});
if (globalThis.location?.search.includes('debug')) console.error('SHOTS', JSON.stringify(shots.map(s => [+s.from.toFixed(2), +s.to.toFixed(2)])), 'TOTAL', TOTAL.toFixed(2));

L.play({
  seconds: TOTAL, fade: 0, captions, shots,
  world(t) { air.position.y = t * 0.03; air.rotation.y = t * 0.02; },
});
