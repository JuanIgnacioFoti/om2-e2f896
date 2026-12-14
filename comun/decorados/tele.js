// Un estudio de televisión en vivo: pared de LED, parrilla de luces, cámaras con sus camarógrafos, una grúa, el cartel
// de EN VIVO, el de APLAUSOS y una conductora que sospecha (mira con lupa). Si abuchean: carta de ajuste y «silencio incómodo».
import * as THREE from 'three';
import { mate, brilla, pieza, aplanar, juntar, letrero } from './piezas.js';

let v = null;
const COLORES = ['#ffffff', '#7fb2ff', '#ff5f8f', '#ffd25f', '#9f7bff'];
const PIEL = '#f0c4a0';

/** Una cámara de estudio sobre su pie, con el camarógrafo atrás. Mira hacia -z (local). */
function camaraEstudio(ropa, gorra) {
  const g = new THREE.Group(), gris = mate('#2b2f3a', { roughness: .45, metalness: .4 }), negro = mate('#121318', { roughness: .3 });
  g.add(pieza(new THREE.CylinderGeometry(.36, .4, .08, 18), gris, 0, .04), pieza(new THREE.CylinderGeometry(.045, .055, 1.1, 10), gris, 0, .6));
  for (let k = 0; k < 3; k++) { const p = pieza(new THREE.BoxGeometry(.06, .05, .42), gris, Math.sin(k * 2.1) * .2, .07, Math.cos(k * 2.1) * .2); p.rotation.y = k * 2.1; g.add(p); }
  const cabezal = new THREE.Group();
  cabezal.position.y = 1.22;
  cabezal.userData.vivo = true;
  cabezal.add(pieza(new THREE.BoxGeometry(.34, .3, .62), gris), pieza(new THREE.CylinderGeometry(.11, .14, .28, 16).rotateX(Math.PI / 2), negro, 0, 0, -.42),
    pieza(new THREE.CircleGeometry(.1, 16).rotateY(Math.PI), brilla('#3a5fa8'), 0, 0, -.565), pieza(new THREE.BoxGeometry(.26, .18, .04), negro, 0, .05, .33),
    pieza(new THREE.SphereGeometry(.035, 10, 8), brilla('#ff2a2a'), .12, .18, -.2), pieza(new THREE.BoxGeometry(.03, .03, .45), gris, -.22, -.08, .35), pieza(new THREE.BoxGeometry(.03, .03, .45), gris, .22, -.08, .35));
  g.add(cabezal);
  // Camarógrafo: auriculares, gorrita para atrás, brazos en las manijas.
  const c = new THREE.Group();
  c.position.set(0, 0, .72);
  c.userData.vivo = true;
  c.add(pieza(new THREE.CapsuleGeometry(.07, .5, 3, 8), mate('#26262e'), -.09, .35, 0), pieza(new THREE.CapsuleGeometry(.07, .5, 3, 8), mate('#26262e'), .09, .35, 0),
    pieza(new THREE.CapsuleGeometry(.17, .38, 3, 10), mate(ropa), 0, .98, 0), pieza(new THREE.SphereGeometry(.15, 14, 12), mate(PIEL), 0, 1.42, 0),
    pieza(new THREE.SphereGeometry(.152, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mate(gorra), 0, 1.45, 0), pieza(new THREE.BoxGeometry(.2, .016, .14), mate(gorra), 0, 1.46, .17),
    pieza(new THREE.TorusGeometry(.16, .018, 6, 14, Math.PI), mate('#111'), 0, 1.43, 0), pieza(new THREE.CylinderGeometry(.05, .05, .05, 12).rotateZ(Math.PI / 2), mate('#111'), -.16, 1.41, 0), pieza(new THREE.CylinderGeometry(.05, .05, .05, 12).rotateZ(Math.PI / 2), mate('#111'), .16, 1.41, 0));
  for (const s of [-1, 1]) { const b = pieza(new THREE.CapsuleGeometry(.045, .42, 2, 8), mate(ropa), s * .2, 1.08, -.22); b.rotation.x = 1.25; b.rotation.z = -s * .15; c.add(b); }
  g.add(c);
  return { g, cabezal, c };
}

/** La conductora: peinado batido, vestido brillante, tarjetas en una mano y la lupa en la otra. Mira hacia +z (local). */
function conductora() {
  const g = new THREE.Group(), piel = mate(PIEL), vestido = mate('#e8335f', { roughness: .35, metalness: .35 }), pelo = mate('#f2c15a', { roughness: .6 });
  g.add(pieza(new THREE.ConeGeometry(.32, .95, 20), vestido, 0, .5), pieza(new THREE.CapsuleGeometry(.15, .25, 3, 12), vestido, 0, 1.08),
    pieza(new THREE.CylinderGeometry(.05, .06, .12, 8), piel, 0, 1.32), pieza(new THREE.BoxGeometry(.1, .06, .2), mate('#1a1a22'), -.08, .03, .06), pieza(new THREE.BoxGeometry(.1, .06, .2), mate('#1a1a22'), .08, .03, .06));
  const cabeza = new THREE.Group();
  cabeza.position.y = 1.55;
  cabeza.userData.vivo = true;
  const ojo = (s) => {
    const o = new THREE.Group();
    o.position.set(s * .075, .02, .175);
    const parpado = pieza(new THREE.SphereGeometry(.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), piel, 0, 0, .005);
    parpado.rotation.x = .55;          // ojos entrecerrados: sospecha
    o.add(pieza(new THREE.SphereGeometry(.045, 12, 10), mate('#ffffff', { roughness: .3 })), pieza(new THREE.SphereGeometry(.022, 10, 8), mate('#2a1a10', { roughness: .2 }), 0, -.005, .035), parpado);
    const ceja = pieza(new THREE.BoxGeometry(.075, .016, .02), mate('#8a5a2a'), 0, s > 0 ? .085 : .06, .02);
    ceja.rotation.z = s > 0 ? -.35 : .15;     // una ceja levantada
    o.add(ceja);
    o.userData.parpado = parpado;
    o.userData.ceja = ceja;
    return o;
  };
  const ojos = [ojo(-1), ojo(1)];
  const boca = pieza(new THREE.BoxGeometry(.08, .018, .02), mate('#b0203a'), .02, -.09, .185);
  boca.rotation.z = .2;                       // medio sonrisa torcida
  cabeza.add(pieza(new THREE.SphereGeometry(.2, 18, 14), piel), ...ojos, boca,
    pieza(new THREE.SphereGeometry(.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * .55), pelo, 0, .03, -.03), pieza(new THREE.SphereGeometry(.13, 12, 10), pelo, 0, .2, -.06),
    pieza(new THREE.CapsuleGeometry(.09, .14, 3, 8), pelo, -.19, -.08, -.04), pieza(new THREE.CapsuleGeometry(.09, .14, 3, 8), pelo, .19, -.08, -.04),
    pieza(new THREE.SphereGeometry(.025, 8, 6), brilla('#ffe9a8'), -.2, -.06, .04), pieza(new THREE.SphereGeometry(.025, 8, 6), brilla('#ffe9a8'), .2, -.06, .04));
  g.add(cabeza);
  const brazo = (s) => {
    const b = new THREE.Group();
    b.position.set(s * .2, 1.25, 0);
    b.userData.vivo = true;
    b.add(pieza(new THREE.CapsuleGeometry(.045, .4, 2, 8).translate(0, -.24, 0), piel));
    return b;
  };
  const izq = brazo(-1), der = brazo(1);
  // Tarjetas en la izquierda, lupa en la derecha.
  izq.add(pieza(new THREE.BoxGeometry(.16, .22, .015), mate('#fffdf2'), 0, -.5, .06));
  const lupa = new THREE.Group();
  lupa.position.set(0, -.5, 0);
  lupa.add(pieza(new THREE.CylinderGeometry(.02, .02, .2, 6), mate('#5a3a22'), 0, .06, 0), pieza(new THREE.TorusGeometry(.085, .016, 8, 20), mate('#c8a24a', { metalness: .7, roughness: .3 }), 0, .23, 0),
    pieza(new THREE.CircleGeometry(.08, 20), mate('#cfe8ff', { roughness: .05, metalness: .2 }), 0, .23, 0));
  der.add(lupa);
  g.add(izq, der);
  return { g, cabeza, ojos, izq, der, lupa };
}

/** Grúa con cámara en la punta. */
function grua() {
  const g = new THREE.Group(), gris = mate('#3a3f4c', { roughness: .4, metalness: .5 });
  g.add(pieza(new THREE.BoxGeometry(.7, .12, .7), gris, 0, .06), pieza(new THREE.CylinderGeometry(.07, .09, 1.5, 10), gris, 0, .8));
  const giro = new THREE.Group();
  giro.position.y = 1.55;
  giro.userData.vivo = true;
  const brazo = new THREE.Group();
  giro.add(brazo);
  brazo.add(pieza(new THREE.BoxGeometry(2.6, .07, .07), gris, -.85, 0, 0), pieza(new THREE.BoxGeometry(.35, .3, .3), mate('#22252d'), .6, -.05, 0),
    pieza(new THREE.BoxGeometry(.28, .22, .38), mate('#22252d'), -2.15, -.15, 0), pieza(new THREE.CylinderGeometry(.08, .1, .2, 12).rotateZ(Math.PI / 2), mate('#111'), -2.35, -.15, 0),
    pieza(new THREE.SphereGeometry(.03, 8, 6), brilla('#ff2a2a'), -2.1, 0, 0));
  g.add(giro);
  return { g, giro, brazo };
}

export const tele = {
  id: 'tele', nombre: 'La tele en vivo',
  cielo: '#0b1230', niebla: [9, 22], suelo: '#1c2647', sueloRugoso: .3, tarima: '#30508f', nieve: false, aire: 'polvo',
  colores: COLORES, pantalla: ['#1d3a8a', '#7a2a7e'], marco: '#1a1d26',
  luces: { frente: '#f4f6ff', fuerza: 15, relleno: '#cfe0ff', fuerzaRelleno: 1, costados: ['#4d7cff', '#ff4d8d'], fuerzaCostados: 28, haces: ['#ffffff', '#cfe0ff', '#ffffff', '#ffd9f0'], hacesFuerza: .9, ambiente: .42, exposicion: 1 },
  fuegos: { tipo: 'fuente', puntos: [[-1.95, 0, .35], [1.95, 0, .35]] },
  camara: { vaiven: .16, ritmo: .7 },
  publico: {
    ropa: ['#1f2a44', '#2d2d34', '#5a1f2e', '#14365c', '#3b2f5c', '#e9e2d0', '#7a1f3d', '#1e4d3a'], brazos: 'ropa',
    peinados: { corto: 3, rodete: 3, jopo: 2, largo: 2, pelado: 1 }, cabeza: { nada: 1 },
    extras: { cuello: .65 }, colorExtras: { cuello: ['#ffffff', '#f4efe2'] },
    mano: null, festejo: 'aplaude', semilla: 33,
  },

  armar(g, { focos, liviano, punto }) {
    const q = new THREE.Group();
    // Pared del fondo y pared de LED.
    q.add(pieza(new THREE.PlaneGeometry(30, 9), mate('#0a0f26'), 0, 3.5, -3.6));
    const cols = liviano ? 16 : 22, filas = liviano ? 7 : 9, lado = 10.4 / cols;
    const led = new THREE.InstancedMesh(new THREE.BoxGeometry(lado * .92, lado * .92, .04), brilla('#ffffff'), cols * filas), o = new THREE.Object3D(), celdas = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < filas; j++) {
      o.position.set(-5.2 + (i + .5) * lado, -.45 + (j + .5) * lado, -3.45); o.updateMatrix();
      led.setMatrixAt(celdas.length, o.matrix);
      led.setColorAt(celdas.length, new THREE.Color());
      celdas.push([i / cols, j / filas]);
    }
    g.add(led);
    // Parrilla de luces arriba, con tachos colgando.
    const metal = mate('#8a8f9c', { roughness: .35, metalness: .7 });
    for (const z of [-1.3, -2.9]) q.add(pieza(new THREE.BoxGeometry(10, .08, .08), metal, 0, 3.92, z), pieza(new THREE.BoxGeometry(10, .08, .08), metal, 0, 3.72, z));
    for (let x = -4.5; x <= 4.5; x += .5) { const d = pieza(new THREE.BoxGeometry(.025, .26, .025), metal, x, 3.82, -1.3); d.rotation.z = (x * 2 % 2) ? .6 : -.6; q.add(d); }
    for (const x of [-4.5, -2.5, 2.5, 4.5]) q.add(pieza(new THREE.BoxGeometry(.08, .08, 1.7), metal, x, 3.92, -2.1));
    const tachos = [];
    for (const x of [-3.8, -3.1, -2.4, 2.4, 3.1, 3.8]) { q.add(pieza(new THREE.CylinderGeometry(.11, .14, .26, 12), mate('#1a1a1f'), x, 3.55, -1.3)); tachos.push(new THREE.Vector3(x, 3.42, -1.28)); }
    focos(tachos, .06, ['#ffffff', '#ffe3b0']);
    // Columnas de luz a los costados.
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) q.add(pieza(new THREE.BoxGeometry(.12, .3, .12), brilla(k % 2 ? '#7fb2ff' : '#ff5f8f'), s * 3.95, .0 + k * .45, -2.4));
    // Carteles: EN VIVO y APLAUSOS, colgando de la parrilla (se ven también con el celu parado).
    const enVivo = pieza(new THREE.PlaneGeometry(.78, .28), brilla('#fff', { map: letrero('● EN VIVO', { fondo: '#e02f3a', tinta: '#ffffff', ancho: 512, alto: 184, redondeo: 40 }), transparent: true }), -.72, 3.24, -1.6);
    const aplausos = pieza(new THREE.PlaneGeometry(.84, .28), brilla('#fff', { map: letrero('APLAUSOS', { fondo: '#1a1d26', tinta: '#ffd25f', borde: '#ffd25f', ancho: 512, alto: 170, redondeo: 30 }), transparent: true }), .72, 3.24, -1.6);
    const silencio = pieza(new THREE.PlaneGeometry(.84, .28), brilla('#fff', { map: letrero(['SILENCIO', 'INCÓMODO'], { fondo: '#1a1d26', tinta: '#9fb3d9', borde: '#9fb3d9', ancho: 512, alto: 170, redondeo: 30 }), transparent: true }), .72, 3.24, -1.598);
    // Cada cartel cuelga con sus cables; se acomodan según cómo esté la pantalla (ver cuadro).
    const carteles = [[enVivo], [aplausos, silencio]].map((c, i) => {
      const s = i ? 1 : -1, h = new THREE.Group();
      h.position.set(s * .72, 3.24, -1.6);
      for (const p of c) { p.position.set(0, 0, p === silencio ? .002 : 0); h.add(p); }
      h.add(pieza(new THREE.BoxGeometry(.9, .32, .05), mate('#1a1d26'), 0, 0, -.04));
      for (const x of [-.3, .3]) h.add(pieza(new THREE.CylinderGeometry(.006, .006, 3, 4), metal, x, 1.65, -.04));
      g.add(h);
      return h;
    });
    // Cámaras con camarógrafos.
    const camaras = [camaraEstudio('#3a4660', '#e0473b'), camaraEstudio('#4a3a2e', '#2f6fd6')];
    camaras.forEach((c, i) => { const s = i ? 1 : -1; c.g.position.set(s * 2.5, -.5, 1.0); c.g.rotation.y = s * 1.3; c.s = s; q.add(c.g); });
    // Grúa a la derecha.
    const gr = grua();
    gr.g.position.set(4.4, -.5, -.9);
    q.add(gr.g);
    // La conductora, a la izquierda, con su atril.
    const co = conductora();
    co.g.position.set(-3.1, -.5, -1.1);
    co.g.rotation.y = 1.0;
    co.g.scale.setScalar(1.15);
    q.add(co.g, pieza(new THREE.BoxGeometry(.5, .75, .35), mate('#26304f', { roughness: .4 }), -2.6, -.12, -.75), pieza(new THREE.BoxGeometry(.52, .05, .38), mate('#ffd25f', { roughness: .3, metalness: .5 }), -2.6, .27, -.75));
    // Marcas en el piso y luces de piso.
    for (const s of [-1, 1]) q.add(pieza(new THREE.BoxGeometry(.5, .2, .3), mate('#15171d'), s * 1.35, -.4, 1.75));
    aplanar(q);
    g.add(q);
    v = { carteles, led, celdas, enVivo, aplausos, silencio, camaras, gr, co, sospecha: 0, aplauso: 0 };
  },

  cuadro({ t, dt, pulso, animo, beat, aspecto }) {
    if (!v) return;
    // Con la pantalla acostada los carteles van a los costados de la pantalla gigante; parada, arriba.
    const acostada = aspecto > 1.1;
    v.carteles.forEach((c, i) => { const s = i ? 1 : -1; c.position.set(s * (acostada ? 2.3 : .72), acostada ? 2.62 : 3.24, acostada ? -1.75 : -1.6); c.rotation.y = acostada ? -s * .25 : 0; });
    const loco = Math.max(0, (animo - .6) / .4), triste = Math.max(0, (.35 - animo) / .35), k = new THREE.Color();
    // Pared de LED: ondas de color al ritmo; si abuchean, carta de ajuste (barras de colores, como cuando se corta la señal).
    const barras = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
    v.celdas.forEach(([x, y], i) => {
      if (triste > .5) k.set(barras[Math.floor(x * 7)]).multiplyScalar(.35 + (y < .2 ? .2 : 0));
      else {
        const ola = .5 + .5 * Math.sin(x * 9 - pulso * Math.PI * .5 + Math.sin(y * 4 + t * .5) * 1.5);
        k.setHSL((.62 + x * .25 + t * .02 * (1 + loco * 3) + (loco > .3 ? ola * .4 : 0)) % 1, .75, .08 + ola * (.12 + .28 * loco) + beat * .05 * loco);
      }
      v.led.setColorAt(i, k);
    });
    v.led.instanceColor.needsUpdate = true;
    // EN VIVO titila; APLAUSOS se prende con el ritmo cuando están contentos.
    v.enVivo.material.opacity = t % 1.2 < .85 ? 1 : .45;
    v.aplauso += ((animo > .55 ? 1 : 0) - v.aplauso) * Math.min(1, dt * 3);
    v.aplausos.visible = triste < .5;
    v.silencio.visible = !v.aplausos.visible;
    v.aplausos.material.opacity = .35 + .65 * v.aplauso * (loco > .2 ? (Math.floor(pulso * 2) % 2 ? 1 : .55) : 1);
    // Camarógrafos: siguen a las chicas y cada tanto se acomodan.
    v.camaras.forEach((c, i) => {
      c.cabezal.rotation.y = Math.sin(t * .4 + i * 2) * .18;
      c.cabezal.rotation.x = Math.sin(t * .3 + i) * .05;
      c.c.position.y = Math.abs(Math.sin(pulso * Math.PI)) * .015 * loco;
    });
    v.gr.giro.rotation.y = .35 + Math.sin(t * .23) * .35;
    v.gr.brazo.rotation.z = Math.sin(t * .31) * .12 - .05;
    // La conductora: los mira con los ojos entrecerrados. Cada tanto saca la lupa; si abuchean, no la baja más.
    // Si deliran, aplaude y se olvida de sospechar.
    const co = v.co;
    const lupa = triste > .3 ? 1 : (t % 9 > 6.2 && loco < .5 ? 1 : 0);
    v.sospecha += (lupa - v.sospecha) * Math.min(1, dt * 4);
    co.cabeza.rotation.y = Math.sin(t * .6) * .35 * (1 - v.sospecha) - v.sospecha * .15;
    co.cabeza.rotation.z = v.sospecha * .15 + Math.sin(t * .9) * .04;
    co.cabeza.position.z = v.sospecha * .06;
    const aplaude = loco > .3 ? Math.abs(Math.sin(t * 9)) : 0;
    co.der.rotation.set(-v.sospecha * 2.1 - aplaude * 1.1, 0, -v.sospecha * .55 + aplaude * .5 - .1);
    co.izq.rotation.set(-.6 - aplaude * .6, 0, .2 - aplaude * .5);
    co.lupa.rotation.x = v.sospecha * 1.5;
    co.lupa.scale.setScalar(.6 + .4 * v.sospecha);
    for (const o of co.ojos) {
      o.userData.parpado.rotation.x = .55 + v.sospecha * .35 - loco * .45;
      o.userData.ceja.position.y = (o.position.x > 0 ? .085 : .06) + v.sospecha * (o.position.x > 0 ? .03 : -.01);
    }
  },
};
