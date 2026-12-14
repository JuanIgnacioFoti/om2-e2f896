// Nochebuena en el pueblo: el final de la gira. Casitas nevadas con las ventanas prendidas y humo en las chimeneas,
// guirnaldas cruzando la calle, un árbol gigante con su estrella, la luna con un trineo que pasa, un muñeco de nieve
// y, en la fila 1, el cartel «AGUANTEN LAS SUPLENTES». Cuando deliran: fuegos sobre el pueblo y el árbol enloquece.
import * as THREE from 'three';
import { mate, brilla, pieza, cielo, aplanar, arbolNevado, letrero, puntitos, titilar, sorteo } from './piezas.js';

let v = null;
const COLORES = ['#ffd27a', '#ff4d4d', '#4dff9a', '#fff4d6', '#ffb347'];
const NIEVE = '#f1f5ff';

/** Techo a dos aguas (un prisma). */
const prisma = (r, largo) => new THREE.CylinderGeometry(r, r, largo, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);

function casa(x, z, e, pared, techo, { ry = -x * .08, guirnalda = false, focos } = {}) {
  const g = new THREE.Group(), blanco = mate(NIEVE, { roughness: .9 }), madera = mate('#5a3426');
  g.add(pieza(new THREE.BoxGeometry(1.25, 1.2, 1.25), mate(pared), 0, .6));
  const t = pieza(prisma(.95, 1.45), mate(techo), 0, 1.38); t.scale.y = .62; g.add(t);
  const n = pieza(prisma(.97, 1.5), blanco, 0, 1.47); n.scale.set(1, .45, .92); g.add(n);
  // Chimenea con nieve arriba; el humo sale de la marca «humo».
  g.add(pieza(new THREE.BoxGeometry(.2, .55, .2), mate('#8a4a3c'), .38, 1.75, -.15), pieza(new THREE.BoxGeometry(.25, .07, .25), blanco, .38, 2.04, -.15));
  const humo = new THREE.Object3D(); humo.position.set(.38, 2.1, -.15); humo.userData.humo = true; g.add(humo);
  // Ventanas (las prendidas se juntan después en una sola malla) con su marco en cruz.
  for (const [a, b] of [[-.32, .74], [.32, .74], [-.32, .28]]) {
    const w = new THREE.Object3D(); w.position.set(a, b, .627); w.userData.ventana = true; g.add(w);
    g.add(pieza(new THREE.BoxGeometry(.3, .02, .02), madera, a, b, .64), pieza(new THREE.BoxGeometry(.02, .32, .02), madera, a, b, .64), pieza(new THREE.BoxGeometry(.34, .04, .06), blanco, a, b - .17, .65));
  }
  g.add(pieza(new THREE.BoxGeometry(.3, .52, .03), mate('#7c3030'), .3, .26, .63), pieza(new THREE.TorusGeometry(.07, .025, 6, 14), mate('#2f7a4a'), .3, .38, .66), pieza(new THREE.SphereGeometry(.025, 6, 4), mate('#d8323c'), .3, .31, .68));
  g.position.set(x, -.5, z);
  g.rotation.y = ry;
  g.scale.setScalar(e);
  if (guirnalda && focos) {
    g.updateMatrixWorld(true);
    focos(Array.from({ length: 9 }, (_, i) => g.localToWorld(new THREE.Vector3(-.68 + i * .17, 1.08 - Math.sin(i / 8 * Math.PI) * .05, .68))), .03);
  }
  return g;
}

function iglesia(x, z, e) {
  const g = new THREE.Group(), pared = mate('#e9dcc6'), techo = mate('#6b2f3a'), blanco = mate(NIEVE);
  g.add(pieza(new THREE.BoxGeometry(1.6, 1.6, 2.2), pared, 0, .8), pieza(new THREE.BoxGeometry(.8, 2.8, .8), pared, 0, 1.4, 1.1));
  const t = pieza(prisma(1.15, 2.3), techo, 0, 1.85); t.rotation.y = Math.PI / 2; t.scale.y = .7; g.add(t);
  const cupula = pieza(new THREE.ConeGeometry(.6, 1.2, 4), blanco, 0, 3.4, 1.1); cupula.rotation.y = Math.PI / 4; g.add(cupula);
  g.add(pieza(new THREE.BoxGeometry(.04, .35, .04), mate('#d9b44a'), 0, 4.15, 1.1), pieza(new THREE.BoxGeometry(.2, .04, .04), mate('#d9b44a'), 0, 4.2, 1.1));
  const w = new THREE.Object3D(); w.position.set(0, 2.25, 1.51); w.userData.ventana = 'grande'; g.add(w);
  const p = new THREE.Object3D(); p.position.set(0, .55, 1.51); p.userData.ventana = 'puerta'; g.add(p);
  g.position.set(x, -.5, z);
  g.rotation.y = -x * .07;
  g.scale.setScalar(e);
  return g;
}

