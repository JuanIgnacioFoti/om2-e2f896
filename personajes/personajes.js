import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { POSES } from '../prueba/baile.js';
import { Muneco } from './muneco.js';

const url = new URLSearchParams(location.search);
const BPM = 108;
const render = new THREE.WebGLRenderer({ antialias: true });
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
render.toneMapping = THREE.ACESFilmicToneMapping;
render.toneMappingExposure = 1.0;
document.body.append(render.domElement);

const escena = new THREE.Scene();
escena.background = new THREE.Color('#1a1436');
escena.fog = new THREE.Fog('#1a1436', 5, 13);
escena.environment = new THREE.PMREMGenerator(render).fromScene(new RoomEnvironment(), 0.03).texture;
escena.environmentIntensity = 0.34;
const camara = new THREE.PerspectiveCamera(32, 1, .5, 30);
const control = new OrbitControls(camara, render.domElement);
control.enableDamping = true;
control.maxPolarAngle = 1.6; control.minDistance = 1.1; control.maxDistance = 7; control.enablePan = false;

function luz(color, fuerza, x, y, z, angulo, sombra) {
  const l = new THREE.SpotLight(color, fuerza, 0, angulo, .6, 1.4);
  l.position.set(x, y, z);
  l.target.position.set(0, .7, 0);
  if (sombra) { l.castShadow = true; l.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 2048); l.shadow.bias = -.0004; l.shadow.normalBias = .012; l.shadow.radius = 5; l.shadow.camera.near = 1; l.shadow.camera.far = 12; }
  escena.add(l, l.target);
  return l;
}
luz('#ffe6cc', 13.5, 1.2, 3.6, 4.2, .5, true);
const relleno = new THREE.DirectionalLight('#ffd9c4', .9);
relleno.position.set(-1, .6, 4); escena.add(relleno);
const rosa = luz('#ff5fa8', 30, -3.2, 2.8, -2.2, .7);
const celeste = luz('#58b7ff', 30, 3.2, 2.8, -2.2, .7);

// Escenario redondo con borde de luces
const piso = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, .22, 72), new THREE.MeshStandardMaterial({ color: '#4a3a86', roughness: .28, metalness: .25 }));
piso.position.y = -.11; piso.receiveShadow = true; escena.add(piso);
const nieve = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshStandardMaterial({ color: '#9fb0e6', roughness: .95 }));
nieve.rotation.x = -Math.PI / 2; nieve.position.y = -.22; nieve.receiveShadow = true; escena.add(nieve);

const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = 64;
{ const c = lienzo.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#fff8'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
const punto = new THREE.CanvasTexture(lienzo);

const COLORES = ['#ff4d4d', '#ffc94d', '#4dff9a', '#5fb8ff', '#ff7ad9'];
const focos = [];
function foquitos(puntos, radio) {
  puntos.forEach((p, i) => {
    const m = new THREE.MeshBasicMaterial({ color: COLORES[i % 5], toneMapped: false });
    const f = new THREE.Mesh(new THREE.SphereGeometry(radio, 12, 10), m);
    f.position.copy(p); escena.add(f);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: COLORES[i % 5], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.copy(p); halo.scale.setScalar(radio * 9); escena.add(halo);
    focos.push({ m, halo: halo.material, color: new THREE.Color(COLORES[i % 5]), i });
  });
}
foquitos(Array.from({ length: 40 }, (_, i) => new THREE.Vector3(Math.cos(i / 40 * 6.283) * 1.95, -.03, Math.sin(i / 40 * 6.283) * 1.95)), .032);
for (let g = 0; g < 2; g++) {
  foquitos(Array.from({ length: 23 }, (_, i) => { const t = i / 22 * 2 - 1; return new THREE.Vector3(t * 3.2, 2.15 + g * .34 - (1 - t * t) * .42, -1.9 - g * .5); }), .045);
}

function arbol(x, z, e) {
  const g = new THREE.Group(), verde = new THREE.MeshStandardMaterial({ color: '#1f6b4f', roughness: .8 }), blanco = new THREE.MeshStandardMaterial({ color: '#f1f5ff', roughness: .9 });
  for (let k = 0; k < 4; k++) {
    const r = .62 - k * .13, y = .48 + k * .36;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, .62, 22), verde); c.position.y = y; c.castShadow = true;
    const n = new THREE.Mesh(new THREE.ConeGeometry(r * .62, .40, 22), blanco); n.position.y = y + .125;
    g.add(c, n);
  }
  const estrella = new THREE.Mesh(new THREE.OctahedronGeometry(.10), new THREE.MeshStandardMaterial({ color: '#ffd766', emissive: '#ffb52e', emissiveIntensity: 2 }));
  estrella.position.y = 1.98; g.add(estrella);
  g.position.set(x, -.22, z); g.scale.setScalar(e); escena.add(g);
}
[[-2.5, -1.6, 1], [2.5, -1.6, 1.08], [-3.7, -2.9, 1.5], [3.8, -2.9, 1.4], [-1.5, -3.4, 1.2], [1.5, -3.5, 1.3], [0, -4.3, 1.7]].forEach((a) => arbol(...a));

