// Voxel scenes + a tiny dependency-free renderer. x = right, y = up, z = toward viewer.
function builder() {
  const map = new Map();
  const set = (x, y, z, c, a) => map.set(`${x},${y},${z}`, { x, y, z, c, a });
  const box = (x, y, z, w, h, d, c, a) => {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) set(x + i, y + j, z + k, c, a);
  };
  // A person 3 wide, about 10 tall, standing on height y.
  const person = (x, y, z, o) => {
    const { robe, skin = '#e8b890', hair = '#4a2c1a', hat, legs, beard, feather, a } = o;
    if (legs) { box(x, y, z, 1, 3, 1, legs, a); box(x + 2, y, z, 1, 3, 1, legs, a); }
    else box(x - 1, y, z - 1, 5, 2, 3, robe, a);
    box(x, y + (legs ? 3 : 2), z - 1, 3, legs ? 3 : 4, 3, robe, a);
    box(x - 1, y + 3, z, 1, 3, 1, robe, a); box(x + 3, y + 3, z, 1, 3, 1, robe, a);
    set(x - 1, y + 2, z, skin, a); set(x + 3, y + 2, z, skin, a);
    box(x, y + 6, z - 1, 3, 3, 3, skin, a);
    box(x, y + 6, z - 1, 3, 3, 1, hair, a); box(x, y + 9, z - 1, 3, 1, 3, hair, a);
    set(x, y + 7, z + 1, '#22180f', a); set(x + 2, y + 7, z + 1, '#22180f', a);
    if (beard) { box(x, y + 5, z + 2, 3, 2, 1, beard, a); set(x + 1, y + 4, z + 2, beard, a); }
    if (hat) { box(x - 1, y + 9, z - 2, 5, 1, 5, hat, a); box(x, y + 10, z - 1, 3, 1, 3, hat, a); }
    if (feather) box(x + 3, y + 10, z - 1, 1, 3, 1, feather, a);
  };
  const tree = (x, y, z) => { box(x, y, z, 2, 9, 2, '#6b4423'); box(x - 2, y + 9, z - 2, 6, 4, 6, '#2f6b35'); box(x - 1, y + 13, z - 1, 4, 2, 4, '#3f8244'); };
  return { set, box, person, tree, list: () => [...map.values()] };
}

