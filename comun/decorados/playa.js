// La playa al atardecer, con mucho viento: palmeras que se doblan, olas, sombrillas, gaviotas, un guardavidas
// y cosas que se vuela el viento («ya se voló el gazebo»). Cuando deliran, olas grandes y fuegos sobre el mar.
import * as THREE from 'three';
import { mate, brilla, pieza, cielo, aplanar, gajos, juntar, sorteo, puntitos, titilar } from './piezas.js';

let v = null;          // lo que se mueve (se arma de nuevo cada vez que se pone la playa)

/** Viento: de 0,3 a 1,2, con ráfagas. Sopla hacia la derecha (+x). */
const viento = (t) => .75 + Math.sin(t * .9) * .32 + Math.sin(t * 2.3) * .13;
const COLORES = ['#ff6b6b', '#ffd23f', '#4dd4ac', '#5fb8ff', '#ff8fd6'];

function hoja(largo = 1.15, ancho = .3) {
  const g = new THREE.PlaneGeometry(largo, ancho, 7, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + largo / 2, y = p.getY(i), k = x / largo, w = y * (1 - k * .85) * Math.min(1, k / .08);
    p.setXYZ(i, x, -k * k * .55 + Math.abs(w) * .3, w);
  }
  g.computeVertexNormals();
  return g;
}

function palmera(x, z, e, inclina) {
  const g = new THREE.Group(), tronco = mate('#a9794f', { flatShading: true }), anillo = mate('#8a5d3a', { flatShading: true });
  let px = 0;
  for (let k = 0; k < 8; k++) {
    const y = .15 + k * .3, nx = inclina * (k / 8) ** 2 * .9;
    const c = pieza(new THREE.CylinderGeometry(.075 - k * .004, .09 - k * .004, .32, 8), k % 2 ? anillo : tronco, nx, y);
    c.rotation.z = -inclina * (k / 8) * .22;
    g.add(c);
    px = nx;
  }
  const copa = new THREE.Group();
  copa.userData.vivo = true;
  copa.position.set(px + inclina * .08, 2.48, 0);
  const frondas = [];
  for (let k = 0; k < 9; k++) frondas.push([hoja(1.05 + (k % 3) * .12), 0, 0, 0, 0, k / 9 * Math.PI * 2 + .3, .18 + (k % 2) * .12]);
  copa.add(new THREE.Mesh(juntar(...frondas), mate('#2f9a5b', { side: THREE.DoubleSide, flatShading: true })));
  copa.add(new THREE.Mesh(juntar([new THREE.SphereGeometry(.08, 8, 6), .07, -.08, 0], [new THREE.SphereGeometry(.08, 8, 6), -.05, -.09, .06], [new THREE.SphereGeometry(.08, 8, 6), -.02, -.1, -.07]), mate('#6b4426')));
  g.add(copa);
  g.position.set(x, -.5, z);
  g.scale.setScalar(e);
  return { g, copa, fase: x };
}

function sombrilla(colores) {
  const g = new THREE.Group();
  const tela = new THREE.Mesh(gajos(new THREE.ConeGeometry(.78, .3, 12, 1, true), colores, 12), mate('#fff', { vertexColors: true, side: THREE.DoubleSide, roughness: .7 }));
  tela.position.y = 1.32;
  g.add(tela, pieza(new THREE.CylinderGeometry(.022, .022, 1.4, 6), mate('#f4f1ea'), 0, .7), pieza(new THREE.SphereGeometry(.04, 8, 6), mate('#f4f1ea'), 0, 1.48));
  return g;
}

function reposera(color) {
  const g = new THREE.Group(), palo = mate('#f2efe6');
  const tela = pieza(new THREE.BoxGeometry(.42, .02, .9), mate(color), 0, .25, 0);
  tela.rotation.x = -.35;
  g.add(tela);
  for (const s of [-1, 1]) g.add(pieza(new THREE.BoxGeometry(.03, .03, .95), palo, s * .21, .22, 0), pieza(new THREE.BoxGeometry(.03, .3, .03), palo, s * .21, .1, .35), pieza(new THREE.BoxGeometry(.03, .5, .03), palo, s * .21, .2, -.38));
  return g;
}

