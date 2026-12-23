// Mueve un personaje: brazos por ángulos, pasos con apoyo, micrófono, cara y peluca.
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
      this.reposo[n] = {
        mundo: q0.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())),
        pos: this.raiz.worldToLocal(b.getWorldPosition(V(0, 0, 0))),
      };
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
    this.cuerpo = { ...QUIETO };                   // cadera de -1 (izquierda de la pantalla) a 1; las rodillas, las patadas, las puntas y abrir, de 0 a 1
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
    this.enRaiz = new THREE.Matrix4();
    this.piernas = ['r', 'l'].map((l, i) => {
      const muslo = `thigh_${l}`, tibia = `shin_${l}`, bota = `foot_${l}`, signo = i ? 1 : -1;
      const cadera = this.reposo[muslo].pos, rodilla = this.reposo[tibia].pos, pie = this.reposo[bota].pos;
      const a = rodilla.clone().sub(cadera), b = pie.clone().sub(rodilla);
      const largoA = a.length(), largoB = b.length(), x = pie.x + signo * .016;
      return { muslo, tibia, bota, signo, x, apoyo: x, pie, largoA, largoB, a: a.normalize(), b: b.normalize(),
        meta: pie.clone(), rodilla: rodilla.clone(), punta: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), signo * .13) };
    });
    this.paso = null;
    this.punto = V(0, 0, 0);
    this.eje = V(0, 0, 0);
    this.polo = V(0, 0, 0);
    this.giroPierna = new THREE.Quaternion();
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
    this.manosRodillas = false;
    const m = this.brazos[lado === 'izq' ? 'r' : 'l'].meta, r = Math.PI / 180;
    m.a.set(Math.cos(g1 * r), Math.sin(g1 * r), .12);
    m.b.set(Math.cos(g2 * r), Math.sin(g2 * r), .22);
    m.f.copy(ADELANTE);
  }

  pose(p) {
    this.brazo('izq', p.izq ?? [245, 275]);
    this.brazo('der', p.der ?? [295, 265]);
    this.manosRodillas = p.cuerpo === 'agacharse' && p.izq && p.der;
  }
  descansar() {
    this.brazo('izq', [245, 275]);
    this.brazo('der', [295, 265]);
    this.enReposo = true;
  }

  /** Lleva el micrófono a la boca con la mano derecha del personaje. */
  cantar() {
    this.manosRodillas = false;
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

  #pasar(dt, lado) {
    const [izq, der] = this.piernas, centro = (izq.apoyo + der.apoyo) * .5;
    if (!this.paso) {
      const orden = lado >= centro ? [der, izq] : [izq, der];
      for (const p of orden) {
        const otro = p === izq ? der : izq;
        const hasta = otro.apoyo + p.signo * Math.max(.16, p.signo * (p.x + lado - otro.apoyo));
        if (Math.abs(hasta - p.apoyo) < .052) continue;
        this.paso = { p, desde: p.apoyo, hasta, avance: 0 };
        break;
      }
    }
    for (const p of this.piernas) p.meta.set(p.apoyo, p.pie.y, p.pie.z);
    const paso = this.paso;
    if (!paso) return;
    const u = paso.avance = Math.min(1, paso.avance + dt / .24);
    const arco = Math.sin(u * Math.PI), viaje = u * u * (3 - 2 * u);
    paso.p.meta.set(THREE.MathUtils.lerp(paso.desde, paso.hasta, viaje), paso.p.pie.y + .074 * arco, paso.p.pie.z + .032 * arco);
    if (u === 1) {
      paso.p.apoyo = paso.hasta;
      this.paso = null;
    }
  }

  #doblarPierna(p) {
    const cadera = this.h[p.muslo].getWorldPosition(this.punto).applyMatrix4(this.enRaiz);
    const eje = this.eje.copy(p.meta).sub(cadera), largo = limitar(eje.length(), .01, p.largoA + p.largoB - .0001);
    eje.normalize();
    const x = (p.largoA ** 2 - p.largoB ** 2 + largo ** 2) / (2 * largo);
    const polo = this.polo.set(p.signo * .24, 0, 1).addScaledVector(eje, -this.polo.dot(eje)).normalize();
    p.rodilla.copy(cadera).addScaledVector(eje, x).addScaledVector(polo, Math.sqrt(Math.max(0, p.largoA ** 2 - x * x)));
    this.#orientar(p.muslo, this.giroPierna.setFromUnitVectors(p.a, polo.copy(p.rodilla).sub(cadera).normalize()));
    this.#orientar(p.tibia, this.giroPierna.setFromUnitVectors(p.b, polo.copy(p.meta).sub(p.rodilla).normalize()));
    this.#orientar(p.bota, p.punta);
  }

  /** dt en segundos, pulso = tiempos de la canción (con decimales). */
  mover(dt, pulso) {
    this.raiz.getWorldQuaternion(this.qRaiz);
    this.enRaiz.copy(this.raiz.matrixWorld).invert();
    const hacia = this.raiz.position.x > 0 ? -1 : 1;
    this.#reaccion(dt);
    const acomoda = this.pelucaPuesta && this.ajustePelo > 0 ? Math.sin(Math.PI * this.ajustePelo) : 0;
    const panico = limitar((.39 - this.humor) / .28, 0, 1);
    const turno = pulso + (hacia > 0 ? 0 : 2.5);
    const festejo = limitar((this.humor - .72) * 3.6, 0, 1) *
      Math.max(0, Math.sin(turno * Math.PI / 4)) ** 8 * (1 - acomoda);
    const ojeada = Math.max(0, Math.cos(turno * Math.PI / 4)) ** 7 * .46;
    const e = this.energia, c = this.cuerpo;
    const suaviza = 1 - Math.exp(-dt * 10);
    for (const k in c) c[k] += (this.cuerpoMeta[k] - c[k]) * suaviza;
    const salto = Math.abs(Math.sin(pulso * Math.PI)), lado = Math.sin(pulso * Math.PI / 2);
    const E = (n, x, y, z) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
      this.#orientar(n, q);
      return q;
    };
    this.#pasar(dt, limitar(c.lado, -.17, .17));
    const [izq, der] = this.piernas, centro = (izq.meta.x + der.meta.x) * .5;
    const subeI = limitar((c.rodillaI - c.rodillaD - .09) / .91, 0, 1);
    const subeD = limitar((c.rodillaD - c.rodillaI - .09) / .91, 0, 1);
    const pateaI = limitar(c.patadaI - c.patadaD, 0, 1), pateaD = limitar(c.patadaD - c.patadaI, 0, 1);
    const agacha = limitar(-c.alto, 0, .22), cadera = c.cadera, inc = c.inclina - .13 * (pateaI - pateaD);      // al patear, el cuerpo se va para el otro lado
    const brinco = limitar((c.alto - .07) * .7, 0, .12);
    const ladea = centro + limitar(c.lado - centro, -.074, .074) + .072 * cadera + .034 * (subeI - subeD) + .06 * (pateaI - pateaD) + .04 * (c.puntaI - c.puntaD) + lado * .012 * e;
    const atraso = -.28 * agacha;
    let alto = .47 - .61 * agacha - .019 * (1 - salto) * e + brinco;
    for (const [i, p] of this.piernas.entries()) {
      const sube = i ? subeD : subeI, patea = i ? pateaD : pateaI, punta = i ? c.puntaD : c.puntaI;
      p.meta.x += p.signo * (.018 * sube + .25 * patea + .19 * punta + .13 * c.abrir);
      p.meta.y += .148 * sube + .15 * patea + brinco;
      p.meta.z += .115 * sube + .03 * patea;
      const dx = p.meta.x - ladea - this.reposo[p.muslo].pos.x, dz = p.meta.z - atraso;
      const alcance = Math.sqrt(Math.max(0, (p.largoA + p.largoB - .007) ** 2 - dx ** 2 - dz ** 2));
      alto = Math.min(alto, p.meta.y + alcance + .01);
    }
    this.h.pelvis.position.copy(this.h.pelvis.parent.worldToLocal(this.punto.set(ladea, alto, atraso).applyMatrix4(this.raiz.matrixWorld)));
    E('pelvis', -.3 * agacha, lado * .07 * e, -lado * .05 * e - .11 * cadera + inc * .25);
    E('spine', .03 + agacha * 1.9, lado * .05 * e, lado * .03 * e + inc * .65 + .22 * cadera);
    E('chest', -.02 + agacha * 2.45 - .045 * festejo + .055 * panico, -lado * .07 * e, lado * .06 * e + inc + .24 * cadera);
    E('neck', agacha * .8, 0, lado * .03 * e + inc * .9 + .17 * cadera);
    const ladeo = lado * .09 * e + inc * .8;
    const cabeza = E('head', .05 * (1 - salto) * e - .12 * festejo - .13 * panico - .15 * this.sorpresa,
      -lado * .10 * e + hacia * ojeada * (1 - .7 * panico) - .18 * acomoda,
      ladeo - .27 * acomoda + .07 * panico * Math.sin(pulso * Math.PI * 1.7));
    const k = 1 - Math.exp(-dt * this.rapidez);
    for (const [i, l] of ['r', 'l'].entries()) {
      const p = this.piernas[i], reposo = V(p.signo, 0, 0), b = this.brazos[l];
      this.#doblarPierna(p);
      if (this.manosRodillas && agacha > .055) {
        const hombro = this.h[`upperarm_${l}`].getWorldPosition(this.punto).applyMatrix4(this.enRaiz);
        const mano = this.eje.copy(p.rodilla).add(this.polo.set(0, .025, .075));
        this.#alcanzar(b.meta, hombro, mano, V(p.signo, .15, -.25), ADELANTE);
      }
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