/** El árbol gigante. Mide 6,3 de alto (con escala 1). Devuelve el grupo, la estrella y su brillo. */
function arbolGigante(liviano, punto) {
  const g = new THREE.Group(), verde = mate('#1d6b47', { flatShading: true }), oscuro = mate('#175a3b', { flatShading: true }), blanco = mate(NIEVE);
  g.add(pieza(new THREE.CylinderGeometry(.22, .3, .8, 10), mate('#5a3426'), 0, .4));
  const pisos = 7, adornos = [], r = sorteo(9);
  for (let k = 0; k < pisos; k++) {
    const rad = 2.05 - k * .27, y = .75 + k * .72;
    g.add(pieza(new THREE.ConeGeometry(rad, 1.35, 18), k % 2 ? oscuro : verde, 0, y + .55), pieza(new THREE.ConeGeometry(rad * .55, .5, 18), blanco, 0, y + 1.0));
    for (let j = 0; j < (liviano ? 6 : 10) - Math.floor(k / 2); j++) {
      const a = r.entre(0, Math.PI * 2), h = r.entre(0, .7), rr = rad * (1 - h / 1.35) * .98;
      adornos.push([Math.sin(a) * rr, y + .05 + h * .9, Math.cos(a) * rr]);
    }
  }
  const tonos = ['#d8323c', '#ffd23f', '#3d6df2', '#e9ecef', '#ff7ad9'];
  adornos.forEach(([x, y, z], i) => g.add(pieza(new THREE.SphereGeometry(.1, 10, 8), mate(tonos[i % 5], { roughness: .25, metalness: .5 }), x, y, z)));
  // La estrella (con su brillo), arriba de todo.
  const forma = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, rr = i % 2 ? .19 : .45; forma[i ? 'lineTo' : 'moveTo'](Math.sin(a) * rr, Math.cos(a) * rr); }
  const estrella = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: .1, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1 }).translate(0, 0, -.05), brilla('#ffe27a', { fog: false }));
  estrella.position.y = 6.3;
  estrella.userData.vivo = true;
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: '#ffd27a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  brillo.position.y = 6.3; brillo.scale.setScalar(3);
  g.add(estrella, brillo);
  aplanar(g);
  return { g, estrella, brillo };
}

function munecoDeNieve(x, z) {
  const g = new THREE.Group(), blanco = mate('#f7f9ff', { roughness: .95 }), negro = mate('#1b1b22');
  g.add(pieza(new THREE.SphereGeometry(.42, 16, 12), blanco, 0, .3), pieza(new THREE.SphereGeometry(.3, 16, 12), blanco, 0, .88), pieza(new THREE.TorusGeometry(.2, .06, 8, 16).rotateX(Math.PI / 2), mate('#d8323c'), 0, 1.1));
  const cabeza = new THREE.Group();
  cabeza.position.y = 1.32; cabeza.userData.vivo = true;
  cabeza.add(pieza(new THREE.SphereGeometry(.22, 16, 12), blanco), pieza(new THREE.ConeGeometry(.04, .22, 8).rotateX(Math.PI / 2), mate('#ff8a2a'), 0, 0, .3),
    pieza(new THREE.SphereGeometry(.03, 6, 4), negro, -.08, .07, .19), pieza(new THREE.SphereGeometry(.03, 6, 4), negro, .08, .07, .19),
    pieza(new THREE.CylinderGeometry(.2, .2, .03, 16), negro, 0, .17), pieza(new THREE.CylinderGeometry(.13, .14, .25, 16), negro, 0, .3), pieza(new THREE.CylinderGeometry(.145, .145, .05, 16), mate('#d8323c'), 0, .21));
  for (let k = 0; k < 5; k++) cabeza.add(pieza(new THREE.SphereGeometry(.018, 6, 4), negro, (k - 2) * .045, -.08 - Math.cos((k - 2) * .5) * .03 + .03, .2));
  const brazo = new THREE.Group();
  brazo.position.set(.25, .95, 0); brazo.userData.vivo = true;
  brazo.add(pieza(new THREE.CylinderGeometry(.015, .02, .55, 5).translate(0, .27, 0), mate('#5a3426')));
  brazo.rotation.z = -.9;
  g.add(cabeza, brazo, pieza(new THREE.CylinderGeometry(.015, .02, .5, 5), mate('#5a3426'), -.38, .95, 0));
  g.children.at(-1).rotation.z = -1.1;
  for (let k = 0; k < 3; k++) g.add(pieza(new THREE.SphereGeometry(.035, 6, 4), negro, 0, .7 + k * .14, .29 - Math.abs(k - 1) * .01));
  g.position.set(x, -.5, z);
  g.rotation.y = -.5;
  return { g, cabeza, brazo };
}