function gazebo() {
  const g = new THREE.Group(), blanco = mate('#ffffff'), rojo = mate('#e84a5f');
  const techo = new THREE.Mesh(gajos(new THREE.ConeGeometry(.75, .35, 4, 1), ['#ffffff', '#e84a5f'], 4), mate('#fff', { vertexColors: true, flatShading: true }));
  techo.rotation.y = Math.PI / 4;
  techo.position.y = .75;
  g.add(techo);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(pieza(new THREE.CylinderGeometry(.02, .02, .7, 5), a * b > 0 ? blanco : rojo, a * .5, .25, b * .5));
  return g;
}

function flamenco() {
  const rosa = mate('#ff7eb6', { roughness: .35 }), g = new THREE.Group();
  const cuerpo = pieza(new THREE.SphereGeometry(.34, 16, 12), rosa, 0, .18, 0);
  cuerpo.scale.set(1.35, .7, .9);
  const cuello = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(.3, .3, 0), new THREE.Vector3(.48, .62, 0), new THREE.Vector3(.36, .92, 0), new THREE.Vector3(.5, 1.02, 0)]), 16, .065, 8), rosa);
  const cabeza = new THREE.Group();
  cabeza.position.set(.5, 1.02, 0);
  cabeza.userData.vivo = true;
  cabeza.add(pieza(new THREE.SphereGeometry(.12, 12, 10), rosa), pieza(new THREE.ConeGeometry(.05, .17, 8).rotateZ(-Math.PI / 2 - .5), mate('#2b2b33'), .13, -.06, 0), pieza(new THREE.SphereGeometry(.025, 8, 6), mate('#111'), .05, .04, .1), pieza(new THREE.SphereGeometry(.025, 8, 6), mate('#111'), .05, .04, -.1));
  g.add(cuerpo, cuello, cabeza, pieza(new THREE.TorusGeometry(.4, .1, 8, 18).rotateX(Math.PI / 2), mate('#ffd23f', { roughness: .35 }), 0, .02, 0));
  return { g, cabeza };
}

function guardavidas(x, z) {
  const g = new THREE.Group(), madera = mate('#e9d6b0', { flatShading: true }), rojo = mate('#e0473b');
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(pieza(new THREE.CylinderGeometry(.04, .05, 1.3, 6), madera, a * .45, .65, b * .4));
  g.add(pieza(new THREE.BoxGeometry(1.1, .08, 1), madera, 0, 1.3, 0), pieza(new THREE.BoxGeometry(.9, .6, .8), mate('#ffffff'), 0, 1.64, 0));
  const techo = pieza(new THREE.ConeGeometry(.82, .35, 4), rojo, 0, 2.12, 0);
  techo.rotation.y = Math.PI / 4;
  g.add(techo, pieza(new THREE.BoxGeometry(.5, .3, .02), mate('#ffd23f'), 0, 1.68, .41));
  for (let k = 0; k < 5; k++) g.add(pieza(new THREE.BoxGeometry(.4, .03, .05), madera, 0, .2 + k * .24, .55));
  // El guardavidas, mirando el show (y no el mar).
  g.add(pieza(new THREE.CapsuleGeometry(.12, .2, 3, 8), mate('#e0473b'), .25, 1.5, .5), pieza(new THREE.SphereGeometry(.11, 10, 8), mate('#c98e66'), .25, 1.78, .5), pieza(new THREE.CylinderGeometry(.14, .14, .02, 12), mate('#ffd23f'), .25, 1.86, .5));
  const palo = pieza(new THREE.CylinderGeometry(.018, .018, 1.1, 5), mate('#f2f2f2'), -.5, 2.3, .2);
  const bandera = new THREE.Mesh(new THREE.PlaneGeometry(.5, .32, 8, 1).translate(.25, 0, 0), mate('#e8343a', { side: THREE.DoubleSide }));
  bandera.position.set(-.5, 2.7, .2);
  bandera.userData.vivo = true;
  bandera.userData.base = bandera.geometry.attributes.position.array.slice();
  g.add(palo, bandera);
  g.position.set(x, -.5, z);
  g.rotation.y = .35;
  return { g, bandera };
}

