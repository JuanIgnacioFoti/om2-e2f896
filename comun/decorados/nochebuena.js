// Nochebuena en el barrio: casitas con las ventanas prendidas, arbolitos y estrellas. Versión simple: falta hacerla linda.
import * as THREE from 'three';
import { mate, brilla, pieza, cielo, arbolNevado } from './piezas.js';

function casa(x, z, e, pared) {
  const g = new THREE.Group(), techo = pieza(new THREE.ConeGeometry(1.02, .7, 4), mate('#e9eefc'), 0, 1.5);
  techo.rotation.y = Math.PI / 4;
  g.add(pieza(new THREE.BoxGeometry(1.25, 1.2, 1.25), mate(pared), 0, .6), techo, pieza(new THREE.BoxGeometry(.18, .5, .18), mate('#8a4a3c'), .34, 1.62, .1));
  for (const [a, b] of [[-.3, .78], [.3, .78], [-.3, .3]]) g.add(pieza(new THREE.PlaneGeometry(.26, .28), brilla('#ffd27a'), a, b, .63));
  g.add(pieza(new THREE.PlaneGeometry(.28, .5), mate('#7c3030'), .3, .25, .63));
  g.position.set(x, -.5, z);
  g.rotation.y = -x * .1;
  g.scale.setScalar(e);
  return g;
}

export const nochebuena = {
  id: 'nochebuena', nombre: 'Nochebuena',
  cielo: '#141a4a', niebla: [8, 24], suelo: '#dfe7ff', tarima: '#9b2f3f', luz: '#ffdcb0', nieve: true,
  armar(g, { focos, liviano }) {
    g.add(cielo(['#0a0d2e', '#141a4a', '#343a86', '#6d5aa8', '#6d5aa8']));
    const n = liviano ? 70 : 160, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * 30, 2 + Math.random() * 9, -13.6], i * 3);
    g.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.PointsMaterial({ color: '#fff6d8', size: .07, fog: false })));
    g.add(casa(-3.3, -2.4, 1.15, '#c2594f'), casa(3.4, -2.5, 1.2, '#4f7fb5'), casa(-5.4, -3.6, 1.3, '#d9a24a'), casa(5.5, -3.8, 1.35, '#6fa277'), arbolNevado(-2.2, -1.9, .8), arbolNevado(2.25, -2, .85));
    for (const s of [-1, 1]) focos(Array.from({ length: 11 }, (_, i) => { const t = i / 10; return new THREE.Vector3(s * (1.6 + t * 3), 2.8 + t * .1 - Math.sin(t * Math.PI) * .5, -1.8); }), .045);
  },
};
