// Piezas que comparten los decorados.
import * as THREE from 'three';

export const mate = (color, mas = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...mas });
export const brilla = (color, mas = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...mas });

export function pieza(geometria, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometria, material);
  m.position.set(x, y, z);
  return m;
}

/** Fondo con degradé, bien atrás. colores: de arriba a abajo. */
export function cielo(colores) {
  const n = colores.length - 1, g = new THREE.PlaneGeometry(44, 18, 1, n), c = new Float32Array((n + 1) * 6);
  colores.forEach((x, i) => { const k = new THREE.Color(x); for (const j of [0, 1]) k.toArray(c, (i * 2 + j) * 3); });
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return pieza(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, toneMapped: false }), 0, 4.5, -14);
}

export function arbolNevado(x, z, e) {
  const g = new THREE.Group(), verde = mate('#1f6b4f', { roughness: .8 }), blanco = mate('#f1f5ff', { roughness: .9 });
  for (let k = 0; k < 4; k++) {
    const r = .62 - k * .13, y = .48 + k * .36;
    g.add(pieza(new THREE.ConeGeometry(r, .62, 20), verde, 0, y), pieza(new THREE.ConeGeometry(r * .62, .40, 20), blanco, 0, y + .125));
  }
  g.add(pieza(new THREE.OctahedronGeometry(.10), brilla('#ffd766'), 0, 1.98));
  g.position.set(x, -.5, z);
  g.scale.setScalar(e);
  return g;
}
