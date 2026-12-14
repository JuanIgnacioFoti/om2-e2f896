// Un estudio de televisión en vivo. Versión simple: falta hacerlo lindo.
import * as THREE from 'three';
import { mate, brilla, pieza } from './piezas.js';

let cartel = null, paneles = [];

export const tele = {
  id: 'tele', nombre: 'La tele en vivo',
  cielo: '#0f1d3d', niebla: [8, 20], suelo: '#2a3f78', tarima: '#30508f', luz: '#f2f4ff', nieve: false,
  armar(g) {
    paneles = [];
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * .95;
      if (Math.abs(x) < 1.5) continue;
      const p = pieza(new THREE.BoxGeometry(.5, 3.4, .08), brilla(i % 2 ? '#3f74d8' : '#d84a5c'), x, 1.2, -2.6 - Math.abs(x) * .08);
      paneles.push(p);
      g.add(p);
    }
    for (const s of [-1, 1]) {                      // las cámaras
      const c = new THREE.Group(), gris = mate('#2b2f3a', { roughness: .5 });
      c.add(pieza(new THREE.BoxGeometry(.34, .3, .6), gris, 0, 1.25), pieza(new THREE.CylinderGeometry(.1, .13, .24, 16).rotateX(Math.PI / 2), mate('#11131a', { roughness: .2 }), 0, 1.25, -.4),
        pieza(new THREE.CylinderGeometry(.05, .05, 1.2, 10), gris, 0, .55), pieza(new THREE.CylinderGeometry(.34, .38, .1, 20), gris, 0, 0), pieza(new THREE.SphereGeometry(.035, 10, 8), brilla('#ff3b3b'), 0, 1.45, -.2));
      c.position.set(s * 2.55, -.45, .9);
      c.rotation.y = s * .95;
      g.add(c);
    }
    const l = Object.assign(document.createElement('canvas'), { width: 256, height: 96 }), x = l.getContext('2d');
    x.fillStyle = '#e02f3a'; x.beginPath(); x.roundRect(2, 2, 252, 92, 20); x.fill();
    x.fillStyle = '#fff'; x.font = '700 54px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EN VIVO', 128, 51);
    const mapa = new THREE.CanvasTexture(l);
    mapa.colorSpace = THREE.SRGBColorSpace;
    cartel = pieza(new THREE.PlaneGeometry(.62, .2325), brilla('#fff', { map: mapa, transparent: true }), -1.82, 2.62, -1.66);
    g.add(cartel);
  },
  cuadro({ pulso, t }) {
    paneles.forEach((p, i) => { p.scale.y = .86 + .14 * Math.abs(Math.sin(pulso * Math.PI / 2 + i * .5)); });
    if (cartel) cartel.material.opacity = t % 1.2 < .8 ? 1 : .35;
  },
};