function farol(x, z, focos) {
  const g = new THREE.Group(), hierro = mate('#22252e', { roughness: .4, metalness: .6 });
  g.add(pieza(new THREE.CylinderGeometry(.04, .06, 2.2, 8), hierro, 0, 1.1), pieza(new THREE.BoxGeometry(.2, .26, .2), hierro, 0, 2.3), pieza(new THREE.ConeGeometry(.18, .14, 4), hierro, 0, 2.5), pieza(new THREE.BoxGeometry(.16, .2, .16), brilla('#ffe0a0'), 0, 2.3));
  g.children.at(-2).rotation.y = Math.PI / 4;
  g.position.set(x, -.5, z);
  focos([new THREE.Vector3(x, 1.8, z + .1)], .05, ['#ffd9a0']);
  return g;
}

/** Trineo con renos, en silueta (pasa por adelante de la luna). */
function trineo(punto) {
  const g = new THREE.Group(), s = mate('#141634', { roughness: 1 });
  g.add(pieza(new THREE.BoxGeometry(.5, .18, .2), s, 0, 0), pieza(new THREE.BoxGeometry(.18, .26, .2), s, -.2, .1), pieza(new THREE.BoxGeometry(.65, .02, .04), s, .02, -.13), pieza(new THREE.SphereGeometry(.11, 10, 8), s, -.05, .2), pieza(new THREE.SphereGeometry(.07, 8, 6), s, -.05, .35), pieza(new THREE.SphereGeometry(.12, 8, 6), s, .15, .16));
  for (let k = 0; k < 4; k++) {
    const x = .6 + k * .32, y = .06 + k * .02;
    g.add(pieza(new THREE.CapsuleGeometry(.05, .16, 2, 6).rotateZ(Math.PI / 2), s, x, y), pieza(new THREE.SphereGeometry(.04, 6, 4), s, x + .13, y + .07), pieza(new THREE.BoxGeometry(.012, .1, .012), s, x - .04, y - .09), pieza(new THREE.BoxGeometry(.012, .1, .012), s, x + .05, y - .09), pieza(new THREE.BoxGeometry(.01, .07, .01), s, x + .12, y + .13));
  }
  g.add(pieza(new THREE.BoxGeometry(1.2, .01, .01), s, .9, .1));
  const nariz = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: '#ff3b3b', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  nariz.position.set(1.71 + .02, .13, .05); nariz.scale.setScalar(.22);
  g.add(nariz);
  g.traverse((o) => { if (o.material) o.material.fog = false; });
  return g;
}