function castillo(x, z) {
  const g = new THREE.Group(), arena = mate('#e2bd7f', { flatShading: true });
  g.add(pieza(new THREE.CylinderGeometry(.42, .5, .22, 10), arena, 0, .11, 0), pieza(new THREE.BoxGeometry(.38, .26, .3), arena, 0, .35, 0));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(pieza(new THREE.CylinderGeometry(.08, .09, .36, 8), arena, a * .22, .36, b * .18), pieza(new THREE.ConeGeometry(.1, .14, 8), arena, a * .22, .6, b * .18));
  g.add(pieza(new THREE.CylinderGeometry(.006, .006, .25, 4), mate('#ffffff'), .22, .78, .18), pieza(new THREE.PlaneGeometry(.12, .07).translate(.06, 0, 0), mate('#ff5d8f', { side: THREE.DoubleSide }), .22, .86, .18));
  g.position.set(x, -.5, z);
  return g;
}

function velero(x, z) {
  const g = new THREE.Group();
  g.add(pieza(new THREE.BoxGeometry(.9, .14, .26), mate('#7a3b2e'), 0, 0, 0));
  const vela = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, .85)]);
  g.add(pieza(new THREE.ShapeGeometry(vela), mate('#fff3e8', { side: THREE.DoubleSide }), -.1, .1, 0), pieza(new THREE.CylinderGeometry(.012, .012, .95, 4), mate('#3a2a22'), -.1, .52, 0));
  g.position.set(x, -.38, z);
  g.userData.vivo = true;
  return g;
}

/** Las gaviotas: cuerpos y alas en InstancedMesh (tres llamadas para todas). */
function gaviotas(n) {
  const blanco = mate('#f7f4ef'), cuerpo = new THREE.InstancedMesh(juntar([new THREE.SphereGeometry(.07, 10, 8), 0, 0, 0, 0, 0, 0, [1, .7, 2.4]], [new THREE.SphereGeometry(.05, 8, 6), 0, .04, -.15], [new THREE.ConeGeometry(.018, .07, 6).rotateX(-Math.PI / 2), 0, .035, -.22]), blanco, n);
  const ala = new THREE.Shape([new THREE.Vector2(0, -.06), new THREE.Vector2(.36, -.02), new THREE.Vector2(.42, .05), new THREE.Vector2(0, .07)]);
  const geoAla = new THREE.ShapeGeometry(ala).rotateX(-Math.PI / 2);
  const alas = new THREE.InstancedMesh(geoAla, mate('#e9e6e0', { side: THREE.DoubleSide }), n * 2);
  const r = sorteo(11), datos = Array.from({ length: n }, () => ({ cx: r.entre(-4.5, 4.5), cy: r.entre(3.1, 4.4), cz: r.entre(-7, -3.5), rad: r.entre(.8, 2.2), vel: r.entre(.25, .5) * (r() < .5 ? -1 : 1), f: r.entre(0, 6) }));
  cuerpo.frustumCulled = alas.frustumCulled = false;
  return { cuerpo, alas, datos };
}

