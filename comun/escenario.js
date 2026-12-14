// El escenario: tarima, pantalla gigante con la cámara, luces, nieve y público. Lo de alrededor lo pone cada decorado.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Muneco } from './muneco.js';
import { HUESOS } from './baile.js';
import { DECORADOS } from './decorados/todos.js';

const COLORES = ['#ff4d4d', '#ffc94d', '#4dff9a', '#5fb8ff', '#ff7ad9'];
const ANCHO_PANTALLA = 2.92, ALTO_PANTALLA = 1.6425;
const azar = (a, b) => a + Math.random() * (b - a);

function textura(n, pintar) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  pintar(c.getContext('2d'), n);
  return new THREE.CanvasTexture(c);
}

export class Escenario {
  constructor({ liviano = false } = {}) {
    this.liviano = liviano;
    this.animo = .65;            // del público: 0 = abuchea, 1 = delira
    this.t = 0;
    const r = this.render = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = !liviano;
    r.shadowMap.type = THREE.PCFShadowMap;
    this.escena = new THREE.Scene();
    this.escena.background = new THREE.Color('#1a1436');
    this.escena.fog = new THREE.Fog('#1a1436', 7, 17);
    this.escena.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .03).texture;
    this.escena.environmentIntensity = .34;
    this.camara = new THREE.PerspectiveCamera(32, 1, .5, 40);
    this.punto = textura(64, (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 31);
      g.addColorStop(0, '#fff'); g.addColorStop(.25, '#fff8'); g.addColorStop(1, '#fff0');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    });
    this.#luces();
    this.#piso();
    this.#pantalla();
    this.#focos();
    this.#nieve();
    this.#publico();
    this.#confeti();
    this.ponerDecorado('estadio');
    addEventListener('resize', () => this.medida());
  }

  async cargar() {
    const base = new URL('./glb/', import.meta.url).href;
    const [ella, el] = (await Promise.all(['ella.glb', 'el.glb'].map((f) => new GLTFLoader().loadAsync(base + f)))).map((g) => new Muneco(g));
    this.ella = ella;
    this.el = el;
    this.escena.add(ella.raiz, el.raiz);
    if (this.liviano) [ella, el].forEach((m) => this.#sombraSimple(m.raiz));
    this.ubicar(false);
    this.medida();
  }

  /** Quién va a la izquierda de la pantalla. */
  ubicar(alReves) {
    const s = alReves ? -1 : 1;
    this.ella.raiz.position.x = -.52 * s; this.ella.raiz.rotation.y = .10 * s;
    this.el.raiz.position.x = .52 * s; this.el.raiz.rotation.y = -.10 * s;
  }

  medida() {
    const ancho = innerWidth, alto = innerHeight, a = ancho / alto;
    this.render.setPixelRatio(Math.min(devicePixelRatio, this.liviano ? 1.5 : 2));
    this.render.setSize(ancho, alto);
    this.camara.aspect = a;
    this.camara.updateProjectionMatrix();
    this.lejos = Math.max(6, 3.1 / a + 1);
    this.mira = .82;
    this.encuadrar(...(this.corrimiento ?? [0, 0]));
  }

  /** Corre la imagen para dejar lugar a un panel: x = a la izquierda, y = para arriba (en pixeles). */
  encuadrar(x, y) {
    this.corrimiento = [x, y];
    if (x || y) this.camara.setViewOffset(innerWidth, innerHeight, x, y, innerWidth, innerHeight); else this.camara.clearViewOffset();
  }

  // ---------- Armado ----------

  #luces() {
    const foco = (color, fuerza, x, y, z, angulo) => {
      const l = new THREE.SpotLight(color, fuerza, 0, angulo, .6, 1.4);
      l.position.set(x, y, z);
      l.target.position.set(0, .7, 0);
      this.escena.add(l, l.target);
      return l;
    };
    const k = this.frente = foco('#ffe6cc', 13.5, 1.2, 3.6, 4.2, .5);
    if (!this.liviano) {
      k.castShadow = true;
      k.shadow.mapSize.setScalar(2048);
      Object.assign(k.shadow, { bias: -.0004, normalBias: .012, radius: 5 });
      k.shadow.camera.near = 1; k.shadow.camera.far = 12;
    }
    const r = new THREE.DirectionalLight('#ffd9c4', .9);
    r.position.set(-1, .6, 4);
    this.escena.add(r);
    this.rosa = foco('#ff5fa8', 30, -3.2, 2.8, -1.6, .7);
    this.celeste = foco('#58b7ff', 30, 3.2, 2.8, -1.6, .7);
    // Haces de luz que se mueven
    this.haces = COLORES.slice(1).map((c, i) => {
      const g = new THREE.ConeGeometry(.55, 4.4, 28, 10, true);
      g.translate(0, -2.2, 0);
      // Se va apagando hacia abajo.
      const y = g.attributes.position, tono = new Float32Array(y.count * 3);
      for (let k = 0; k < y.count; k++) tono.fill(Math.max(0, 1 + y.getY(k) / 4.2) ** 1.6, k * 3, k * 3 + 3);
      g.setAttribute('color', new THREE.BufferAttribute(tono, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, opacity: .10, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
      m.position.set(-2.4 + i * 1.6, 3.7, -1.3);
      this.escena.add(m);
      return m;
    });
  }

  #piso() {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, .5, 64), new THREE.MeshStandardMaterial({ color: '#4a3a86', roughness: .28, metalness: .25 }));
    p.position.y = -.25;
    const n = new THREE.Mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshStandardMaterial({ color: '#9fb0e6', roughness: .95 }));
    n.rotation.x = -Math.PI / 2;
    n.position.y = -.5;
    p.receiveShadow = n.receiveShadow = true;
    this.tarima = p.material; this.suelo = n.material;
    this.escena.add(p, n);
  }

  #pantalla() {
    this.lienzo = document.createElement('canvas');
    this.lienzo.width = 640; this.lienzo.height = 360;
    const t = this.texturaPantalla = new THREE.CanvasTexture(this.lienzo);
    t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    const marco = new THREE.Mesh(new THREE.BoxGeometry(3.06, 1.78, .1), new THREE.MeshStandardMaterial({ color: '#15102b', roughness: .4, metalness: .6 }));
    marco.position.z = -.06;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO_PANTALLA, ALTO_PANTALLA), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false }));
    g.add(marco, p);
    g.position.set(0, 1.98, -1.75);
    this.escena.add(g);
    this.grupoPantalla = g;
    this.tinta = new THREE.Color();
    this.cartel('TOUR EN', 'PROBLEMAS');
  }

  /** Escribe algo en la pantalla gigante (cuando no muestra la cámara). */
  cartel(...renglones) {
    const c = this.lienzo.getContext('2d'), g = c.createLinearGradient(0, 0, 640, 360);
    g.addColorStop(0, '#7a2a7e'); g.addColorStop(1, '#2b3f9a');
    c.fillStyle = g; c.fillRect(0, 0, 640, 360);
    c.fillStyle = '#fff6e6'; c.textAlign = 'center'; c.textBaseline = 'middle';
    renglones.forEach((r, i) => {
      let t = 92;
      do { c.font = `700 ${t}px Fredoka, sans-serif`; t -= 4; } while (c.measureText(r).width > 580 && t > 20);
      c.fillText(r, 320, 180 + (i - (renglones.length - 1) / 2) * 92);
    });
    this.texturaPantalla.needsUpdate = true;
  }

  /** Conecta la cámara a la pantalla gigante, en espejo y recortada a 16:9. El video va directo a la placa. */
  conectarCamara(fuente) {
    const esVideo = fuente instanceof HTMLVideoElement;
    this.texturaCamara = esVideo ? new THREE.VideoTexture(fuente) : new THREE.CanvasTexture(fuente);
    this.texturaCamara.colorSpace = THREE.SRGBColorSpace;
    this.enVivo = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO_PANTALLA, ALTO_PANTALLA), new THREE.MeshBasicMaterial({ map: this.texturaCamara, toneMapped: false, fog: false }));
    this.enVivo.position.z = .006;
    this.huesos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, transparent: true, opacity: .85 }), HUESOS.length * 2);
    this.huesos.position.z = .012;
    this.huesos.frustumCulled = false;
    this.enVivo.visible = this.huesos.visible = false;
    this.grupoPantalla.add(this.enVivo, this.huesos);
  }

  mostrarCamara(si) { if (this.enVivo) this.enVivo.visible = this.huesos.visible = si; }

  /** Puntos del cuerpo sobre la imagen. cuerpos: [izquierda, derecha]; colores: los de cada uno. */
  dibujarCuerpos(cuerpos, colores, ancho, alto) {
    const va = ancho / alto, sa = ANCHO_PANTALLA / ALTO_PANTALLA, rx = va > sa ? sa / va : 1, ry = va > sa ? 1 : va / sa;
    this.texturaCamara.repeat.set(-rx, ry);
    this.texturaCamara.offset.set(.5 + rx / 2, .5 - ry / 2);
    if (!this.texturaCamara.isVideoTexture) this.texturaCamara.needsUpdate = true;
    const o = this.muestra, X = (x) => (.5 - x) / rx * ANCHO_PANTALLA, Y = (y) => (.5 - y) / ry * ALTO_PANTALLA;
    const dentro = (x, y) => Math.abs(x) < ANCHO_PANTALLA / 2 && Math.abs(y) < ALTO_PANTALLA / 2;
    let k = 0;
    cuerpos.forEach((p, i) => HUESOS.forEach(([a, b]) => {
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(.00001);
      if (p && (p[a].visibility ?? 1) > .5 && (p[b].visibility ?? 1) > .5) {
        const x0 = X(p[a].x), y0 = Y(p[a].y), x1 = X(p[b].x), y1 = Y(p[b].y);
        if (dentro(x0, y0) && dentro(x1, y1)) {
          o.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
          o.rotation.z = Math.atan2(y1 - y0, x1 - x0);
          o.scale.set(Math.hypot(x1 - x0, y1 - y0) + .02, .024, 1);
        }
      }
      o.updateMatrix();
      this.huesos.setMatrixAt(k, o.matrix);
      this.huesos.setColorAt(k++, this.tinta.set(colores[i]));
    }));
    this.huesos.instanceMatrix.needsUpdate = this.huesos.instanceColor.needsUpdate = true;
  }

  #focos() {
    this.foquitos = [];
    const geo = new THREE.SphereGeometry(1, 10, 8);
    this.geoFoco = geo;
    const n = this.liviano ? 22 : 36;
    this.#ponerFocos(this.escena, Array.from({ length: n }, (_, i) => { const a = Math.PI * (i + .5) / n; return new THREE.Vector3(Math.cos(a) * 2.2, -.04, Math.sin(a) * 2.2); }), .034);
  }

  #ponerFocos(donde, puntos, radio) {
    puntos.forEach((p, i) => {
      const color = new THREE.Color(COLORES[i % 5]);
      const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
      const f = new THREE.Mesh(this.geoFoco, m);
      f.position.copy(p); f.scale.setScalar(radio);
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.punto, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      h.position.copy(p); h.scale.setScalar(radio * 9);
      donde.add(f, h);
      this.foquitos.push({ m, h: h.material, color: color.clone(), i, donde });
    });
  }

  /** Cambia el lugar del show: 'estadio', 'playa', 'tele' o 'nochebuena' (ver decorados/todos.js). */
  ponerDecorado(id) {
    const d = DECORADOS[id] ?? DECORADOS.estadio;
    if (this.decorado === d) return;
    const viejo = this.grupoDecorado;
    if (viejo) {
      this.foquitos = this.foquitos.filter((f) => f.donde !== viejo);
      viejo.traverse((o) => {
        if (o.geometry && o.geometry !== this.geoFoco && !o.isSprite) o.geometry.dispose();
        for (const m of [o.material ?? []].flat()) { if (m.map && m.map !== this.punto) m.map.dispose(); m.dispose(); }
      });
      viejo.removeFromParent();
    }
    this.decorado = d;
    const g = this.grupoDecorado = new THREE.Group();
    this.escena.add(g);
    this.escena.background.set(d.cielo);
    this.escena.fog.color.set(d.cielo);
    [this.escena.fog.near, this.escena.fog.far] = d.niebla;
    this.suelo.color.set(d.suelo);
    this.tarima.color.set(d.tarima);
    this.frente.color.set(d.luz);
    this.copitos.visible = d.nieve;
    d.armar(g, { liviano: this.liviano, punto: this.punto, focos: (puntos, radio) => this.#ponerFocos(g, puntos, radio) });
  }

  #nieve() {
    const n = this.copos = this.liviano ? 180 : 420, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([azar(-5, 5), azar(-.5, 4.4), azar(-4, 3)], i * 3);
    this.geoNieve = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(this.geoNieve, new THREE.PointsMaterial({ map: this.punto, size: .06, transparent: true, depthWrite: false, opacity: .9 }));
    pts.frustumCulled = false;
    this.copitos = pts;
    this.escena.add(pts);
  }

  #publico() {
    const n = this.gente = this.liviano ? 34 : 64;
    const mat = (o) => new THREE.MeshStandardMaterial({ roughness: .75, ...o });
    const cuerpo = new THREE.CapsuleGeometry(.15, .3, 3, 10), cabeza = new THREE.SphereGeometry(.145, 14, 12);
    const gorro = new THREE.ConeGeometry(.135, .24, 14), pompon = new THREE.SphereGeometry(.045, 8, 6), vara = new THREE.CapsuleGeometry(.009, .16, 2, 6);
    this.partes = {
      cuerpo: new THREE.InstancedMesh(cuerpo, mat({}), n), cabeza: new THREE.InstancedMesh(cabeza, mat({}), n),
      gorro: new THREE.InstancedMesh(gorro, mat({ color: '#d8323c' }), n), pompon: new THREE.InstancedMesh(pompon, mat({ color: '#ffffff' }), n),
      vara: new THREE.InstancedMesh(vara, new THREE.MeshBasicMaterial({ toneMapped: false }), n),
    };
    const pelo = ['#2a1a14', '#5b3a22', '#c99a4b', '#1c1c24', '#8a4a2a'], ropa = ['#7a3b6b', '#2f5d8a', '#3f7a5a', '#a8483f', '#5b4a9a', '#c08a3a'];
    this.lugares = Array.from({ length: n }, (_, i) => {
      const fila = i % 4, x = (Math.floor(i / 4) + .5 + (fila % 2) * .5) / (n / 4) * 2 - 1;
      this.partes.cuerpo.setColorAt(i, new THREE.Color(ropa[i * 7 % 6]));
      this.partes.cabeza.setColorAt(i, new THREE.Color(pelo[i * 3 % 5]));
      this.partes.vara.setColorAt(i, new THREE.Color(COLORES[i * 3 % 5]));
      return { x: x * (2.3 - fila * .12) + azar(-.07, .07), z: 2.55 + fila * .36, y: .50 + fila * .03 + azar(-.06, .05), f: azar(0, 6), gorro: i % 3 !== 0, s: i % 2 ? 1 : -1, ganas: azar(.6, 1.2) };
    });
    for (const p of Object.values(this.partes)) { p.frustumCulled = false; this.escena.add(p); }
    this.muestra = new THREE.Object3D();
  }

  #confeti() {
    const n = this.papeles = this.liviano ? 90 : 200;
    this.confeti = new THREE.InstancedMesh(new THREE.PlaneGeometry(.05, .032), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n);
    this.confeti.frustumCulled = false;
    this.confeti.visible = false;
    this.datosConfeti = Array.from({ length: n }, (_, i) => { this.confeti.setColorAt(i, new THREE.Color(COLORES[i % 5])); return { p: new THREE.Vector3(), v: new THREE.Vector3(), g: azar(0, 6) }; });
    this.escena.add(this.confeti);
  }

  tirarConfeti() {
    this.confeti.visible = true;
    this.vidaConfeti = 5;
    for (const d of this.datosConfeti) {
      const s = Math.random() < .5 ? -1 : 1;
      d.p.set(s * azar(1.6, 2), azar(0, .3), azar(-.6, .6));
      d.v.set(-s * azar(.3, 1.6), azar(3, 5.4), azar(-.6, .9));
    }
  }

  #sombraSimple(raiz) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .7), new THREE.MeshBasicMaterial({ map: this.punto, color: '#0a0618', transparent: true, opacity: .75, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = .004;
    raiz.add(m);
  }

  // ---------- Cada cuadro ----------

  cuadro(dt, pulso) {
    this.t += dt;
    const t = this.t, beat = Math.abs(Math.sin(pulso * Math.PI)), a = this.animo;
    for (const m of [this.ella, this.el]) m?.mover(dt, pulso);
    // Nieve
    const p = this.geoNieve.attributes.position.array;
    for (let k = 0; k < this.copos; k++) {
      p[k * 3 + 1] -= (.16 + (k % 7) * .035) * dt;
      p[k * 3] += Math.sin(t + k) * .0012;
      if (p[k * 3 + 1] < -.5) p[k * 3 + 1] = 4.4;
    }
    this.geoNieve.attributes.position.needsUpdate = true;
    for (const { m, h, color, i } of this.foquitos) {
      const f = (i + Math.floor(pulso)) % 2 ? 1 : .4;
      m.color.copy(color).multiplyScalar(f);
      h.opacity = f * .75;
    }
    const s = Math.sin(pulso * Math.PI);
    this.rosa.intensity = 30 + 14 * s;
    this.celeste.intensity = 30 - 14 * s;
    this.haces.forEach((h, i) => {
      h.rotation.z = Math.sin(pulso * Math.PI / 4 + i * 1.7) * .42;
      h.rotation.x = -.25 + Math.sin(pulso * Math.PI / 8 + i) * .2;
      h.material.opacity = .04 + .11 * a * (.5 + .5 * beat);
    });
    this.decorado.cuadro?.({ t, dt, pulso, animo: a });
    // Público: contento salta y agita las varitas; enojado se queda quieto y niega con la cabeza.
    const o = this.muestra, feliz = Math.max(0, (a - .3) / .7), enojo = Math.max(0, (.35 - a) / .35);
    this.lugares.forEach((l, i) => {
      const y = l.y + beat * .11 * feliz * l.ganas, niega = Math.sin(t * 9 + l.f) * .035 * enojo, x = l.x + Math.sin(pulso * Math.PI / 2 + l.f * .15) * .04 * feliz + niega;
      const poner = (parte, dx, dy, dz, rz = 0, e = 1) => {
        o.position.set(x + dx, -.62 + y + dy, l.z + dz); o.rotation.set(0, 0, rz); o.scale.setScalar(e); o.updateMatrix();
        this.partes[parte].setMatrixAt(i, o.matrix);
      };
      poner('cuerpo', 0, 0, 0);
      poner('cabeza', niega, .38, 0);
      poner('gorro', niega + .01, .555, 0, -.12, l.gorro ? 1 : .0001);
      poner('pompon', niega + .04, .68, 0, 0, l.gorro ? 1 : .0001);
      const agita = Math.sin(pulso * Math.PI + l.f * .2) * .5 * feliz;
      poner('vara', l.s * .17 - agita * .1, .36 + .28 * feliz, 0, agita + l.s * -.1, feliz > .05 ? 1 : .0001);
    });
    for (const x of Object.values(this.partes)) x.instanceMatrix.needsUpdate = true;
    if (this.confeti.visible) {
      this.vidaConfeti -= dt;
      this.datosConfeti.forEach((d, i) => {
        d.v.multiplyScalar(1 - dt * 1.3);
        d.v.y -= 3.2 * dt;
        d.p.addScaledVector(d.v, dt);
        o.position.copy(d.p); o.rotation.set(t * 5 + d.g, t * 3 + d.g, 0); o.scale.setScalar(1); o.updateMatrix();
        this.confeti.setMatrixAt(i, o.matrix);
      });
      this.confeti.instanceMatrix.needsUpdate = true;
      if (this.vidaConfeti < 0) this.confeti.visible = false;
    }
    // Cámara que flota apenas
    if (!this.camaraLibre) {
      this.camara.position.set(Math.sin(t * .21) * .28, this.mira + .35 + Math.sin(t * .33) * .05, this.lejos);
      this.camara.lookAt(0, this.mira, 0);
    }
    this.render.render(this.escena, this.camara);
  }
}