const N = 420, pos = new Float32Array(N * 3), vel = new Float32Array(N);
for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 9; pos[i * 3 + 1] = Math.random() * 4; pos[i * 3 + 2] = (Math.random() - .6) * 7; vel[i] = .16 + Math.random() * .25; }
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
escena.add(new THREE.Points(geo, new THREE.PointsMaterial({ map: punto, size: .06, transparent: true, depthWrite: false, opacity: .9 })));

const cargador = new GLTFLoader();
const [ella, el] = (await Promise.all(['ella.glb', 'el.glb'].map((f) => cargador.loadAsync(f)))).map((g) => new Muneco(g));
ella.raiz.position.x = -.47; el.raiz.position.x = .47;
ella.raiz.rotation.y = .10; el.raiz.rotation.y = -.10;
escena.add(ella.raiz, el.raiz);
document.getElementById('aviso').remove();

function medida() {
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.setSize(innerWidth, innerHeight);
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
}
addEventListener('resize', medida);
medida();
const lejos = Number(url.get('lejos')) || Math.max(3.7, 2.75 / camara.aspect + 1.2), mira = Number(url.get('mira') ?? .80), vuelta = Number(url.get('giro') ?? 0);
control.target.set(Number(url.get('x') ?? 0), mira, 0);
camara.position.set(control.target.x + Math.sin(vuelta) * lejos, mira + .22, Math.cos(vuelta) * lejos);

const fijo = url.get('t');
let antes = performance.now(), t = 0;
function paso(dt) {
  t += dt;
  const pulso = t * BPM / 60, i = Math.floor(pulso / 4), canta = Math.floor(pulso / 8) % 2;
  const pose = POSES[i % POSES.length];
  // Uno canta y el otro baila; cada 8 tiempos cambian.
  [[ella, canta === 0], [el, canta === 1]].forEach(([m, conMicrofono]) => {
    m.brazo('der', pose.der);
    m.conMicrofono(conMicrofono);
    if (conMicrofono) m.cantar(); else m.brazo('izq', pose.izq);
    m.mover(dt, pulso);
  });
  for (let k = 0; k < N; k++) { pos[k * 3 + 1] -= vel[k] * dt; pos[k * 3] += Math.sin(t + k) * .0012; if (pos[k * 3 + 1] < -.2) pos[k * 3 + 1] = 4; }
  geo.attributes.position.needsUpdate = true;
  focos.forEach(({ m, halo, color, i: n }) => { const f = (n + Math.floor(pulso)) % 2 ? 1 : .4; m.color.copy(color).multiplyScalar(f); halo.opacity = f * .75; });
  rosa.intensity = 30 + 14 * Math.sin(pulso * Math.PI); celeste.intensity = 30 - 14 * Math.sin(pulso * Math.PI);
}
if (fijo !== null) { for (let k = 0; k < Number(fijo) * 60; k++) paso(1 / 60); }
render.setAnimationLoop((ahora) => {
  if (fijo === null) paso(Math.min(.05, (ahora - antes) / 1000));
  antes = ahora;
  control.update();
  render.render(escena, camara);
  window.__cuadros = (window.__cuadros || 0) + 1;
});
window.__info = render.info;
