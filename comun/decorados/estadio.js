// El estadio de noche: arbolitos nevados y guirnaldas.
import * as THREE from 'three';
import { arbolNevado } from './piezas.js';

export const estadio = {
  id: 'estadio', nombre: 'El estadio',
  cielo: '#1a1436', niebla: [7, 17], suelo: '#9fb0e6', tarima: '#4a3a86', luz: '#ffe6cc', nieve: true,
  armar(g, { focos }) {
    for (const [x, z, e] of [[-3.1, -1.5, 1], [3.1, -1.5, 1.08], [-4.5, -2.9, 1.5], [4.6, -2.9, 1.4], [-2.6, -3.4, 1.3], [2.6, -3.5, 1.35]]) g.add(arbolNevado(x, z, e));
    for (const s of [-1, 1]) focos(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector3(s * (1.6 + t * 3), 2.75 + t * .2 - Math.sin(t * Math.PI) * .42, -1.8); }), .045);
  },
};
