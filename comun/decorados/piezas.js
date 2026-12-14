// Piezas que comparten los decorados.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const mate = (color, mas = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...mas });
export const brilla = (color, mas = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...mas });

export function pieza(geometria, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometria, material);
  m.position.set(x, y, z);
  return m;
}

/** Números al azar que salen siempre iguales (para que cada lugar quede igual cada vez que se arma). */
export function sorteo(semilla = 1) {
  let s = semilla >>> 0 || 1;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.entre = (a, b) => a + f() * (b - a);
  f.uno = (lista) => lista[Math.floor(f() * lista.length)];
  return f;
}

/** Fondo con degradé, bien atrás. colores: de arriba a abajo. */
export function cielo(colores, { ancho = 44, alto = 18, y = 4.5, z = -14 } = {}) {
  const n = colores.length - 1, g = new THREE.PlaneGeometry(ancho, alto, 1, n), c = new Float32Array((n + 1) * 6);
  colores.forEach((x, i) => { const k = new THREE.Color(x); for (const j of [0, 1]) k.toArray(c, (i * 2 + j) * 3); });
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return pieza(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, toneMapped: false }), 0, y, z);
}

/** Pinta una geometría a gajos (sombrillas, carpas): cada gajo alrededor del eje Y con el color que sigue. */
export function gajos(geometria, colores, cuantos = colores.length * 2) {
  const g = geometria.index ? geometria.toNonIndexed() : geometria, p = g.attributes.position, c = new Float32Array(p.count * 3), k = colores.map((x) => new THREE.Color(x));
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const a = (Math.atan2(z, x) / (Math.PI * 2) + 1) % 1, col = k[Math.floor(a * cuantos) % k.length];
    for (let j = 0; j < 3; j++) col.toArray(c, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Junta muchas geometrías (con su posición, giro y tamaño) en una sola. Para las partes del público y cosas así. */
export function juntar(...partes) {
  const geos = partes.map(([g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1]) => {
    const h = (g.index ? g.toNonIndexed() : g.clone());
    for (const k of Object.keys(h.attributes)) if (k !== 'position' && k !== 'normal') h.deleteAttribute(k);
    const e = typeof s === 'number' ? [s, s, s] : s;
    return h.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...e)));
  });
  return mergeGeometries(geos);
}

/**
 * Junta todo lo quieto de un grupo en una malla por tipo de material: muchas piezas, pocas llamadas a la placa (clave en el celu).
 * Lo que tenga textura, sea transparente o esté marcado con userData.vivo (porque se mueve) queda como está.
 * El grupo tiene que estar sin mover (posición 0, sin giro) cuando se aplana.
 */
export function aplanar(grupo) {
  grupo.updateMatrixWorld(true);
  const base = grupo.matrixWorld.clone().invert(), lotes = new Map(), sacar = [], m4 = new THREE.Matrix4();
  const recorrer = (o) => {
    if (o.userData.vivo) return;
    if (o.isMesh && !o.isInstancedMesh && !o.material.map && !o.material.transparent && !Array.isArray(o.material)) {
      const m = o.material, clave = [m.type, m.roughness, m.metalness, m.side, m.fog, m.toneMapped, m.flatShading, m.emissive?.getHex(), m.emissiveIntensity].join('|');
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.color) {
        const c = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < c.length; i += 3) m.color.toArray(c, i);
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      g.applyMatrix4(m4.multiplyMatrices(base, o.matrixWorld));
      if (!lotes.has(clave)) lotes.set(clave, { m, geos: [] });
      lotes.get(clave).geos.push(g);
      sacar.push(o);
    }
    for (const h of o.children) recorrer(h);
  };
  recorrer(grupo);
  for (const o of sacar) { o.removeFromParent(); o.geometry.dispose(); }
  for (const { m, geos } of lotes.values()) {
    const material = m.clone();
    material.vertexColors = true;
    material.color.set('#ffffff');
    grupo.add(new THREE.Mesh(mergeGeometries(geos), material));
  }
  // Los grupos que quedaron vacíos se van.
  const vacios = [];
  grupo.traverse((o) => { if (o !== grupo && o.type === 'Group' && !o.children.length) vacios.push(o); });
  vacios.forEach((o) => o.removeFromParent());
  return grupo;
}