export const playa = {
  id: 'playa', nombre: 'La playa',
  cielo: '#f39a72', niebla: [10, 30, '#f3a27a'], suelo: '#f0d3a0', tarima: '#b8744a', nieve: false, aire: 'viento',
  colores: COLORES, pantalla: ['#ff7a59', '#7a3b8f'], marco: '#5a2d4a',
  luces: { frente: '#ffe6c7', fuerza: 14.5, relleno: '#ffb48a', fuerzaRelleno: 1.1, costados: ['#ff7a59', '#ffc14d'], fuerzaCostados: 26, haces: ['#ffd9a0', '#ff9a7a'], hacesFuerza: .45, ambiente: .5, exposicion: 1.05 },
  fuegos: { tipo: 'cielo', z: -10 },
  camara: { vaiven: .34, ritmo: 1.25 },
  publico: {
    ropa: ['#ff6b6b', '#ffd23f', '#3ec1d3', '#ff8fd6', '#7bd389', '#ffffff', '#f7a072', '#6c8cff'], brazos: 'piel',
    peinados: { corto: 3, largo: 3, rodete: 1, pelado: 1, afro: 1 }, cabeza: { sombrero: 3, gorra: 2, nada: 3 },
    colorCabeza: ['#f2d79b', '#e9c46a', '#ffffff', '#ff6b6b', '#4dabf7', '#f4a6c6'],
    extras: { lentes: .7, flotador: .3 }, colorExtras: { flotador: ['#ff5d8f', '#ffd23f', '#4dd4ac', '#5fb8ff', '#ff9f43'], lentes: ['#141418', '#3a1f5c', '#d63d3d', '#ffffff'] },
    mano: { cual: 'vara', cuanto: .2 }, festejo: 'salta', semilla: 21,
  },

  armar(g, { focos, liviano, punto }) {
    const q = new THREE.Group();
    // Cielo de atardecer, sol que se mete en el mar y su reflejo.
    g.add(cielo(['#2e2c7a', '#6b3f97', '#c2508f', '#f07f76', '#ffb27a', '#ffd79a']));
    const sol = pieza(new THREE.CircleGeometry(1.45, 48), brilla('#fff0b0', { fog: false }), -3.4, -.46, -13.95);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, color: '#ffb36b', transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.position.set(-3.4, -.2, -13.9); halo.scale.setScalar(7);
    g.add(sol, halo);
    // Nubecitas rosadas.
    for (const [x, y, e] of [[-6, 4.6, 1.3], [3.5, 5.6, 1], [6.5, 3.2, 1.2], [-1.5, 6.4, .9]]) {
      const n = new THREE.Mesh(juntar([new THREE.SphereGeometry(.5, 10, 8), 0, 0, 0, 0, 0, 0, [1.8, .5, .5]], [new THREE.SphereGeometry(.4, 10, 8), .5, .15, 0, 0, 0, 0, [1.4, .55, .5]], [new THREE.SphereGeometry(.35, 10, 8), -.6, .05, 0, 0, 0, 0, [1.4, .5, .5]]), brilla('#ffc0b0', { fog: false }));
      n.position.set(x, y, -13.5); n.scale.setScalar(e);
      g.add(n);
    }
    // El mar: una malla que se mueve, más clara cerca de la orilla.
    const mar = new THREE.PlaneGeometry(44, 9.6, liviano ? 30 : 48, 12).rotateX(-Math.PI / 2), pm = mar.attributes.position, cm = new Float32Array(pm.count * 3);
    const hondo = new THREE.Color('#2b4c8f'), orilla = new THREE.Color('#3fb7c4'), k = new THREE.Color();
    for (let i = 0; i < pm.count; i++) k.copy(hondo).lerp(orilla, (pm.getZ(i) + 4.8) / 9.6).toArray(cm, i * 3);
    mar.setAttribute('color', new THREE.BufferAttribute(cm, 3));
    const agua = pieza(mar, mate('#ffffff', { vertexColors: true, roughness: .22, metalness: .1, flatShading: true }), 0, -.46, -9.1);
    agua.userData.vivo = true;
    g.add(agua);
    // Reflejo del sol: puntitos que brillan sobre el agua.
    const pr = [], r = sorteo(5);
    for (let i = 0; i < (liviano ? 40 : 80); i++) { const u = r(); pr.push(-3.4 + (1 - u) * 0 + u * 1.6 + r.entre(-.25, .25) * (1 - u * .5), -.4, -13.6 + u * 8.4); }
    const reflejo = puntitos(pr, ['#ffe7a8', '#ffc46b'], { tam: .14, punto });
    g.add(reflejo);
    // Espuma: tiras blancas que llegan a la orilla.
    const espumas = [0, 1, 2].map((i) => { const m = pieza(new THREE.PlaneGeometry(30, .16).rotateX(-Math.PI / 2), brilla('#ffffff', { transparent: true, opacity: .6, depthWrite: false }), 0, -.43, -5); m.userData.fase = i / 3; g.add(m); return m; });
    q.add(pieza(new THREE.PlaneGeometry(40, .9).rotateX(-Math.PI / 2), mate('#d9b47e'), 0, -.495, -4.1));     // arena mojada
    // Palmeras con guirnaldas y banderines.
    const palmeras = [palmera(-3.25, -1.45, 1.05, -.6), palmera(3.3, -1.35, 1.1, .5), palmera(-4.9, -3.2, 1.35, -.8), palmera(5.05, -3.3, 1.3, .9)];
    if (!liviano) palmeras.push(palmera(-6.6, -5.2, 1.6, -.5), palmera(7, -5.4, 1.55, .7));
    for (const p of palmeras) q.add(p.g);
    const tiras = [];
    for (const s of [-1, 1]) {
      const a = new THREE.Vector3(s * 3.05, 2.05, -1.45), b = new THREE.Vector3(s * 1.6, 2.86, -1.78);
      tiras.push(focos(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return a.clone().lerp(b, t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * .32, 0)); }), .042));
      const c = new THREE.Vector3(s * 3.4, 2.2, -1.4), d = new THREE.Vector3(s * 5.1, 2.6, -3.2);
      tiras.push(focos(Array.from({ length: 8 }, (_, i) => { const t = i / 7; return c.clone().lerp(d, t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * .38, 0)); }), .04));
    }
    // Banderines que flamean entre la palmera de adelante y la de atrás.
    const nb = 2 * 11, banderines = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-.07, 0), new THREE.Vector2(.07, 0), new THREE.Vector2(0, -.17)])), mate('#ffffff', { side: THREE.DoubleSide }), nb);
    const puestos = [];
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) {
      const t = (i + .5) / 11, p = new THREE.Vector3(s * 3.2, 1.75, -1.35).lerp(new THREE.Vector3(s * 4.75, 2.35, -3.15), t);
      p.y -= Math.sin(t * Math.PI) * .25;
      puestos.push(p);
      banderines.setColorAt(puestos.length - 1, new THREE.Color(COLORES[(i + (s > 0 ? 2 : 0)) % 5]));
    }
    banderines.frustumCulled = false;
    g.add(banderines);
    // Sombrillas y reposeras en la arena, a los costados.
    const sombrillas = [];
    for (const [x, z, cols, e] of [[-2.85, .2, ['#ff6b6b', '#ffffff'], 1], [2.95, .35, ['#4dabf7', '#ffffff'], 1.05], [-4.3, -1.1, ['#ffd23f', '#ff8fd6'], 1.1], [4.4, -.9, ['#4dd4ac', '#ffffff'], 1.1], [-3.7, 1.6, ['#ff9f43', '#6c5ce7'], .95], [3.8, 1.7, ['#ff5d8f', '#ffd23f'], .95]]) {
      const s = sombrilla(cols);
      s.position.set(x, -.5, z); s.scale.setScalar(e);
      s.userData.vivo = true;
      s.userData.fase = x * 1.3;
      g.add(s);
      sombrillas.push(s);
    }
    for (const [x, z, ry, c] of [[-2.5, .9, .5, '#3ec1d3'], [3.4, 1.1, -.6, '#ff6b6b'], [-4.6, -.2, .2, '#ffd23f']]) { const re = reposera(c); re.position.set(x, -.5, z); re.rotation.y = ry; q.add(re); }
    q.add(castillo(-2.45, 1.75));
    const torre = guardavidas(-5.6, -3.9);
    q.add(torre.g);
    // Lomas de arena atrás para que no termine en una línea.
    for (const [x, z, e] of [[-6, -4.2, 1.8], [6.5, -4.4, 2], [0, -4.6, 2.6], [-3, -4.4, 1.3], [3.2, -4.5, 1.4]]) { const l = pieza(new THREE.SphereGeometry(1, 16, 8), mate('#ecc98f'), x, -.92, z); l.scale.set(e, .5, .6); q.add(l); }
    // En el mar: un flamenco inflable y un velero.
    const fl = flamenco();
    fl.g.position.set(3.4, -.46, -6.6); fl.g.scale.setScalar(.75); fl.g.rotation.y = -.6;
    fl.g.userData.vivo = true;
    const barco = velero(5.6, -12);
    g.add(fl.g, barco);
    aplanar(q);
    g.add(q);
    // Gaviotas volando y una posada arriba de la pantalla.
    const gv = gaviotas(liviano ? 5 : 8);
    g.add(gv.cuerpo, gv.alas);
    const posada = new THREE.Group(), cabeza = new THREE.Group(), pico = pieza(new THREE.ConeGeometry(.018, .07, 6).rotateX(Math.PI / 2), mate('#ffb020'), 0, -.01, .07);
    cabeza.add(pieza(new THREE.SphereGeometry(.05, 10, 8), mate('#f7f4ef')), pico, pieza(new THREE.SphereGeometry(.011, 6, 4), mate('#111'), .035, .012, .025), pieza(new THREE.SphereGeometry(.011, 6, 4), mate('#111'), -.035, .012, .025));
    cabeza.position.set(0, .12, .06);
    posada.add(pieza(new THREE.SphereGeometry(.075, 10, 8).scale(1, .85, 1.5), mate('#f7f4ef')), pieza(new THREE.BoxGeometry(.13, .03, .15), mate('#9aa3ad'), 0, .04, -.02), cabeza,
      pieza(new THREE.CylinderGeometry(.008, .008, .08, 4), mate('#ffb020'), -.025, -.08, 0), pieza(new THREE.CylinderGeometry(.008, .008, .08, 4), mate('#ffb020'), .025, -.08, 0));
    posada.position.set(.95, 2.99, -1.75);
    g.add(posada);
    // Líneas de viento que cruzan.
    const nl = liviano ? 5 : 9, lineas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, .014), brilla('#ffffff', { transparent: true, opacity: .5, depthWrite: false }), nl);
    lineas.frustumCulled = false;
    const datosLineas = Array.from({ length: nl }, (_, i) => ({ x: r.entre(-6, 6), y: r.entre(.2, 3.6), z: r.entre(-3.5, 1), vel: r.entre(4, 7), largo: r.entre(.5, 1.2), f: i }));
    g.add(lineas);
    // Cosas que se vuela el viento: un gazebo, una reposera, una sombrilla.
    const voladores = [gazebo(), reposera('#ff8fd6'), sombrilla(['#6c5ce7', '#ffd23f'])].map((o) => { o.visible = false; o.userData.vivo = true; g.add(o); return o; });
    // Pelota de playa que rebota sobre el público cuando están contentos.
    const pelotas = [-1, 1].map((s) => { const p = new THREE.Mesh(gajos(new THREE.SphereGeometry(.15, 16, 12), ['#ff5d5d', '#ffffff', '#3d9df2', '#ffd23f'], 8), mate('#fff', { vertexColors: true, roughness: .4 })); p.userData.s = s; g.add(p); return p; });
    v = { agua, base: mar.attributes.position.array.slice(), espumas, reflejo, palmeras, tiras, banderines, puestos, sombrillas, bandera: torre.bandera, fl, barco, gv, posada, cabeza, pico, lineas, datosLineas, voladores, pelotas, volando: -1, proximo: 4, risa: 0 };
  },

  cuadro({ t, dt, animo, beat, pulso }) {
    if (!v) return;
    const w = viento(t), o = new THREE.Object3D(), loco = Math.max(0, (animo - .6) / .4), triste = Math.max(0, (.35 - animo) / .35);
    // Olas: más grandes cuando deliran.
    const alto = .035 + .1 * loco, p = v.agua.geometry.attributes.position.array, b = v.base;
    for (let i = 0; i < p.length; i += 3) {
      const x = b[i], z = b[i + 2], cerca = Math.max(0, Math.min(1, (z + 4.8) / 9.6));
      p[i + 1] = (Math.sin(z * 2.1 + t * 2.2 + Math.sin(x * .3) * .8) * (.5 + cerca) + Math.sin(x * 1.3 - t * 1.4) * .35) * alto;
    }
    v.agua.geometry.attributes.position.needsUpdate = true;
    v.espumas.forEach((e) => {
      const c = (t * .22 * (1 + loco * .6) + e.userData.fase) % 1;
      e.position.z = -6.4 + c * 2.15 + loco * .2;
      e.scale.set(1, 1, 1 + c * 2);
      e.material.opacity = Math.sin(c * Math.PI) * (.55 + .3 * loco);
    });
    titilar(v.reflejo, t, 3, .8);
    // Palmeras: se doblan hacia donde sopla, con ráfagas.
    for (const { copa, fase } of v.palmeras) {
      copa.rotation.z = -.12 * w - Math.sin(t * 3.1 + fase) * .07 * w;
      copa.rotation.x = Math.sin(t * 2.4 + fase * 2) * .06 * w;
      copa.scale.set(1 + Math.sin(t * 5 + fase) * .04 * w, 1 - .1 * w + Math.sin(t * 6.3 + fase) * .05, 1);
    }
    v.tiras.forEach((tira, i) => { const d = Math.sin(t * 2.6 + i) * .04 * w; tira.focos.position.set(d * .6, d * .3, d); tira.brillo.position.copy(tira.focos.position); });
    v.puestos.forEach((q, i) => {
      o.position.copy(q); o.rotation.set(Math.sin(t * 9 + i * .7) * .6 * w - .5 * w, 0, Math.sin(t * 7 + i) * .15); o.scale.setScalar(1); o.updateMatrix();
      v.banderines.setMatrixAt(i, o.matrix);
    });
    v.banderines.instanceMatrix.needsUpdate = true;
    for (const s of v.sombrillas) { s.rotation.z = -.08 * w + Math.sin(t * 4.2 + s.userData.fase) * .05 * w; s.rotation.x = Math.sin(t * 3.3 + s.userData.fase) * .04 * w; }
    // La bandera roja del guardavidas.
    const pb = v.bandera.geometry.attributes.position.array, bb = v.bandera.userData.base;
    for (let i = 0; i < pb.length; i += 3) pb[i + 2] = bb[i + 2] + Math.sin(bb[i] * 12 - t * 11) * bb[i] * .25 * w;
    v.bandera.geometry.attributes.position.needsUpdate = true;
    // Flamenco y velero se mecen; cuando abuchean, el flamenco da vuelta la cabeza, ofendido.
    v.fl.g.position.y = -.46 + Math.sin(t * 2.2) * (.03 + .05 * loco);
    v.fl.g.rotation.z = Math.sin(t * 1.7) * (.06 + .08 * loco);
    v.fl.cabeza.rotation.y += ((triste > .1 ? Math.PI * .9 : Math.sin(t * .8) * .4) - v.fl.cabeza.rotation.y) * Math.min(1, dt * 3);
    v.barco.rotation.z = Math.sin(t * 1.3) * .08; v.barco.position.x = 5.6 + Math.sin(t * .05) * 1.5;
    // Gaviotas.
    const { cuerpo, alas, datos } = v.gv;
    datos.forEach((d, i) => {
      const a = t * d.vel * (1 + loco * .6) + d.f, x = d.cx + Math.cos(a) * d.rad + Math.sin(t * .1 + d.f) * 1.5, y = d.cy + Math.sin(a * 2) * .2, z = d.cz + Math.sin(a) * d.rad * .5;
      const rumbo = Math.atan2(-Math.sin(a) * d.vel, Math.cos(a) * d.vel * .5) + Math.PI, aleteo = Math.sin(t * 9 + d.f) > -.2 ? Math.sin(t * 12 + d.f) * .6 : .1;
      o.position.set(x, y, z); o.rotation.set(0, rumbo, Math.sin(a) * .3); o.scale.setScalar(1); o.updateMatrix();
      cuerpo.setMatrixAt(i, o.matrix);
      for (const s of [-1, 1]) {
        o.rotation.set(0, rumbo, s * aleteo + Math.sin(a) * .3); o.scale.set(s, 1, 1); o.updateMatrix();
        alas.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), o.matrix);
      }
    });
    cuerpo.instanceMatrix.needsUpdate = alas.instanceMatrix.needsUpdate = true;
    // La gaviota de la pantalla mira para todos lados. Si abuchean, se mata de risa.
    v.risa += ((triste > .05 ? 1 : 0) - v.risa) * Math.min(1, dt * 4);
    v.cabeza.rotation.y = Math.sin(t * .9) * .8 * (1 - v.risa) + (Math.floor(t * 1.3) % 3 === 0 ? .4 : 0) * (1 - v.risa);
    v.cabeza.rotation.x = -v.risa * (.4 + Math.abs(Math.sin(t * 14)) * .35);
    v.pico.scale.y = 1 + v.risa * Math.abs(Math.sin(t * 14)) * 2.2;
    v.posada.position.y = 2.99 + Math.abs(Math.sin(t * 14)) * .02 * v.risa + beat * .01;
    // Viento que se ve.
    v.datosLineas.forEach((d, i) => {
      d.x += d.vel * w * dt;
      if (d.x > 7) { d.x = -7; d.y = .2 + ((i * 1.7 + t) % 3.4); }
      o.position.set(d.x, d.y + Math.sin(t * 3 + i) * .08, d.z); o.rotation.set(0, 0, Math.sin(t * 2 + i) * .08); o.scale.set(d.largo * w, 1, 1); o.updateMatrix();
      v.lineas.setMatrixAt(i, o.matrix);
    });
    v.lineas.instanceMatrix.needsUpdate = true;
    // Algo se vuela cada tanto.
    v.proximo -= dt;
    if (v.volando < 0 && v.proximo < 0) { v.volando = Math.floor(t) % v.voladores.length; v.vuelo = 0; v.voladores[v.volando].visible = true; }
    if (v.volando >= 0) {
      const ob = v.voladores[v.volando], k = (v.vuelo += dt / 7);
      ob.position.set(-7.5 + k * 15, 2.6 + Math.sin(k * Math.PI) * 1.8 + Math.sin(t * 3) * .15, -5.2);
      ob.rotation.set(t * 1.7, t * 1.1, t * 2.3);
      ob.scale.setScalar(.8);
      if (k > 1) { ob.visible = false; v.volando = -1; v.proximo = 9 + (t % 5); }
    }
    // Pelotas de playa sobre el público.
    for (const pe of v.pelotas) {
      const s = pe.userData.s, e = Math.min(1, Math.max(0, (animo - .5) * 4));
      pe.visible = e > 0;
      pe.position.set(s * (1.15 + .3 * Math.sin(t * .7 + s)), .72 + Math.abs(Math.sin(t * 2.6 + s)) * .55, 2.75 + .25 * Math.sin(t * .5 + s));
      pe.rotation.set(t * 3, t * 2 * s, 0);
      pe.scale.setScalar(e);
    }
  },
};
