// Mueve un personaje: brazos por ángulos, micrófono, rebote, gestos de la cara y la peluca.
import * as THREE from 'three';
import { QUIETO } from './baile.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ADELANTE = V(0, 0, 1), NADA = new THREE.Quaternion();
const LARGO_BRAZO = .185, LARGO_ANTE = .25;      // el segundo llega hasta la palma
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const PIEZAS = ['tela', 'tela2', 'bota', 'suela'];
const ATUENDOS = {
  playa: { ella: [0xf8bd62, 0xffe6ae, 0xe99b66, 0xad6347], el: [0xae72ca, 0xe4b3e5, 0x724883, 0x4d2d5d], rugosidad: .73, metal: 0 },
  tele: { ella: [0xde9a49, 0xf4c882, 0xa65e31, 0x643c3a], el: [0x7344a9, 0xa372cb, 0x3c215b, 0x301941], rugosidad: .34, metal: .35 },
  nochebuena: { ella: [0xe4a44e, 0x8c323a, 0xb6633f, 0x703444], el: [0x8650b1, 0x58255d, 0x512450, 0x2c1942], rugosidad: .74, metal: .04 },
};

/** Rotación que lleva (eje0, frente0) a (eje1, frente1). */
function giro(eje0, frente0, eje1, frente1) {
  const base = (x, f) => {
    const X = x.clone().normalize(), Z = f.clone().addScaledVector(X, -f.dot(X)).normalize();
    return new THREE.Matrix4().makeBasis(X, Z.clone().cross(X), Z);
  };
  return new THREE.Quaternion().setFromRotationMatrix(base(eje1, frente1).multiply(base(eje0, frente0).transpose()));
}

