// La playa al atardecer, con palmeras que mueve el viento. Versión simple: falta hacerla linda.
import * as THREE from 'three';
import { mate, brilla, pieza, cielo } from './piezas.js';

const COPAS = [];

function palmera(x, z, e) {
  const g = new THREE.Group(), tronco = mate('#a9794f'), hoja = mate('#2f8f5b', { side: THREE.DoubleSide });
  for (let k = 0; k < 6; k++) g.add(pieza(new THREE.CylinderGeometry(.085 - k * .006, .095 - k * .006, .42, 10), tronco, Math.sin(k * .3) * .18, .2 + k * .38));
  const copa = new THREE.Group();
  copa.position.set(Math.sin(1.5) * .18, 2.3, 0);
  for (let k = 0; k < 8; k++) {
    const h = pieza(new THREE.ConeGeometry(.17, 1.1, 5), hoja), brazo = new THREE.Group();
    h.scale.z = .22; h.position.set(.5, 0, 0); h.rotation.z = -Math.PI / 2;
    brazo.add(h); brazo.rotation.set(0, k / 8 * Math.PI * 2, -.42, 'YXZ');
    copa.add(brazo);
  }
  COPAS.push(copa);
  g.add(copa);
  g.position.set(x, -.5, z);
  g.scale.setScalar(e);
  return g;
}

export const playa = {
  id: 'playa', nombre: 'La playa',
  cielo: '#f08a6a', niebla: [10, 30], suelo: '#f0d3a0', tarima: '#b8744a', luz: '#ffe2b8', nieve: false,
  armar(g, { focos }) {
    COPAS.length = 0;
    g.add(cielo(['#3b3b8f', '#8a4f9e', '#f07f76', '#ffc27a', '#ffc27a']));
    g.add(pieza(new THREE.CircleGeometry(1.5, 48), brilla('#fff0b8', { fog: false }), -4.2, 2.2, -13.5));
    const mar = pieza(new THREE.PlaneGeometry(40, 7), mate('#2f7fb0', { roughness: .25 }), 0, -.46, -9);
    mar.rotation.x = -Math.PI / 2;
    g.add(mar, palmera(-3.1, -1.6, 1), palmera(3.2, -1.5, 1.1), palmera(-4.7, -3, 1.35), palmera(4.8, -3.1, 1.25));
    for (const s of [-1, 1]) focos(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector3(s * (1.6 + t * 2.2), 2.75 - t * .9 - Math.sin(t * Math.PI) * .3, -1.8); }), .045);
  },
  cuadro({ t }) { COPAS.forEach((c, i) => { c.rotation.z = Math.sin(t * 1.7 + i) * .07 - .09; c.rotation.x = Math.sin(t * 2.3 + i * 2) * .05; }); },
};