export const nochebuena = {
  id: 'nochebuena', nombre: 'Nochebuena',
  cielo: '#141a4a', niebla: [9, 26, '#1d2358'], suelo: '#dfe7ff', tarima: '#9b2f3f', nieve: true,
  colores: COLORES, pantalla: ['#9b2f3f', '#1f6b4f'], marco: '#2a1420',
  luces: { frente: '#ffe2c0', fuerza: 14, relleno: '#b8c8ff', fuerzaRelleno: .95, costados: ['#ff4d6d', '#3ddc84'], fuerzaCostados: 24, haces: ['#ffd27a', '#ffffff', '#ff8a8a', '#a8ffcf'], hacesFuerza: .7, ambiente: .38, exposicion: 1.02 },
  fuegos: { tipo: 'cielo', z: -11 },
  camara: { vaiven: .24, ritmo: .8 },
  publico: {
    ropa: ['#b23a48', '#2f5d8a', '#3f7a5a', '#e9c46a', '#6c4a8a', '#d9d4c7', '#264653', '#8a5a3a'], brazos: 'ropa',
    peinados: { corto: 3, largo: 3, rodete: 1, pelado: 1, afro: 1 }, cabeza: { lana: 5, gorro: 2, orejeras: 2, nada: 1 },
    colorCabeza: ['#d8323c', '#2a9d8f', '#f4a261', '#e9ecef', '#5b4a9a', '#ffd23f', '#1f6b4f'],
    extras: { bufanda: .8 }, colorExtras: { bufanda: ['#d8323c', '#ffffff', '#2a9d8f', '#ffd23f', '#f28482', '#5b4a9a'] },
    mano: { cual: 'bengala', cuanto: .45 }, festejo: 'salta', semilla: 24,
  },

  armar(g, { focos, liviano, punto }) {
    const q = new THREE.Group();
    // Cielo, estrellas, luna.
    g.add(cielo(['#070a24', '#101646', '#232a6e', '#4a3f8f', '#7a5aa8', '#7a5aa8'], { alto: 22, y: 5.5 }));
    const r = sorteo(4), pe = [];
    for (let i = 0; i < (liviano ? 90 : 200); i++) pe.push(r.entre(-16, 16), r.entre(2, 12), -13.6);
    const estrellas = puntitos(pe, ['#fff6d8', '#ffffff', '#cfe0ff'], { tam: .2, punto });
    g.add(estrellas);
    const luna = new THREE.Group();
    luna.add(pieza(new THREE.CircleGeometry(.85, 40), brilla('#fff6dc', { fog: false })), pieza(new THREE.CircleGeometry(.16, 16), brilla('#efe4c4', { fog: false }), .25, .2, .01), pieza(new THREE.CircleGeometry(.1, 16), brilla('#efe4c4', { fog: false }), -.3, -.15, .01));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: '#bfc8ff', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.scale.setScalar(5);
    luna.add(halo);
    g.add(luna);
    const sl = trineo(punto);
    sl.visible = false;
    g.add(sl);
    // Estrellas fugaces.
    const fugaz = pieza(new THREE.PlaneGeometry(1.2, .025).translate(-.6, 0, 0), brilla('#ffffff', { transparent: true, opacity: 0, depthWrite: false, fog: false }), 0, 0, -13);
    g.add(fugaz);
    // Lomas nevadas atrás.
    for (const [x, z, e] of [[-7, -9, 3], [0, -10, 4], [7, -9, 3.2], [-3.5, -8, 2], [4, -8, 2.2]]) { const l = pieza(new THREE.SphereGeometry(1, 18, 10), mate('#c9d4f2'), x, -1.2, z); l.scale.set(e, .9, 1.4); q.add(l); }
    // El pueblo: casas de adelante (con guirnaldas) y de atrás.
    q.add(casa(3.4, -2.6, 1.15, '#4f7fb5', '#8a2f3a', { guirnalda: true, focos }), casa(5.4, -3.8, 1.3, '#6fa277', '#3a3f6b', { guirnalda: !liviano, focos }), casa(-5.6, -4.6, 1.3, '#d9a24a', '#8a2f3a'));
    for (const [x, z, p, t] of [[-2.6, -6.8, '#c2594f', '#2e3b6b'], [2.4, -6.9, '#e0b85a', '#7a2f3a'], [-7.6, -6.6, '#7aa0c8', '#5a2a3a'], [8, -6.4, '#c2594f', '#2e3b6b'], [0, -8.4, '#9fb37a', '#6b2f3a']]) q.add(casa(x, z, 1.2, p, t, { ry: (x > 0 ? -1 : 1) * .25 }));
    q.add(iglesia(6.2, -8.5, 1.05));
    for (const [x, z, e] of [[-2.4, -1.9, .7], [2.3, -1.9, .72], [4.6, -1.4, .75], [-6, -2.2, 1.1], [6.6, -2.6, 1.1], [-1.3, -5.6, .9], [1.4, -5.8, .85]]) q.add(arbolNevado(x, z, e));
    // Guirnaldas que cruzan la calle: de la pantalla a las casas.
    for (const [a, b, n, cuelga] of [[[-1.6, 2.86, -1.8], [-3.2, 3.0, -3.1], 9, .35], [[1.6, 2.86, -1.8], [3.15, 1.55, -2.0], 9, .3], [[-4.2, 2.5, -3.4], [-2.0, 3.3, -5.6], 9, .4], [[2.0, 3.2, -5.4], [4.6, 1.8, -3.4], 9, .4]]) {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      focos(Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return A.clone().lerp(B, t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * cuelga, 0)); }), .042);
    }
    q.add(farol(-2.05, -.6, focos), farol(2.15, -.7, focos));
    const mn = munecoDeNieve(2.95, .55);
    q.add(mn.g);
    // Montoncitos de nieve.
    for (const [x, z, e] of [[-2.8, .9, .5], [3.6, 1.4, .45], [-3.6, -.4, .6], [2.6, -1.3, .4], [-1.2, -2.6, .5]]) { const m = pieza(new THREE.SphereGeometry(1, 12, 8), mate(NIEVE), x, -.5, z); m.scale.set(e, e * .35, e * .7); q.add(m); }
    // Ventanas prendidas y chimeneas: se buscan las marcas antes de aplanar.
    q.updateMatrixWorld(true);
    const marcas = [], humos = [];
    q.traverse((o) => { if (o.userData.ventana) marcas.push(o); if (o.userData.humo) humos.push(o.getWorldPosition(new THREE.Vector3())); });
    const ventanas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), brilla('#ffffff'), marcas.length), m4 = new THREE.Matrix4(), calidez = [];
    marcas.forEach((o, i) => {
      const [w, h] = o.userData.ventana === 'grande' ? [.4, .5] : o.userData.ventana === 'puerta' ? [.42, .7] : [.26, .3];
      ventanas.setMatrixAt(i, m4.copy(o.matrixWorld).multiply(new THREE.Matrix4().makeScale(w, h, 1)));
      calidez.push(new THREE.Color(r() < .2 ? '#ffb86b' : r() < .5 ? '#ffd27a' : '#ffe6a8'));
      ventanas.setColorAt(i, calidez[i]);
      o.removeFromParent();
    });
    aplanar(q);
    g.add(q, ventanas);
    // Humo de las chimeneas: bocanadas que suben, se corren con la brisa y se deshacen.
    const porChimenea = liviano ? 5 : 8, humo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: punto, color: '#c9d0e8', transparent: true, opacity: .5, depthWrite: false }), humos.length * porChimenea);
    humo.frustumCulled = false;
    g.add(humo);
    // El árbol gigante.
    const arbol = arbolGigante(liviano, punto);
    const espiral = [];
    for (let i = 0; i < (liviano ? 50 : 90); i++) { const k = i / (liviano ? 50 : 90), a = k * Math.PI * 2 * 5.5, rad = (2.05 - k * 1.85) * 1.02; espiral.push(new THREE.Vector3(Math.sin(a) * rad, .9 + k * 5, Math.cos(a) * rad)); }
    const luces = focos(espiral, .055, ['#ffd27a', '#ff4d4d', '#ffffff', '#4dff9a', '#ffd27a']);
    arbol.g.add(luces.focos, luces.brillo);
    g.add(arbol.g);
    // El cartel de la fila 1.
    const cartel = new THREE.Group(), palo = mate('#8a5a3a');
    cartel.add(pieza(new THREE.PlaneGeometry(1.05, .34), brilla('#ffffff', { map: letrero(['AGUANTEN LAS', 'SUPLENTES ♥'], { fondo: '#fffaf0', tinta: '#c8233a', borde: '#1f6b4f', ancho: 512, alto: 168, redondeo: 20 }), transparent: true })),
      pieza(new THREE.CylinderGeometry(.012, .012, .6, 5), palo, -.42, -.42, -.01), pieza(new THREE.CylinderGeometry(.012, .012, .6, 5), palo, .42, -.42, -.01));
    g.add(cartel);
    v = { estrellas, luna, sl, fugaz, ventanas, calidez, humo, humos, porChimenea, arbol, cartel, mn, acostada: null, trineoT: -1, proximoTrineo: 6, fugazT: -1, proximaFugaz: 3 };
  },

  cuadro({ t, dt, pulso, animo, beat, aspecto }) {
    if (!v) return;
    const loco = Math.max(0, (animo - .6) / .4), triste = Math.max(0, (.35 - animo) / .35), o = new THREE.Object3D(), k = new THREE.Color();
    // Acomodar el árbol, la luna y el cartel según cómo esté la pantalla.
    const acostada = aspecto > 1.1;
    if (acostada !== v.acostada) {
      v.acostada = acostada;
      if (acostada) { v.arbol.g.position.set(-3.35, -.5, -2.7); v.arbol.g.scale.setScalar(.5); v.luna.position.set(5.6, 4.7, -13.2); }
      else { v.arbol.g.position.set(0, -.5, -10.5); v.arbol.g.scale.setScalar(.85); v.luna.position.set(2.1, 5.95, -13.2); }
      v.luna.scale.setScalar(acostada ? 1 : .7);
      v.cartel.scale.setScalar(acostada ? 1 : .8);
      [v.cartelX, v.cartelY] = acostada ? [-1.3, .7] : [0, .64];
    }
    v.cartel.position.set(v.cartelX + Math.sin(t * 1.3) * .03, v.cartelY + beat * .05 * (.4 + loco), 2.52);
    v.cartel.rotation.z = Math.sin(t * 1.7) * .05;
    titilar(v.estrellas, t, 1.5, .5);
    // El árbol: la estrella gira y late; con la gente a full, gira más y brilla más.
    const a = v.arbol;
    a.estrella.rotation.y = t * (.6 + 2.4 * loco);
    a.estrella.scale.setScalar(1 + beat * .12 * (.3 + loco));
    a.brillo.material.opacity = .55 + .35 * loco + beat * .1;
    a.brillo.scale.setScalar(2.6 + 1.6 * loco + beat * .4);
    // Ventanas: tibias, algunas titilan (tele prendida); cuando deliran, se prenden todas fuerte con el ritmo.
    v.calidez.forEach((c, i) => {
      const tele = i % 7 === 3 ? .75 + .25 * Math.sin(t * 13 + i) * Math.sin(t * 3.1 + i) : 1;
      v.ventanas.setColorAt(i, k.copy(c).multiplyScalar(tele * (.8 + .35 * loco * (i % 2 ? beat : 1 - beat))));
    });
    v.ventanas.instanceColor.needsUpdate = true;
    // Humo.
    let j = 0;
    v.humos.forEach((p, ci) => {
      for (let n = 0; n < v.porChimenea; n++) {
        const f = ((t * .18 + n / v.porChimenea + ci * .37) % 1);
        o.position.set(p.x + f * .6 + Math.sin(t + n + ci) * .05 * f, p.y + f * 1.3, p.z);
        o.rotation.set(0, 0, n + t * .2);
        o.scale.setScalar((.18 + f * .55) * Math.sin(Math.min(1, f * 1.4) * Math.PI * .5) * (1 - f * .9) * 1.6);
        o.updateMatrix();
        v.humo.setMatrixAt(j++, o.matrix);
      }
    });
    v.humo.instanceMatrix.needsUpdate = true;
    // El trineo cruza por adelante de la luna cada tanto (más seguido cuando la gente delira).
    v.proximoTrineo -= dt * (1 + loco);
    if (v.trineoT < 0 && v.proximoTrineo < 0) { v.trineoT = 0; v.sl.visible = true; }
    if (v.trineoT >= 0) {
      v.trineoT += dt / 9;
      const L = v.luna.position, c = v.trineoT;
      v.sl.position.set(L.x - 7 + c * 14, L.y - .9 + c * 1.6 + Math.sin(c * 12) * .1, L.z + .3);
      v.sl.rotation.z = .12 + Math.cos(c * 12) * .06;
      if (c > 1) { v.trineoT = -1; v.sl.visible = false; v.proximoTrineo = 14; }
    }
    // Estrellas fugaces.
    v.proximaFugaz -= dt * (1 + loco * 2);
    if (v.fugazT < 0 && v.proximaFugaz < 0) { v.fugazT = 0; v.fugaz.position.set((acostada ? 2 : -1) + (t % 4) - 2, acostada ? 6.5 : 7.5, -13); }
    if (v.fugazT >= 0) {
      v.fugazT += dt / .9;
      v.fugaz.position.x -= dt * 7; v.fugaz.position.y -= dt * 3.2;
      v.fugaz.rotation.z = Math.atan2(3.2, 7);
      v.fugaz.material.opacity = Math.sin(Math.min(1, v.fugazT) * Math.PI);
      if (v.fugazT > 1) { v.fugazT = -1; v.proximaFugaz = 5 + (t % 4); }
    }
    // El muñeco de nieve saluda; si abuchean, mira para otro lado silbando.
    v.mn.brazo.rotation.z = -.9 - Math.max(0, Math.sin(t * 6)) * .7 * Math.max(.2, loco);
    v.mn.cabeza.rotation.y += ((triste > .2 ? 1.3 : Math.sin(t * .7) * .3) - v.mn.cabeza.rotation.y) * Math.min(1, dt * 3);
    v.mn.cabeza.rotation.z = Math.sin(pulso * Math.PI) * .08 * loco;
  },
};