export const SCENES = {
  study: { title: "Night in the study", build() {
    const b = builder();
    b.box(0, 0, 0, 24, 1, 18, '#5b4332'); b.box(0, 1, 0, 24, 16, 1, '#3d3038'); b.box(0, 1, 1, 1, 16, 11, '#8a7256');
    b.box(9, 1, 1, 12, 14, 1, '#4a2f1d');
    const spines = ['#7a2233', '#2e4a6b', '#3f6b3f', '#a07830'];
    for (const y of [4, 8, 12]) { b.box(9, y - 1, 2, 12, 1, 1, '#4a2f1d'); for (let x = 9; x < 21; x++) b.box(x, y, 2, 1, 2 + (x % 2), 1, spines[(x + y) % 4]); }
    b.box(4, 5, 8, 8, 1, 5, '#6e4a2a'); for (const x of [4, 11]) for (const z of [8, 12]) b.box(x, 1, z, 1, 4, 1, '#4a2f1d');
    b.box(5, 6, 9, 3, 1, 3, '#f1e7c6'); b.box(8, 6, 9, 3, 1, 3, '#f8f0d4'); b.box(8, 6, 9, 1, 1, 3, '#8c1f1f');
    b.box(4, 6, 8, 1, 2, 1, '#eee6d0'); b.set(4, 8, 8, '#ffb020', 1);
    b.person(14, 1, 9, { robe: '#2a2430', legs: '#8c1f1f', beard: '#d8d4c8', hair: '#c9c4b8', hat: '#b02a2a' });
    b.box(18, 1, 7, 1, 11, 5, '#2b1c12');
    return b.list();
  } },
  pact: { title: "The pact", build() {
    const b = builder();
    b.box(0, 0, 0, 24, 1, 16, '#6a5240'); b.box(0, 1, 0, 24, 17, 1, '#4b3628');
    b.box(1, 9, 1, 8, 1, 3, '#2b1c12'); for (const x of [2, 5, 7]) b.box(x, 10, 1, 2, 3, 2, '#a06a3c');
    b.box(2, 1, 1, 7, 6, 3, '#7a6a5a'); b.box(4, 2, 4, 3, 3, 1, '#ff8a1e', 1);
    b.person(5, 1, 9, { robe: '#3a2a28', hat: '#1d1516', beard: '#8a8078' });
    b.person(13, 1, 8, { robe: '#141016', legs: '#141016', skin: '#8a4a38', hair: '#141016', feather: '#c0392b' });
    b.set(13, 11, 8, '#e8d8a8'); b.set(15, 11, 8, '#e8d8a8');
    b.box(18, 3, 8, 5, 11, 1, '#d9b25a'); for (let y = 5; y < 13; y += 2) b.box(19, y, 9, 3, 1, 1, '#7a2233');
    b.box(18, 14, 8, 5, 1, 1, '#2b1c12');
    return b.list();
  } },
  garden: { title: "Gretchen in the garden", build() {
    const b = builder();
    b.box(0, 0, 0, 26, 1, 20, '#4f7d3a'); b.box(6, 0, 8, 12, 1, 12, '#b89a6a');
    b.tree(1, 1, 3);
    b.box(17, 1, 0, 8, 11, 3, '#b77a5a'); b.box(18, 12, 0, 6, 2, 3, '#7a2f2a'); b.box(20, 6, 3, 2, 3, 1, '#2d2a3a');
    for (let x = 0; x < 6; x++) for (let z = 10; z < 19; z += 2) { b.set(x, 1, z, '#2f6b35'); b.set(x, 2, z, (x + z) % 3 ? '#e56b8a' : '#fff4f4'); }
    b.person(8, 1, 12, { robe: '#8c1f2a', legs: '#a8742c', beard: '#8a5a2a', hat: '#171320' });
    b.person(13, 1, 12, { robe: '#4f8fa8', hair: '#e8c15a' });
    b.box(13, 5, 11, 3, 2, 3, '#e8826a'); b.set(16, 3, 13, '#ffffff'); b.set(16, 4, 13, '#ffd21e');
    b.set(17, 6, 14, '#ffffff', 2); b.set(18, 3, 15, '#ffffff', 3); b.set(15, 1, 15, '#ffffff');
    b.person(20, 1, 5, { robe: '#a83222', hat: '#a83222', skin: '#d89a7a', feather: '#a83222' });
    return b.list();
  } },
  forest: { title: "Forest and cavern", build() {
    const b = builder();
    b.box(0, 0, 0, 24, 1, 16, '#2b2b30');
    for (let x = 0; x < 24; x++) for (let y = 1; y < 22; y++) b.set(x, y, 0, (x - 16) ** 2 + (y - 14) ** 2 < 56 ? '#f4f1e8' : '#141318');
    b.box(0, 1, 1, 9, 6, 6, '#26252c');
    b.person(3, 7, 4, { robe: '#121116', skin: '#f2efe6', hair: '#121116', feather: '#8b8996' });
    b.set(3, 16, 3, '#121116'); b.set(5, 16, 3, '#121116');
    b.person(13, 1, 9, { robe: '#3b3a44', skin: '#efe8da', hair: '#1a1412' });
    for (let y = 3; y < 7; y += 1) { b.set(13, y, 11, y % 2 ? '#cfcbc0' : '#777482'); b.set(15, y, 11, y % 2 ? '#777482' : '#cfcbc0'); }
    for (let x = 6; x < 20; x += 2) b.set(x, 1, 13, '#d8d4c8');
    return b.list();
  } },
  walpurgis: { title: "Walpurgis Night", build() {
    const b = builder();
    b.box(0, 0, 0, 26, 1, 20, '#4a3428');
    for (let h = 1; h <= 9; h++) b.box(0, h, 0, 14 - h, 1, 8 - Math.floor(h / 2), '#6b4a36');
    b.person(11, 1, 12, { robe: '#8c1f3a', legs: '#b02a2a', beard: '#3a2417', hair: '#3a2417', hat: '#1b1a22', feather: '#f4f4f0' });
    b.person(7, 2, 12, { robe: '#f6f2ea', hair: '#b0682c', a: 1 });
    for (let i = 0; i < 9; i++) b.set(6 + i, 11 + Math.round(2 * Math.sin(i / 2)), 11, '#ffffff', 1);
    b.person(1, 1, 14, { robe: '#3a1420', skin: '#8a4a38', hat: '#5a1420', hair: '#141016', feather: '#222222' });
    b.person(19, 1, 9, { robe: '#d8c9a8', hair: '#7a3b1c', a: 2 });
    b.person(19, 1, 15, { robe: '#6b4423', skin: '#b4703c', legs: '#4a2c1a', a: 3 });
    b.person(4, 10, 2, { robe: '#c8a45a', hair: '#dddddd', beard: '#dddddd', a: 3 });
    for (const [x, z] of [[17, 3], [23, 4], [16, 17]]) { b.box(x, 1, z, 2, 1, 2, '#3a2417'); b.box(x, 2, z, 2, 2, 2, '#ff6a1e', x % 3 + 1); b.set(x, 4, z, '#ffd23e', 2); }
    return b.list();
  } },
};

