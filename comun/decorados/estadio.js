// El estadio de noche: cancha, tribunas llenas que rodean el escenario (con las luces de los celulares), torres de luz,
// parlantes colgados, arbolitos nevados y guirnaldas. Cuando deliran, la tribuna hace la ola y prende todos los celulares.
import * as THREE from 'three';
import { mate, brilla, pieza, aplanar, arbolNevado, puntitos, titilar, sorteo } from './piezas.js';

let v = null;
const CENTRO_Z = -1;                       // las tribunas rodean este punto
const ARCO = [Math.PI - 1.45, 2.9];        // desde dónde y cuánto abarcan (por atrás y a los costados)
const R0 = 7.6, R1 = 12.6, ALTO = 5.2;     // radio abajo, radio arriba y alto de la tribuna

/** Tribuna: un cono abierto por dentro, a franjas (cada franja, un escalón). */
function tribuna(franjas) {
  const g = new THREE.CylinderGeometry(R1, R0, ALTO, 72, franjas, true, ...ARCO).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3);
  const a = new THREE.Color('#2b2a5e'), b = new THREE.Color('#3a2f73'), borde = new THREE.Color('#5b4aa0');
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, k = Math.floor((y / ALTO + .5) * franjas), col = k % 4 === 3 ? borde : k % 2 ? a : b;
    for (let j = 0; j < 3; j++) col.toArray(c, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Un punto sobre la tribuna: u = altura (0 abajo, 1 arriba), a = ángulo. */
const enTribuna = (u, a, mas = 0) => [Math.sin(a) * (R0 + (R1 - R0) * u), -.5 + ALTO * u + .12 + mas, CENTRO_Z + Math.cos(a) * (R0 + (R1 - R0) * u)];

export const estadio = {
  id: 'estadio', nombre: 'El estadio',
  cielo: '#120f2e', niebla: [10, 34, '#1a1436'], suelo: '#2d5a43', sueloRugoso: .9, tarima: '#4a3a86', luz: '#ffe6cc', nieve: true,
  pantalla: ['#7a2a7e', '#2b3f9a'],
  luces: { fuerzaCostados: 32, hacesFuerza: 1.15 },
  fuegos: { tipo: 'cielo', z: -12 },
  publico: {
    ropa: ['#6c3fb5', '#d4a52a', '#1f1f2a', '#ff5fa8', '#2f5d8a', '#e9e2d0', '#a8483f'], brazos: 'ropa',
    peinados: { corto: 3, largo: 4, rodete: 1, pelado: 1, afro: 1 }, cabeza: { gorro: 3, lana: 1, nada: 2 },
    colorCabeza: ['#d8323c', '#d8323c', '#6c3fb5', '#d4a52a'],
    extras: { bufanda: .25 }, colorExtras: { bufanda: ['#d4a52a', '#6c3fb5', '#ffffff'] },
    mano: { cual: 'celu', cuanto: .55 }, festejo: 'salta', semilla: 7,
  },

  armar(g, { focos, liviano, punto }) {
    const q = new THREE.Group(), r = sorteo(17);
    // Cielo con estrellas y un resplandor arriba del estadio.
    const pe = [];
    for (let i = 0; i < 120; i++) pe.push(r.entre(-18, 18), r.entre(5, 13), -14);
    const estrellas = puntitos(pe, ['#ffffff', '#cfe0ff'], { tam: .18, punto });
    g.add(estrellas);
    // Cancha a franjas, con la línea del medio.
    for (let k = -6; k <= 6; k++) q.add(pieza(new THREE.PlaneGeometry(1.2, 24).rotateX(-Math.PI / 2), mate(k % 2 ? '#2f5f46' : '#28513c', { roughness: .95 }), k * 1.2, -.495, -2));
    q.add(pieza(new THREE.RingGeometry(3.4, 3.5, 48).rotateX(-Math.PI / 2), mate('#dfe7ff'), 0, -.49, -1), pieza(new THREE.PlaneGeometry(.1, 24).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), mate('#dfe7ff'), 0, -.49, -5.5));
    // Tribunas, techo y su borde con luces.
    const t = pieza(tribuna(liviano ? 10 : 14), mate('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: .9 }), 0, -.5 + ALTO / 2, CENTRO_Z);
    q.add(t, pieza(new THREE.CylinderGeometry(R0 - .02, R0 - .02, .7, 72, 1, true, ...ARCO), mate('#1d1a40', { side: THREE.DoubleSide }), 0, -.15, CENTRO_Z));
    q.add(pieza(new THREE.CylinderGeometry(R1 + .3, R1, 1.1, 72, 1, true, ...ARCO), mate('#15122e', { side: THREE.DoubleSide }), 0, ALTO - .5 + .55, CENTRO_Z));
    const bordeLuces = [];
    for (let i = 0; i < (liviano ? 28 : 48); i++) bordeLuces.push(new THREE.Vector3(...enTribuna(1, ARCO[0] + ARCO[1] * (i + .5) / (liviano ? 28 : 48), .95)));
    focos(bordeLuces, .07, ['#ffffff', '#ffe8b0']);
    // Torres de iluminación en las esquinas.
    for (const s of [-1, 1]) {
      const x = s * 7.4, z = -7.2;
      q.add(pieza(new THREE.CylinderGeometry(.08, .12, 5, 8), mate('#3a3a52', { metalness: .6, roughness: .4 }), x, 1.7, z), pieza(new THREE.BoxGeometry(1.5, .9, .15), mate('#2a2a3c'), x, 4.25, z));
      const panel = [];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) panel.push(new THREE.Vector3(x - .54 + i * .36, 4.05 + j * .38, z + .1));
      focos(panel, .09, ['#ffffff']);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: '#dfe8ff', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      halo.position.set(x, 4.25, z + .3); halo.scale.setScalar(4.2);
      g.add(halo);
    }
    // Parlantes colgados a los costados de la pantalla y torres de truss.
    const negro = mate('#18181f', { roughness: .5 }), metal = mate('#8a8f9c', { roughness: .35, metalness: .7 });
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) { const p = pieza(new THREE.BoxGeometry(.42, .2, .34), negro, s * 1.95, 2.95 - k * .22, -1.6); p.rotation.x = k * .05; q.add(p); }
      q.add(pieza(new THREE.CylinderGeometry(.008, .008, 1.2, 4), metal, s * 1.95, 3.6, -1.6));
      for (const dx of [-.12, .12]) for (const dz of [-.12, .12]) q.add(pieza(new THREE.BoxGeometry(.03, 3.3, .03), metal, s * 2.6 + dx, 1.15, -1.3 + dz));
      for (let k = 0; k < 9; k++) { const d = pieza(new THREE.BoxGeometry(.02, .34, .02), metal, s * 2.6, -.3 + k * .37, -1.18); d.rotation.z = k % 2 ? .7 : -.7; q.add(d); }
    }
    // Arbolitos nevados.
    for (const [x, z, e] of [[-3.1, -1.5, 1], [3.1, -1.5, 1.08], [-4.5, -2.9, 1.5], [4.6, -2.9, 1.4]]) q.add(arbolNevado(x, z, e));
    for (const s of [-1, 1]) focos(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector3(s * (1.6 + t * 3), 2.75 + t * .2 - Math.sin(t * Math.PI) * .42, -1.8); }), .045);
    aplanar(q);
    g.add(q);
    // La gente de la tribuna (puntitos de colores) y sus celulares.
    const n = liviano ? 520 : 1300, gente = [], celus = [], angulos = [], ce = [];
    for (let i = 0; i < n; i++) {
      const u = (Math.floor(r() * (liviano ? 10 : 14)) + .5) / (liviano ? 10 : 14), a = ARCO[0] + r() * ARCO[1];
      gente.push(...enTribuna(u, a));
      angulos.push(a);
      if (i % 3 === 0) { celus.push(...enTribuna(u, a, .2)); ce.push(a); }
    }
    const masa = puntitos(gente, ['#8a5a9a', '#d4a52a', '#5a7ab8', '#c86a8a', '#e0e0f0', '#6a4a8a', '#3a3a5a'], { tam: .34, punto, aditivo: false });
    masa.material.fog = true;
    const luces = puntitos(celus, ['#ffffff', '#dfeaff', '#fff2c8'], { tam: .3, punto });
    g.add(masa, luces);
    v = { estrellas, masa, base: masa.geometry.attributes.position.array.slice(), angulos, luces, baseLuces: luces.geometry.attributes.position.array.slice(), ce, ola: 0 };
  },

  cuadro({ t, dt, animo, beat }) {
    if (!v) return;
    const loco = Math.max(0, (animo - .6) / .4), triste = Math.max(0, (.35 - animo) / .35);
    titilar(v.estrellas, t, 1.2, .5);
    // Celulares: con ánimo alto se prenden todos; si abuchean, la mitad los guarda.
    titilar(v.luces, t, 2.5, .55 - .35 * loco, .25 + .9 * animo * (1 - triste * .6));
    // La ola: pasa por la tribuna cuando deliran.
    v.ola += ((loco > .4 ? 1 : 0) - v.ola) * Math.min(1, dt * 1.5);
    const frente = (t * 1.3) % (Math.PI * 2 + 2) - 1, salto = beat * .05 * loco;
    const mover = (pts, base, angulos) => {
      const p = pts.geometry.attributes.position.array;
      for (let i = 0; i < angulos.length; i++) {
        const d = angulos[i] - (ARCO[0] + frente / (Math.PI * 2) * ARCO[1] * 1.2), ola = Math.exp(-d * d * 30) * .35 * v.ola;
        p[i * 3 + 1] = base[i * 3 + 1] + ola + salto * ((i % 3) / 2);
      }
      pts.geometry.attributes.position.needsUpdate = true;
    };
    if (v.ola > .01 || loco > 0) { mover(v.masa, v.base, v.angulos); mover(v.luces, v.baseLuces, v.ce); }
  },
};
