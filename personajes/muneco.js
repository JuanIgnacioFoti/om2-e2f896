// Mueve un personaje: brazos por ángulos (los mismos de la coreografía), micrófono, rebote y cabeza.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ADELANTE = V(0, 0, 1);
const LARGO_BRAZO = 0.185, LARGO_ANTE = 0.25;      // el segundo llega hasta la palma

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
    this.raiz.traverse((o) => {
      if (o.isBone) this.h[o.name] = o;
      if (o.isSkinnedMesh) {
        const fino = /_(ojos|boca|ceja)/.test(o.name);      // capas pegadas a la cara: sin sombras, que las ensucian
        o.castShadow = o.receiveShadow = !fino;
        o.frustumCulled = false;
      }
    });
    this.raiz.updateMatrixWorld(true);
    const q0 = this.raiz.getWorldQuaternion(new THREE.Quaternion()).invert();
    this.reposo = {};
    for (const [n, b] of Object.entries(this.h)) {
      this.reposo[n] = { mundo: q0.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())), local: b.quaternion.clone(), pos: b.position.clone() };
    }
    this.brazos = {};                              // dirección actual, con inercia
    for (const l of ['l', 'r']) {
      const s = l === 'l' ? 1 : -1;
      this.brazos[l] = { s, a: V(s * .5, -.85, .1), b: V(s * .2, -1, .25), f: ADELANTE.clone(), meta: null };
      this.brazos[l].meta = { a: this.brazos[l].a.clone(), b: this.brazos[l].b.clone(), f: ADELANTE.clone() };
    }
    this.microfono = [];
    this.raiz.traverse((o) => { if (/_(mango|bocha)$/.test(o.name)) this.microfono.push(o); });
    this.energia = 1;
  }

  conMicrofono(si) { this.microfono.forEach((o) => { o.visible = si; }); }

  /** Ángulos en grados vistos de frente (0 = derecha de la pantalla, 90 = arriba). lado: 'izq' o 'der' de la pantalla. */
  brazo(lado, [g1, g2]) {
    const m = this.brazos[lado === 'izq' ? 'r' : 'l'].meta, r = Math.PI / 180;
    m.a.set(Math.cos(g1 * r), Math.sin(g1 * r), .12);
    m.b.set(Math.cos(g2 * r), Math.sin(g2 * r), .22);
    m.f.copy(ADELANTE);
  }

  /** Lleva el micrófono a la boca con la mano derecha del personaje. */
  cantar() {
    const m = this.brazos.r.meta;
    const hombro = V(-.12, .865, 0), palma = V(-.075, .985, .345);
    const d = palma.clone().sub(hombro), largo = Math.min(d.length(), LARGO_BRAZO + LARGO_ANTE - .004);
    d.normalize();
    const x = (LARGO_BRAZO ** 2 - LARGO_ANTE ** 2 + largo ** 2) / (2 * largo);
    const polo = V(-.6, -1, 0); polo.addScaledVector(d, -polo.dot(d)).normalize();
    const codo = hombro.clone().addScaledVector(d, x).addScaledVector(polo, Math.sqrt(Math.max(0, LARGO_BRAZO ** 2 - x * x)));
    m.a.copy(codo).sub(hombro).normalize();
    m.b.copy(hombro).addScaledVector(d, largo).sub(codo).normalize();
    m.f.set(.25, .9, -.25);
  }

  #orientar(nombre, quat) {
    const b = this.h[nombre];
    const padre = b.parent.getWorldQuaternion(new THREE.Quaternion());
    const raiz = this.raiz.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.copy(padre.invert().multiply(raiz).multiply(quat).multiply(this.reposo[nombre].mundo));
    b.updateMatrixWorld(true);
  }

  /** dt en segundos, pulso = tiempos de la canción (con decimales). */
  mover(dt, pulso) {
    const k = 1 - Math.exp(-dt * 11), e = this.energia;
    const salto = Math.abs(Math.sin(pulso * Math.PI)), lado = Math.sin(pulso * Math.PI / 2);
    const E = (n, x, y, z) => this.#orientar(n, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)));
    // Rodillas: el cuerpo baja y las piernas se doblan lo justo para que los pies no se muevan.
    const dobla = (.10 + .26 * (1 - salto)) * e, baja = .40 * (1 - Math.cos(dobla));
    this.h.pelvis.position.copy(this.reposo.pelvis.pos);
    const p = this.h.pelvis.parent.worldToLocal(this.raiz.localToWorld(V(lado * .022 * e, .47 - baja, 0)));
    this.h.pelvis.position.copy(p);
    E('pelvis', 0, lado * .10 * e, -lado * .07 * e);
    E('spine', .03, lado * .05 * e, lado * .03 * e);
    E('chest', -.02, -lado * .07 * e, lado * .06 * e);
    E('neck', 0, 0, lado * .03 * e);
    E('head', .05 * (1 - salto) * e, -lado * .10 * e, lado * .09 * e);
    for (const l of ['l', 'r']) {
      const s = l === 'l' ? 1 : -1, abre = s * .07 - lado * .055 * e;
      E(`thigh_${l}`, -dobla, 0, abre); E(`shin_${l}`, dobla, 0, abre * .5); E(`foot_${l}`, 0, s * .22, 0);
      const b = this.brazos[l];
      for (const c of ['a', 'b', 'f']) b[c].lerp(b.meta[c], k).normalize();
      const reposo = V(s, 0, 0);
      this.#orientar(`upperarm_${l}`, giro(reposo, ADELANTE, b.a, b.f));
      this.#orientar(`forearm_${l}`, giro(reposo, ADELANTE, b.b, b.f));
      this.#orientar(`hand_${l}`, giro(reposo, ADELANTE, b.b, b.f));
    }
  }
}
