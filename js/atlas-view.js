import * as THREE from '../lib/three.module.min.js';
import { OrbitControls } from '../lib/OrbitControls.js';
import { setup, get, build } from './scene.js';

// A separate assembly viewer: explosion is a visual spread, never a removal order.
export async function createAtlas(canvas, { parts, files, onPick, onStatus }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = setup(renderer); scene.background = new THREE.Color(0x172027);
  scene.userData.aim({at:[0,4,-15],turn:-25,reach:35});
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 600);
  const controls = new OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = .09;
  controls.minDistance = 2; controls.maxDistance = 240; controls.target.set(0, 6, -15);
  camera.position.set(43, 32, 49);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.ShadowMaterial({ opacity: .18 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.05; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(180, 36, 0x384953, 0x25333c); grid.position.y = -.03;
  grid.material.transparent = true; grid.material.opacity = .10; scene.add(grid);
  scene.add(new THREE.HemisphereLight(0xd7e8f2, 0x404045, 1.25));
  const nodes = new Map(), owners = new Map(), hidden = new Set(), layers = new Map(Object.keys(files).map(k => [k, true]));
  let selected = null, isolated = false, explosion = 0, tick = 0, pointerStart = null;
  const ray = new THREE.Raycaster(), cursor = new THREE.Vector2(), carCenter = new THREE.Vector3(0, 6, -15);
  const outline = new THREE.BoxHelper(new THREE.Object3D(), 0x7ed7ee); outline.visible = false; scene.add(outline);
  const holder = new THREE.Group(); scene.add(holder);
  for (const [id, part] of Object.entries(parts)) for (const name of part.nodes) owners.set(name, id);
  const entries = Object.entries(files);
  let loaded = 0;
  await Promise.all(entries.map(async ([key, f]) => {
    // Data paths are rooted at the app, while atlas.html can live in a car subfolder.
    const modelURL = new URL('../' + f.model, import.meta.url);
    const revision = new URL(import.meta.url).searchParams.get('v');
    if(revision)modelURL.searchParams.set('v',revision);
    const object = await build(await get(modelURL.href));
    for (const node of [...object.children]) {
      const id = owners.get(node.name); if (!id) continue;
      holder.add(node); node.updateMatrixWorld(true);
      const center = new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3());
      node.userData.atlas = { id, file: key, base: node.position.clone(), center };
      node.traverse(m => { if (m.isMesh) { m.userData.atlasOwner = id; m.material = m.material.clone();
        if(m.material.name==='silver') {
          const old=m.material;
          m.material=new THREE.MeshPhysicalMaterial({name:'silver',color:old.color,metalness:.88,roughness:.22,clearcoat:1,clearcoatRoughness:.12,side:THREE.DoubleSide});
          old.dispose();
        }
        if(m.material.name==='headlight'){m.material.color.setHex(0x394d5a);m.material.metalness=.65;m.material.roughness=.14;}
        if(m.material.name==='glass'){m.material.color.setHex(0x233945);m.material.metalness=.15;m.material.roughness=.12;}
        if(m.material.name==='led'){m.material.emissive.copy(m.material.color);m.material.emissiveIntensity=.24;}
        m.userData.originalColor = m.material.color.clone(); } });
      nodes.set(node.name, node);
    }
    loaded++; onStatus?.(`Cargando conjuntos ${loaded}/${entries.length}`);
  }));
  const objectsFor = id => (parts[id]?.nodes || []).map(n => nodes.get(n)).filter(Boolean);
  const boundsFor = id => { const b = new THREE.Box3(); for (const o of objectsFor(id)) b.expandByObject(o); return b; };
  function paint() {
    for (const node of nodes.values()) {
      const { id, file, base, center } = node.userData.atlas;
      node.visible = layers.get(file) && !hidden.has(id) && (!isolated || selected === id);
      node.position.copy(base).addScaledVector(center.clone().sub(carCenter), explosion * .72);
      node.traverse(m => { if (m.isMesh) { m.material.color.copy(m.userData.originalColor); m.material.emissive.setHex(id === selected ? 0x1c7189 : m.material.name==='led'?0xb8d5ec:0); m.material.emissiveIntensity = id === selected ? .55 : m.material.name==='led'?.24:0; } });
    }
    holder.updateMatrixWorld(true);
    outline.visible = !!selected && objectsFor(selected).some(o => o.visible);
    if (outline.visible) outline.setFromObject(objectsFor(selected)[0]);
    renderer.shadowMap.needsUpdate = true;
  }
  function frame(id) {
    const b = id ? boundsFor(id) : new THREE.Box3().setFromObject(holder);
    if (b.isEmpty()) return;
    const center = b.getCenter(new THREE.Vector3()), radius = b.getSize(new THREE.Vector3()).length() * .5;
    const direction = camera.position.clone().sub(controls.target).normalize();
    const distance = Math.max(4, radius / Math.sin(camera.fov * Math.PI / 360) * 1.15);
    controls.target.copy(center); camera.position.copy(center).addScaledVector(direction, distance); controls.update();
  }
  function resize() {
    const { width, height } = canvas.getBoundingClientRect(); if (!width || !height) return;
    renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
  canvas.addEventListener('pointerdown', e => { pointerStart = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!pointerStart || Math.hypot(e.clientX-pointerStart[0], e.clientY-pointerStart[1]) > 5) return;
    const r = canvas.getBoundingClientRect(); cursor.set((e.clientX-r.left)/r.width*2-1, -(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(cursor, camera);
    const visible = [...nodes.values()].filter(o => o.visible);
    const hit = ray.intersectObjects(visible, true)[0]; onPick?.(hit?.object.userData.atlasOwner || null);
  });
  const render = () => {
    tick = requestAnimationFrame(render); if (document.hidden) return;
    controls.update(); renderer.render(scene, camera);
  };
  paint(); frame(); render();
  return {
    select(id) { selected = id; paint(); },
    zoom: frame,
    layer(key, on) { layers.set(key, on); paint(); },
    explode(value) { explosion = value; paint(); frame(); },
    isolate(on) { isolated = on; paint(); },
    hide(id, on = true) { on ? hidden.add(id) : hidden.delete(id); paint(); },
    hidden: id => hidden.has(id),
    pose({ remove = [], fit = [] }) { for (const id of remove) hidden.add(id); for (const id of fit) hidden.delete(id); paint(); },
    view({from, at}) { controls.target.fromArray(at); camera.position.fromArray(from); controls.update(); },
    reset() { hidden.clear(); isolated = false; selected = null; explosion = 0; for (const key of layers.keys()) layers.set(key, true); paint(); frame(); },
    showAll() { hidden.clear(); paint(); },
    dispose() { cancelAnimationFrame(tick); observer.disconnect(); controls.dispose(); renderer.dispose(); },
  };
}