export class Muneco {
  constructor(gltf) {
    this.raiz = gltf.scene;
    this.h = {};
    this.microfono = [];
    this.peluca = [];
    this.peloPropio = [];
    this.ropa = [];
    this.adornos = [];
    this.atuendos = new Map();
    this.caras = [];
    this.raiz.traverse((o) => {
      if (o.isBone) this.h[o.name] = o;
      if (!o.isMesh) return;
      const fino = /_(ojos|boca|ceja)/.test(o.name);      // capas pegadas a la cara: sin sombras, que las ensucian
      o.castShadow = o.receiveShadow = !fino;
      o.frustumCulled = false;
      if (o.morphTargetDictionary) {
        for (const [nombre, indice] of Object.entries(o.morphTargetDictionary)) {
          this.caras.push({ valores: o.morphTargetInfluences, nombre, indice, boca: /^(cerrada|redonda|triste)$/.test(nombre) });
        }
      }
      if (/_(mango|bocha)$/.test(o.name)) this.microfono.push(o);
      if (/_pelo$/.test(o.name)) this.peluca.push(o);
      if (/_(propio|corona|corona_gema)$/.test(o.name)) this.peloPropio.push(o);
      const [personaje, pieza, lugar] = o.name.split('_');
      const indice = PIEZAS.indexOf(pieza);
      if (indice >= 0) this.ropa.push({ malla: o, original: o.material, indice });
      if (pieza === 'ropa') this.adornos.push({ malla: o, lugar });
      if (pieza === 'pelo') this.personaje = personaje;
    });
    this.conPeluca(true);
    this.vestir('estadio');
    this.raiz.updateMatrixWorld(true);
    const q0 = this.raiz.getWorldQuaternion(new THREE.Quaternion()).invert();
    this.reposo = {};
    for (const [n, b] of Object.entries(this.h)) {
      this.reposo[n] = { mundo: q0.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())), pos: b.position.clone() };
    }
    this.brazos = {};                              // dirección actual, con inercia
    for (const l of ['l', 'r']) {
      const s = l === 'l' ? 1 : -1, a = V(s * .5, -.85, .1), b = V(s * .2, -1, .25);
      this.brazos[l] = { a, b, f: ADELANTE.clone(), meta: { a: a.clone(), b: b.clone(), f: ADELANTE.clone() } };
    }
    this.energia = 1;                              // cuánto rebota con la música
    this.rapidez = 13;
    this.corrida = 0;                              // peluca: 0 = en su lugar, 1 = por caerse
    this.corridaVista = 0;
    this.viento = 0;                               // 0 a 1: hamaca el pelo y la peluca
    this.cuerpo = { ...QUIETO };                   // cadera de -1 (izquierda de la pantalla) a 1; rodillaI y rodillaD de 0 a 1
    this.cuerpoMeta = { ...QUIETO };
    this.gestos = { parpadeo: 0, cerrada: 0, redonda: 0, triste: 0, preocupada: 0, susto: 0 };
    this.gestosMeta = { cerrada: .55, redonda: 0, triste: 0, preocupada: 0 };
    this.proximo = 1 + Math.random() * 3;
    this.pelo = { x: 0, z: 0, vx: 0, vz: 0, antes: 0 };
    this.humor = 1;
    this.enReposo = false;
    this.ajustePelo = 0;
    this.esperaAjuste = 0;
    this.antesCorrida = 0;
    this.antesHumor = 1;
    this.sorpresa = 0;
    this.qRaiz = new THREE.Quaternion();
    this.qPadre = new THREE.Quaternion();
    this.metaAjuste = { a: V(0, 0, 0), b: V(0, 0, 0), f: V(0, 0, 0) };
    this.vectorAjuste = V(0, 0, 0);
    this.#alcanzar(this.metaAjuste, V(.12, .865, 0), V(.285, 1.22, .13), V(1, -.55, .15), V(0, 0, 1));
  }

  /** Muestra la peluca, o el pelo propio que hay debajo. */
  conPeluca(si) {
    this.pelucaPuesta = si;
    for (const o of this.peluca) o.visible = si;
    for (const o of this.peloPropio) o.visible = !si;
  }

  /** Ropa para cada lugar ('estadio', 'playa', 'tele' o 'nochebuena'). */
  vestir(lugar) {
    if (this.lugar === lugar) return;
    this.lugar = lugar;
    const opcion = ATUENDOS[lugar], colores = opcion?.[this.personaje];
    if (colores && !this.atuendos.has(lugar)) {
      this.atuendos.set(lugar, colores.map((color) => new THREE.MeshStandardMaterial({
        color, roughness: opcion.rugosidad, metalness: opcion.metal, side: THREE.DoubleSide,
      })));
    }
    const materiales = this.atuendos.get(lugar);
    for (const { malla, original, indice } of this.ropa) malla.material = materiales?.[indice] ?? original;
    for (const adorno of this.adornos) adorno.malla.visible = adorno.lugar === lugar;
  }

  conMicrofono(si) { this.microfono.forEach((o) => { o.visible = si; }); }

  /** Ángulos en grados vistos de frente (0 = derecha de la pantalla, 90 = arriba). lado: 'izq' o 'der' de la pantalla. */
  brazo(lado, [g1, g2]) {
    this.enReposo = false;
    const m = this.brazos[lado === 'izq' ? 'r' : 'l'].meta, r = Math.PI / 180;
    m.a.set(Math.cos(g1 * r), Math.sin(g1 * r), .12);
    m.b.set(Math.cos(g2 * r), Math.sin(g2 * r), .22);
    m.f.copy(ADELANTE);
  }

  pose(p) { this.brazo('izq', p.izq ?? [245, 275]); this.brazo('der', p.der ?? [295, 265]); }     // null = brazo libre, al costado
  descansar() {
    this.brazo('izq', [245, 275]);
    this.brazo('der', [295, 265]);
    this.enReposo = true;
  }

  /** Lleva el micrófono a la boca con la mano derecha del personaje. */
  cantar() {
    this.#alcanzar(this.brazos.r.meta, V(-.12, .865, 0), V(-.075, .965, .345), V(-.6, -1, 0), V(.25, .9, -.25));
  }

  #alcanzar(meta, hombro, punto, polo, palma) {
    const d = punto.sub(hombro);
    const largo = Math.min(d.length(), LARGO_BRAZO + LARGO_ANTE - .004);
    d.normalize();
    const x = (LARGO_BRAZO ** 2 - LARGO_ANTE ** 2 + largo ** 2) / (2 * largo);
    polo.addScaledVector(d, -polo.dot(d)).normalize();
    const codo = hombro.clone().addScaledVector(d, x).addScaledVector(polo, Math.sqrt(Math.max(0, LARGO_BRAZO ** 2 - x * x)));
    meta.a.copy(codo).sub(hombro).normalize();
    meta.b.copy(hombro).addScaledVector(d, largo).sub(codo).normalize();
    meta.f.copy(palma);
  }

  /** Boca abierta según la voz (0 a 1). */
  voz(x) {
    this.gestosMeta.cerrada = x > .05 ? .75 * (1 - x) : .9;
    this.gestosMeta.redonda = x > .05 ? .35 + .3 * Math.sin(performance.now() / 170) : 0;
  }
  /** 1 = feliz, 0 = preocupadísimo. */
  animo(x) {
    this.humor = x;
    this.gestosMeta.preocupada = limitar((.55 - x) * 2.6, 0, 1);
    this.gestosMeta.triste = limitar((.35 - x) * 3, 0, .9);
  }
  sonreir() { Object.assign(this.gestosMeta, { cerrada: .25, redonda: 0, triste: 0 }); }

  /** Pone un hueso con una orientación dada respecto del personaje. */
  #orientar(nombre, quat) {
    const b = this.h[nombre];
    b.parent.getWorldQuaternion(this.qPadre);
    b.quaternion.copy(this.qPadre.invert().multiply(this.qRaiz).multiply(quat).multiply(this.reposo[nombre].mundo));
  }

  /** dt en segundos, pulso = tiempos de la canción (con decimales). */
  mover(dt, pulso) {
    this.raiz.getWorldQuaternion(this.qRaiz);
    const hacia = this.raiz.position.x > 0 ? -1 : 1;
    this.#reaccion(dt);
    const acomoda = this.pelucaPuesta && this.ajustePelo > 0 ? Math.sin(Math.PI * this.ajustePelo) : 0;
    const panico = limitar((.39 - this.humor) / .28, 0, 1);
    const turno = pulso + (hacia > 0 ? 0 : 2.5);
    const festejo = limitar((this.humor - .72) * 3.6, 0, 1) *
      Math.max(0, Math.sin(turno * Math.PI / 4)) ** 8 * (1 - acomoda);
    const ojeada = Math.max(0, Math.cos(turno * Math.PI / 4)) ** 7 * .46;
    const e = this.energia, c = this.cuerpo;
    for (const k in c) c[k] += (this.cuerpoMeta[k] - c[k]) * (1 - Math.exp(-dt * 10));
    const salto = Math.abs(Math.sin(pulso * Math.PI)), lado = Math.sin(pulso * Math.PI / 2);
    const E = (n, x, y, z) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
      this.#orientar(n, q);
      return q;
    };
    // Rodillas: el cuerpo baja y las piernas se doblan lo justo para que los pies no se muevan.
    const agacha = limitar(-c.alto, 0, .5);
    const dobla = (.10 + .26 * (1 - salto)) * e * (1 - .45 * festejo) + agacha * 1.6;
    const baja = .40 * (1 - Math.cos(dobla));
    const ladea = lado * .022 * e + c.lado, inc = c.inclina;
    this.h.pelvis.position.copy(this.h.pelvis.parent.worldToLocal(this.raiz.localToWorld(V(ladea, .47 - baja + limitar(c.alto, 0, .35), 0))));
    E('pelvis', 0, lado * .10 * e, -lado * .07 * e + inc * .3);
    E('spine', .03 + agacha * .3, lado * .05 * e, lado * .03 * e + inc * .7);
    E('chest', -.02 - .045 * festejo + .055 * panico, -lado * .07 * e, lado * .06 * e + inc);
    E('neck', 0, 0, lado * .03 * e + inc * .9);
    const ladeo = lado * .09 * e + inc * .8;
    const cabeza = E('head', .05 * (1 - salto) * e - .12 * festejo - .13 * panico - .15 * this.sorpresa,
      -lado * .10 * e + hacia * ojeada * (1 - .7 * panico) - .18 * acomoda,
      ladeo - .27 * acomoda + .07 * panico * Math.sin(pulso * Math.PI * 1.7));
    const k = 1 - Math.exp(-dt * this.rapidez);
    for (const l of ['l', 'r']) {
      const s = l === 'l' ? 1 : -1, abre = s * .07 - ladea * 2.4, reposo = V(s, 0, 0), b = this.brazos[l];
      E(`thigh_${l}`, -dobla, 0, abre);
      E(`shin_${l}`, dobla, 0, abre * .5);
      E(`foot_${l}`, 0, s * .22, 0);
      for (const x of ['a', 'b', 'f']) {
        const meta = l === 'l' && this.enReposo && acomoda > 0
          ? this.vectorAjuste.copy(b.meta[x]).lerp(this.metaAjuste[x], acomoda)
          : b.meta[x];
        b[x].lerp(meta, k).normalize();
      }
      this.#orientar(`upperarm_${l}`, giro(reposo, ADELANTE, b.a, b.f));
      this.#orientar(`forearm_${l}`, giro(reposo, ADELANTE, b.b, b.f));
      this.#orientar(`hand_${l}`, giro(reposo, ADELANTE, b.b, b.f));
    }
    this.#peluca(dt, cabeza, ladeo, ladea, acomoda);
    this.#cara(dt, panico, festejo);
  }

  #reaccion(dt) {
    this.esperaAjuste -= dt;
    this.ajustePelo = Math.max(0, this.ajustePelo - dt / .82);
    this.sorpresa = Math.max(0, this.sorpresa - dt * 1.6);
    const corrida = this.pelucaPuesta ? this.corrida + this.viento * .13 : 0;
    if ((corrida > .34 && this.antesCorrida <= .34) || (this.humor < .34 && this.antesHumor >= .34)) {
      this.sorpresa = 1;
    }
    if (corrida > .34 && this.esperaAjuste <= 0) {
      this.ajustePelo = 1;
      this.esperaAjuste = this.enReposo ? 3.4 : 2.6;
    }
    this.antesCorrida = corrida;
    this.antesHumor = this.humor;
  }

  #peluca(dt, cabeza, ladeo, x, acomoda) {
    const v = this.viento, t = performance.now() / 1000, rafaga = v * (.6 + .4 * Math.sin(t * .9)) * (.7 + .3 * Math.sin(t * 5.3));
    const meta = Math.min(1, this.corrida + rafaga * .35) * (1 - .82 * acomoda);
    this.corridaVista += (meta - this.corridaVista) * (1 - Math.exp(-dt * 4));
    const k = this.corridaVista;
    const q = cabeza.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.16 * k, .25 * k, -.62 * k)));
    this.#orientar('peluca', q);
    // Las puntas se hamacan solas y siempre caen para abajo.
    const p = this.pelo, ahora = x + ladeo * .3, vel = dt ? limitar((ahora - p.antes) / dt, -2, 2) : 0, paso = Math.min(dt, .033);
    p.antes = ahora;
    p.vz += (-p.z * 90 - p.vz * 7 - vel * 26 - rafaga * 34) * paso;
    p.z = limitar(p.z + p.vz * paso, -.5, .5);
    p.vx += (-p.x * 90 - p.vx * 7 + Math.abs(vel) * 5) * paso;
    p.x = limitar(p.x + p.vx * paso, -.3, .3);
    this.#orientar('pelo', q.clone().slerp(NADA, .55).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(p.x, 0, p.z))));
  }

  #cara(dt, panico, festejo) {
    const g = this.gestos, m = this.gestosMeta;
    const susto = Math.max(panico, this.sorpresa);
    const boca = 1 - Math.exp(-dt * 22), cara = 1 - Math.exp(-dt * 9);
    const cerrada = m.cerrada * (1 - .94 * susto) * (1 - .4 * festejo);
    const redonda = Math.max(m.redonda, susto * .94);
    g.cerrada += (cerrada - g.cerrada) * boca;
    g.redonda += (redonda - g.redonda) * boca;
    g.triste += (m.triste * (1 - susto) - g.triste) * cara;
    g.preocupada += (m.preocupada * (1 - .6 * susto) - g.preocupada) * cara;
    g.susto += (susto - g.susto) * cara;
    this.proximo -= dt;
    if (this.proximo < -.16) this.proximo = 1.2 + Math.random() * 3.4;
    g.parpadeo = this.proximo < 0 ? Math.sin(Math.min(1, -this.proximo / .16) * Math.PI) * (1 - .85 * g.susto) : 0;
    // Cerrada, redonda y triste compiten por la misma boca.
    const suma = Math.max(1, g.cerrada + g.redonda + g.triste);
    for (const { valores, nombre, indice, boca: esBoca } of this.caras) valores[indice] = g[nombre] / (esBoca ? suma : 1);
  }
}
