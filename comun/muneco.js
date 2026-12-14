// Mueve un personaje: brazos por ángulos, micrófono, rebote, gestos de la cara y la peluca.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ADELANTE = V(0, 0, 1), NADA = new THREE.Quaternion();
const LARGO_BRAZO = .185, LARGO_ANTE = .25;      // el segundo llega hasta la palma
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));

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
    this.caras = [];
    this.raiz.traverse((o) => {
      if (o.isBone) this.h[o.name] = o;
      if (!o.isMesh) return;
      const fino = /_(ojos|boca|ceja)/.test(o.name);      // capas pegadas a la cara: sin sombras, que las ensucian
      o.castShadow = o.receiveShadow = !fino;
      o.frustumCulled = false;
      if (o.morphTargetDictionary) this.caras.push(o);
      if (/_(mango|bocha)$/.test(o.name)) this.microfono.push(o);
    });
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
    this.cuerpo = { inclina: 0, lado: 0, alto: 0 };
    this.cuerpoMeta = { inclina: 0, lado: 0, alto: 0 };
    this.gestos = { parpadeo: 0, cerrada: 0, redonda: 0, triste: 0, preocupada: 0 };
    this.gestosMeta = { cerrada: .55, redonda: 0, triste: 0, preocupada: 0 };
    this.proximo = 1 + Math.random() * 3;
    this.pelo = { x: 0, z: 0, vx: 0, vz: 0, antes: 0 };
  }

  /** Muestra la peluca, o el pelo propio que hay debajo. */
  conPeluca(si) { this.raiz.traverse((o) => { if (/_pelo$/.test(o.name)) o.visible = si; }); }

  conMicrofono(si) { this.microfono.forEach((o) => { o.visible = si; }); }

  /** Ángulos en grados vistos de frente (0 = derecha de la pantalla, 90 = arriba). lado: 'izq' o 'der' de la pantalla. */
  brazo(lado, [g1, g2]) {
    const m = this.brazos[lado === 'izq' ? 'r' : 'l'].meta, r = Math.PI / 180;
    m.a.set(Math.cos(g1 * r), Math.sin(g1 * r), .12);
    m.b.set(Math.cos(g2 * r), Math.sin(g2 * r), .22);
    m.f.copy(ADELANTE);
  }

  pose(p) { this.brazo('izq', p.izq); this.brazo('der', p.der); }
  descansar() { this.brazo('izq', [245, 275]); this.brazo('der', [295, 265]); }

  /** Lleva el micrófono a la boca con la mano derecha del personaje. */
  cantar() {
    const m = this.brazos.r.meta;
    const hombro = V(-.12, .865, 0), d = V(-.075, .965, .345).sub(hombro);
    const largo = Math.min(d.length(), LARGO_BRAZO + LARGO_ANTE - .004);
    d.normalize();
    const x = (LARGO_BRAZO ** 2 - LARGO_ANTE ** 2 + largo ** 2) / (2 * largo);
    const polo = V(-.6, -1, 0);
    polo.addScaledVector(d, -polo.dot(d)).normalize();
    const codo = hombro.clone().addScaledVector(d, x).addScaledVector(polo, Math.sqrt(Math.max(0, LARGO_BRAZO ** 2 - x * x)));
    m.a.copy(codo).sub(hombro).normalize();
    m.b.copy(hombro).addScaledVector(d, largo).sub(codo).normalize();
    m.f.set(.25, .9, -.25);
  }

  /** Boca abierta según la voz (0 a 1). */
  voz(x) {
    this.gestosMeta.cerrada = x > .05 ? .75 * (1 - x) : .9;
    this.gestosMeta.redonda = x > .05 ? .35 + .3 * Math.sin(performance.now() / 170) : 0;
  }
  /** 1 = feliz, 0 = preocupadísimo. */
  animo(x) {
    this.gestosMeta.preocupada = limitar((.55 - x) * 2.6, 0, 1);
    this.gestosMeta.triste = limitar((.35 - x) * 3, 0, .9);
  }
  sonreir() { Object.assign(this.gestosMeta, { cerrada: .25, redonda: 0, triste: 0 }); }

  /** Pone un hueso con una orientación dada respecto del personaje. */
  #orientar(nombre, quat) {
    const b = this.h[nombre];
    const padre = b.parent.getWorldQuaternion(new THREE.Quaternion());
    const raiz = this.raiz.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.copy(padre.invert().multiply(raiz).multiply(quat).multiply(this.reposo[nombre].mundo));
    b.updateMatrixWorld(true);
  }

  /** dt en segundos, pulso = tiempos de la canción (con decimales). */
  mover(dt, pulso) {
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
    const dobla = (.10 + .26 * (1 - salto)) * e + agacha * 1.6, baja = .40 * (1 - Math.cos(dobla));
    const ladea = lado * .022 * e + c.lado, inc = c.inclina;
    this.h.pelvis.position.copy(this.h.pelvis.parent.worldToLocal(this.raiz.localToWorld(V(ladea, .47 - baja + limitar(c.alto, 0, .35), 0))));
    E('pelvis', 0, lado * .10 * e, -lado * .07 * e + inc * .3);
    E('spine', .03 + agacha * .3, lado * .05 * e, lado * .03 * e + inc * .7);
    E('chest', -.02, -lado * .07 * e, lado * .06 * e + inc);
    E('neck', 0, 0, lado * .03 * e + inc * .9);
    const cabeza = E('head', .05 * (1 - salto) * e, -lado * .10 * e, lado * .09 * e + inc * .8);
    const k = 1 - Math.exp(-dt * this.rapidez);
    for (const l of ['l', 'r']) {
      const s = l === 'l' ? 1 : -1, abre = s * .07 - ladea * 2.4, reposo = V(s, 0, 0), b = this.brazos[l];
      E(`thigh_${l}`, -dobla, 0, abre);
      E(`shin_${l}`, dobla, 0, abre * .5);
      E(`foot_${l}`, 0, s * .22, 0);
      for (const x of ['a', 'b', 'f']) b[x].lerp(b.meta[x], k).normalize();
      this.#orientar(`upperarm_${l}`, giro(reposo, ADELANTE, b.a, b.f));
      this.#orientar(`forearm_${l}`, giro(reposo, ADELANTE, b.b, b.f));
      this.#orientar(`hand_${l}`, giro(reposo, ADELANTE, b.b, b.f));
    }
    this.#peluca(dt, cabeza, lado * .09 * e + inc, ladea);
    this.#cara(dt);
  }

  #peluca(dt, cabeza, ladeo, x) {
    const v = this.viento, t = performance.now() / 1000, rafaga = v * (.6 + .4 * Math.sin(t * .9)) * (.7 + .3 * Math.sin(t * 5.3));
    this.corridaVista += (Math.min(1, this.corrida + rafaga * .35) - this.corridaVista) * (1 - Math.exp(-dt * 4));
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

  #cara(dt) {
    const g = this.gestos, m = this.gestosMeta;
    for (const n in m) g[n] += (m[n] - g[n]) * (1 - Math.exp(-dt * (n === 'cerrada' || n === 'redonda' ? 22 : 7)));
    this.proximo -= dt;
    if (this.proximo < -.16) this.proximo = 1.2 + Math.random() * 3.4;
    g.parpadeo = this.proximo < 0 ? Math.sin(Math.min(1, -this.proximo / .16) * Math.PI) : 0;
    // Cerrada, redonda y triste compiten por la misma boca.
    const suma = Math.max(1, g.cerrada + g.redonda + g.triste);
    for (const o of this.caras) {
      for (const [n, i] of Object.entries(o.morphTargetDictionary)) {
        o.morphTargetInfluences[i] = g[n] / (n === 'cerrada' || n === 'redonda' || n === 'triste' ? suma : 1);
      }
    }
  }
}
