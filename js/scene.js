import * as THREE from 'three';
import {GLTFLoader} from '../lib/GLTFLoader.js';
import {MeshoptDecoder} from '../lib/meshopt_decoder.module.js';
export {THREE};
// Workshop light: big overhead softbox, bright sky strip, dark floor
export function envScene(){
  // open shade: bright sky dome above, softer horizon, dim ground
  const s=new THREE.Scene(),g=new THREE.SphereGeometry(20,48,32),c=[],p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i)/20,x=p.getX(i)/20,z=p.getZ(i)/20;let v=y>0?.16+1.9*Math.pow(y,1.3):.16*Math.exp(y*2)+.05;v*=1-.3*x+.2*z;const w=Math.max(0,y);c.push(v*(1-.04*w),v,v*(1+.07*w))}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));s.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:1})));
  const add=(w,h,q,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color().setScalar(i),side:2}));m.position.set(...q);m.lookAt(0,0,0);s.add(m)};
  add(9,5,[-3,12,3],7);add(3,12,[10,8,-3],3.2);add(7,2.4,[1,8,10],4.5);add(16,3,[0,5,-13],.12);add(2,9,[-13,5,2],.15);
  return s;
}
export function setup(renderer){
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=.95;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(envScene(),.03).texture;scene.environmentIntensity=1.15;scene.background=new THREE.Color(0x17181a);
  const k=new THREE.DirectionalLight(0xfff8ee,1.25);k.position.set(-3.5,12,4.5);k.target.position.set(0,-2,0);k.castShadow=true;k.shadow.mapSize.set(2048,2048);Object.assign(k.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:2,far:26});k.shadow.radius=5;k.shadow.bias=-.0006;k.shadow.normalBias=.02;scene.add(k,k.target);
  // turn the daylight around the place that is shown
  scene.userData.aim=({at,turn,reach=9})=>{Object.assign(k.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,far:26+reach});k.shadow.camera.updateProjectionMatrix();const a=turn*Math.PI/180;k.target.position.set(...at);k.position.set(-3.5,14,4.5).applyAxisAngle(new THREE.Vector3(0,1,0),a).add(k.target.position);scene.environmentRotation.set(0,a,0);k.target.updateMatrixWorld()};
  return scene;
}
function fromBase64(src) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(new TextDecoder().decode(src)).buffer; // 5 times faster, but not in every browser yet
  const pad = src[src.length - 1] === 61 ? (src[src.length - 2] === 61 ? 2 : 1) : 0;
  const out = new Uint8Array(src.length / 4 * 3 - pad), text = new TextDecoder(), step = 262144;
  for (let i = 0, o = 0; i < src.length; i += step) { const s = atob(text.decode(src.subarray(i, i + step))); for (let k = 0; k < s.length; k++) out[o++] = s.charCodeAt(k); }
  return out.buffer;
}
// a model file is downloaded with `get` and built with `build`, so that the next ones can download while one is built
export async function get(url, onProgress) {
  const r = await fetch(url); if (!r.ok) throw new Error('model ' + r.status);
  const rd = r.body.getReader(), bits = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; bits.push(value); n += value.length; onProgress?.(n); }
  const buf = await new Blob(bits).arrayBuffer();
  return url.split('?')[0].endsWith('.txt') ? fromBase64(new Uint8Array(buf)) : buf; // hosts that refuse .glb files get it as text
}
export async function build(buf) {
  const l = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // <img> based texture loading works everywhere, including Safari
  l.register(parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: 'img-textures' }; });
  const g = await l.parseAsync(buf, '');
  g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; aoSpec(o.material); for (const t of [o.material.map, o.material.normalMap]) if (t) t.anisotropy = 8; } });
  return g.scene;
}
// vertex colour carries baked occlusion: let it dim reflections too
function aoSpec(m){if(m.userData.ao)return;m.userData.ao=1;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
#ifdef USE_COLOR
 float occ=vColor.r;reflectedLight.indirectSpecular*=smoothstep(0.,.75,occ);
#endif`)}}
