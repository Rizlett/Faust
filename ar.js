import { SCENES, canvasViewer, bob } from './voxel.js';
import { cacheGet, cacheSet } from './store.js';

const $ = s => document.querySelector(s);
const stage = $('#stage'), msg = $('#vMsg'), flip = $('#flip');
let current, cleanup = () => {}, run = 0;

export function openViewer(block, mode = '3d') {
  current = block;
  $('#viewer').hidden = false;
  $('#vTitle').textContent = SCENES[block.scene]?.title || 'Scene';
  show(mode);
}
function stop() { run++; cleanup(); cleanup = () => {}; stage.replaceChildren(); flip.hidden = true; }

async function show(mode) {
  stop();
  const id = run;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  const voxels = (SCENES[current.scene] || SCENES.study).build();
  try {
    if (mode === 'ar') return await startAR(voxels, id);
    if (mode === 'camera') {
      msg.textContent = 'Starting camera…';
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const off = () => stream.getTracks().forEach(t => t.stop());
      if (id !== run) return off();
      const video = Object.assign(document.createElement('video'), { srcObject: stream, muted: true, playsInline: true, className: 'feed' });
      stage.append(video);
      await video.play();
      if (id !== run) return off();
      const remove = canvasViewer(stage, voxels);
      cleanup = () => { remove(); off(); };
      msg.textContent = 'Drag to turn, pinch or scroll to resize.';
    } else {
      cleanup = canvasViewer(stage, voxels);
      msg.textContent = 'Drag to turn, pinch or scroll to zoom.';
    }
  } catch (e) {
    if (id === run) msg.textContent = `Could not start: ${e.message || e.name}. Check your internet connection and camera permission; the camera also needs HTTPS or localhost.`;
  }
}

// Turn the picture into a tracking target in the browser, once, then cache it.
async function target(src) {
  const key = 'target:' + src;
  let data = await cacheGet(key);
  if (!data) {
    await import('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    await img.decode();
    const compiler = new window.MINDAR.IMAGE.Compiler();
    await compiler.compileImageTargets([img], p => msg.textContent = `Preparing picture for AR (first time only): ${Math.round(p)}%`);
    data = await compiler.exportData();
    await cacheSet(key, data);
  }
  return URL.createObjectURL(new Blob([data]));
}

async function startAR(voxels, id) {
  msg.textContent = 'Loading AR…';
  const THREE = await import('three');
  const { MindARThree } = await import('mindar-image-three');
  const url = await target(current.src);
  if (id !== run) return;
  const holder = document.createElement('div');
  holder.style.cssText = 'position:absolute;inset:0';
  stage.append(holder);
  const mindar = new MindARThree({ container: holder, imageTargetSrc: url });
  const { renderer, scene, camera } = mindar;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x554433, 2.4));

  const size = Math.max(...voxels.map(v => v.x)) + 1, depth = Math.max(...voxels.map(v => v.z)) + 1;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), voxels.length);
  const m = new THREE.Matrix4(), color = new THREE.Color();
  const place = t => {
    voxels.forEach((v, i) => mesh.setMatrixAt(i, m.makeTranslation(v.x - size / 2 + .5, v.y + bob(v, t), v.z - depth / 2 + .5)));
    mesh.instanceMatrix.needsUpdate = true;
  };
  voxels.forEach((v, i) => mesh.setColorAt(i, color.set(v.c)));
  place(0);
  const model = new THREE.Group();
  model.add(mesh);
  model.scale.setScalar(1 / size);
  let flat = true; // flat = picture lies on a table; the scene stands up out of it
  const orient = () => { model.rotation.x = flat ? Math.PI / 2 : 0; model.position.y = flat ? 0 : -.4; };
  orient();
  const anchor = mindar.addAnchor(0);
  anchor.group.add(model);
  anchor.onTargetFound = () => msg.textContent = 'Picture found.';
  anchor.onTargetLost = () => msg.textContent = 'Point the camera at the picture.';

  await mindar.start();
  const end = () => { renderer.setAnimationLoop(null); mindar.stop(); renderer.dispose(); URL.revokeObjectURL(url); };
  if (id !== run) return end();
  cleanup = end;
  flip.hidden = false;
  flip.onclick = () => { flat = !flat; orient(); };
  msg.textContent = 'Point the camera at the picture (on another screen or printed).';
  renderer.setAnimationLoop(t => { place(t); renderer.render(scene, camera); });
}

document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => show(b.dataset.mode));
$('#close').onclick = () => { stop(); $('#viewer').hidden = true; };