export const bob = (v, t) => v.a ? Math.sin(t / 280 + v.a * 2) * 0.45 : 0;

const FACES = [ // normal, four corners, brightness
  [[0, 1, 0], [[0,1,0],[1,1,0],[1,1,1],[0,1,1]], 1.12],
  [[0, 0, 1], [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], 1],
  [[0, 0,-1], [[0,0,0],[1,0,0],[1,1,0],[0,1,0]], .62],
  [[1, 0, 0], [[1,0,0],[1,0,1],[1,1,1],[1,1,0]], .8],
  [[-1,0, 0], [[0,0,0],[0,0,1],[0,1,1],[0,1,0]], .72],
];
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map(c => Math.min(255, c * f) | 0)})`;
};

export function canvasViewer(stage, voxels) {
  const canvas = document.createElement('canvas');
  canvas.className = 'vox';
  stage.append(canvas);
  const g = canvas.getContext('2d');
  const span = key => Math.max(...voxels.map(v => v[key])) + 1;
  const W = span('x'), H = span('y'), D = span('z');
  const filled = new Set(voxels.map(v => `${v.x},${v.y},${v.z}`));
  const faces = [];
  for (const v of voxels) for (const [n, corners, light] of FACES) {
    const near = `${v.x + n[0]},${v.y + n[1]},${v.z + n[2]}`;
    if (!v.a && filled.has(near)) continue;
    faces.push({ v, n, corners, color: shade(v.c, light) });
  }
  let yaw = -0.45, pitch = 0.45, zoom = 1, raf;
  const points = new Map();
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); points.set(e.pointerId, [e.clientX, e.clientY]); };
  canvas.onpointerup = canvas.onpointercancel = e => points.delete(e.pointerId);
  canvas.onpointermove = e => {
    const old = points.get(e.pointerId);
    if (!old) return;
    const gap = () => { const [p, q] = [...points.values()]; return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    const before = points.size === 2 ? gap() : 0;
    points.set(e.pointerId, [e.clientX, e.clientY]);
    if (before) zoom = Math.min(4, Math.max(.3, zoom * gap() / before));
    else {
      yaw += (e.clientX - old[0]) * .01;
      pitch = Math.min(1.4, Math.max(0, pitch + (e.clientY - old[1]) * .01));
    }
  };
  canvas.onwheel = e => { e.preventDefault(); zoom = Math.min(4, Math.max(.3, zoom * (e.deltaY > 0 ? .9 : 1.1))); };
  (function draw(t) {
    raf = requestAnimationFrame(draw);
    const r = devicePixelRatio || 1, w = stage.clientWidth, h = stage.clientHeight;
    if (canvas.width !== Math.round(w * r)) canvas.width = Math.round(w * r);
    if (canvas.height !== Math.round(h * r)) canvas.height = Math.round(h * r);
    g.setTransform(r, 0, 0, r, 0, 0);
    g.clearRect(0, 0, w, h);
    const s = Math.min(w / (Math.hypot(W, D) + 2), h / (H + 14)) * zoom;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const project = (x, y, z) => {
      x -= W / 2; y -= H / 2; z -= D / 2;
      const rx = x * cy + z * sy, rz = z * cy - x * sy;
      return [w / 2 + rx * s, h / 2 - (y * cp - rz * sp) * s, rz * cp + y * sp];
    };
    const list = [];
    for (const f of faces) {
      const [nx, ny, nz] = f.n;
      if ((nz * cy - nx * sy) * cp + ny * sp <= 0) continue; // facing away
      const dy = bob(f.v, t || 0);
      const pts = f.corners.map(c => project(f.v.x + c[0], f.v.y + c[1] + dy, f.v.z + c[2]));
      list.push({ pts, color: f.color, depth: pts[0][2] + pts[2][2] });
    }
    list.sort((a, b) => a.depth - b.depth);
    for (const f of list) {
      g.beginPath();
      f.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
      g.closePath();
      g.fillStyle = g.strokeStyle = f.color;
      g.fill(); g.stroke();
    }
  })(0);
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}
