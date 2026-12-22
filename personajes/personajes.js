// Vista previa de los personajes. ?t=3.2 congela, &lejos= &mira= &x= &giro= mueven la cámara, &peluca=1 la corre, &animo=0 los asusta,
// &lugar=playa cambia el decorado, &viento=1 sopla, &sinpeluca muestra el pelo propio y &juego pone la cámara del juego.
// &reposo deja los brazos libres para ver cómo se acomodan la peluca entre poses.
// ?pose=Cadera y mano arriba deja la pose quieta para mirarla desde cualquier ángulo.
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Escenario } from '../comun/escenario.js';
import { POSES, POSES_CUERPO, POSES_COMBINADAS, gestoDe, pose as buscarPose } from '../comun/baile.js';

const url = new URLSearchParams(location.search), n = (k, x) => Number(url.get(k) ?? x);
const todas = [...POSES_CUERPO, ...POSES_COMBINADAS, ...POSES];
const elegida = buscarPose(url.get('pose'));
const esc = new Escenario({ liviano: matchMedia('(pointer: coarse)').matches || url.has('liviano') });
document.body.append(esc.render.domElement);
await esc.cargar();
document.getElementById('aviso').remove();
esc.ponerDecorado(url.get('lugar') ?? 'estadio');
esc.cartel('TOUR EN', 'PROBLEMAS');
for (const m of [esc.ella, esc.el]) { m.viento = n('viento', 0); m.conPeluca(!url.has('sinpeluca')); }
esc.camaraLibre = !url.has('juego');
const control = new OrbitControls(esc.camara, esc.render.domElement);
Object.assign(control, { enableDamping: true, maxPolarAngle: 1.6, minDistance: 1.1, maxDistance: 8, enablePan: false });
const lejos = n('lejos', esc.lejos * .8), mira = n('mira', .9), x = n('x', 0), g = n('giro', 0);
control.target.set(x, mira, 0);
esc.camara.position.set(x + Math.sin(g) * lejos, mira + .2, Math.cos(g) * lejos);

let t = 0;
function paso(dt) {
  t += dt;
  const pulso = t * 1.8, pose = todas[Math.floor(pulso / 4) % todas.length], canta = Math.floor(pulso / 8) % 2 ? 'el' : 'ella';
  for (const q of ['ella', 'el']) {
    const m = esc[q];
    if (url.has('reposo')) m.descansar(); else m.pose(pose);
    Object.assign(m.cuerpoMeta, gestoDe(url.has('reposo') ? null : pose.cuerpo));
    m.conMicrofono(canta === q);
    if (canta === q) { m.cantar(); m.voz(Math.sin(pulso * 3) > -.4 ? 1 : 0); } else m.sonreir();
    m.animo(n('animo', 1));
    m.corrida = n('peluca', 0);
  }
  esc.cuadro(dt, pulso);
}
const fijo = url.get('t');
if (elegida) {
  for (const m of [esc.ella, esc.el]) {
    m.energia = 0;
    m.proximo = Infinity;
    m.pose(elegida);
    Object.assign(m.cuerpoMeta, gestoDe(elegida.cuerpo));
    m.conMicrofono(false);
    m.sonreir();
    m.animo(n('animo', 1));
    m.corrida = n('peluca', 0);
    for (let k = 0; k < 72; k++) m.mover(1 / 60, 0);
  }
  esc.cuadro(0, 0);
} else if (fijo !== null) for (let k = 0; k < Number(fijo) * 60; k++) paso(1 / 60);
let antes = performance.now();
esc.render.setAnimationLoop((ahora) => {
  if (esc.camaraLibre) control.update();
  if (fijo === null && !elegida) paso(Math.max(0, Math.min(.05, (ahora - antes) / 1000))); else esc.render.render(esc.escena, esc.camara);
  antes = ahora;
  window.__cuadros = (window.__cuadros || 0) + 1;
});
window.__info = esc.render.info;
