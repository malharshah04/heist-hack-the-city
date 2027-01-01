// The one big 3D canvas behind everything, and the small one for camera pictures.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { save } from '../core/save.js';
export class Stage {
  constructor(el) { this.r = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.25; this.cam = new THREE.PerspectiveCamera(75, 1, 0.05, 220); addEventListener('resize', () => this.size()); this.size(); }
  size() { const q = save.settings.quality, w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio, q === 'low' ? 0.75 : q === 'high' ? 2 : 1.25)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.r.shadowMap.enabled = q !== 'low'; this.fx = null; }
  draw(scene, cam = this.cam) { if (save.settings.quality === 'low') return this.r.render(scene, cam); if (!this.fx) { this.fx = new EffectComposer(this.r); this.pass = new RenderPass(scene, cam); this.fx.addPass(this.pass); this.fx.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.42, 0.5, 0.82)); this.fx.addPass(new OutputPass()); } this.pass.scene = scene; this.pass.camera = cam; this.fx.render(); }
}