/** Un cartel escrito (textura de canvas). renglones: texto; o: { fondo, tinta, ancho, alto, borde, letra, redondeo }. */
export function letrero(renglones, { fondo = '#ffffff', tinta = '#1b1b2b', ancho = 512, alto = 192, borde = null, letra = 700, redondeo = 24, sombra = null } = {}) {
  const c = Object.assign(document.createElement('canvas'), { width: ancho, height: alto }), x = c.getContext('2d');
  if (fondo) { x.fillStyle = fondo; x.beginPath(); x.roundRect(4, 4, ancho - 8, alto - 8, redondeo); x.fill(); }
  if (borde) { x.strokeStyle = borde; x.lineWidth = 10; x.beginPath(); x.roundRect(9, 9, ancho - 18, alto - 18, redondeo - 4); x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const lista = [renglones].flat(), alto1 = (alto - 30) / lista.length;
  lista.forEach((r, i) => {
    let t = Math.floor(alto1 * .82);
    do { x.font = `${letra} ${t}px Fredoka, sans-serif`; t -= 2; } while (x.measureText(r).width > ancho - 48 && t > 10);
    if (sombra) { x.fillStyle = sombra; x.fillText(r, ancho / 2 + 4, 15 + alto1 * (i + .5) + 5); }
    x.fillStyle = tinta; x.fillText(r, ancho / 2, 15 + alto1 * (i + .5) + 2);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function arbolNevado(x, z, e) {
  const g = new THREE.Group(), verde = mate('#1f6b4f', { roughness: .8 }), blanco = mate('#f1f5ff', { roughness: .9 });
  for (let k = 0; k < 4; k++) {
    const r = .62 - k * .13, y = .48 + k * .36;
    g.add(pieza(new THREE.ConeGeometry(r, .62, 14), verde, 0, y), pieza(new THREE.ConeGeometry(r * .62, .40, 14), blanco, 0, y + .125));
  }
  g.add(pieza(new THREE.OctahedronGeometry(.10), brilla('#ffd766'), 0, 1.98));
  g.position.set(x, -.5, z);
  g.scale.setScalar(e);
  return g;
}

/** Puntos que titilan (estrellas, luces de celulares lejos). Devuelve los Points; se animan con titilar(points, t). */
export function puntitos(posiciones, colores, { tam = .08, punto = null, aditivo = true } = {}) {
  const n = posiciones.length / 3, c = new Float32Array(n * 3), k = new THREE.Color();
  for (let i = 0; i < n; i++) k.set(colores[i % colores.length]).toArray(c, i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posiciones), 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: tam, map: punto, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false }));
  p.userData.base = c.slice();
  p.userData.fase = Float32Array.from({ length: n }, (_, i) => (i * 2.399) % (Math.PI * 2));
  p.frustumCulled = false;
  return p;
}

/** Hace titilar unos puntitos. fuerza: cuánto bajan (0 = nada, 1 = se apagan). */
export function titilar(p, t, velocidad = 2, fuerza = .6, brillo = 1) {
  const c = p.geometry.attributes.color, b = p.userData.base, f = p.userData.fase;
  for (let i = 0; i < f.length; i++) {
    const k = brillo * (1 - fuerza * (.5 + .5 * Math.sin(t * velocidad * (.6 + (i % 5) * .2) + f[i])));
    c.array[i * 3] = b[i * 3] * k; c.array[i * 3 + 1] = b[i * 3 + 1] * k; c.array[i * 3 + 2] = b[i * 3 + 2] * k;
  }
  c.needsUpdate = true;
}
