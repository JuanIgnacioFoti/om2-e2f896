// El escenario: tarima, pantalla gigante con la cámara, luces, partículas, fuegos y público. Lo de alrededor lo pone cada decorado
// (ver decorados/todos.js): también cómo se viste el público, qué luces hay y si se tiran fuegos artificiales.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Muneco } from './muneco.js';
import { HUESOS } from './baile.js';
import { DECORADOS } from './decorados/todos.js';
import { juntar, sorteo, letrero } from './decorados/piezas.js';

const COLORES = ['#ff4d4d', '#ffc94d', '#4dff9a', '#5fb8ff', '#ff7ad9'];
const ANCHO_PANTALLA = 2.92, ALTO_PANTALLA = 1.6425;
const azar = (a, b) => a + Math.random() * (b - a);
const PIELES = ['#f6d3b8', '#e9b48f', '#c98e66', '#a86b47', '#7a4a2f', '#5a3624', '#f2c6a0', '#d9a27a'];
const PELOS = ['#2a1a14', '#5b3a22', '#c99a4b', '#1c1c24', '#8a4a2a', '#e3c27a', '#b8b8c0', '#a0522d', '#d4553f'];

// Cómo son las luces si el decorado no dice nada.
const LUCES = {
  frente: '#ffe6cc', fuerza: 13.5, relleno: '#ffd9c4', fuerzaRelleno: .9, costados: ['#ff5fa8', '#58b7ff'], fuerzaCostados: 30,
  haces: COLORES.slice(1), hacesFuerza: 1, ambiente: .34, exposicion: 1,
};
// Y el público.
const PUBLICO = {
  ropa: ['#7a3b6b', '#2f5d8a', '#3f7a5a', '#a8483f', '#5b4a9a', '#c08a3a'], brazos: 'ropa',
  peinados: { corto: 3, largo: 3, rodete: 1, pelado: 1, afro: 1 }, cabeza: { gorro: 2, nada: 1 }, colorCabeza: ['#d8323c'],
  extras: {}, colorExtras: {}, mano: { cual: 'vara', cuanto: 1 }, festejo: 'salta', semilla: 7,
};
const CARTELES_BUU = ['¿Y TAYLOR?', 'BUUU', '¿Y OLIVIA?', '¿?'];

function textura(n, pintar) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  pintar(c.getContext('2d'), n);
  return new THREE.CanvasTexture(c);
}

/** Elige una clave de { a: peso, b: peso }. */
const pesado = (r, pesos) => {
  const k = Object.entries(pesos), total = k.reduce((s, [, p]) => s + p, 0);
  let x = r() * total;
  for (const [nombre, p] of k) if ((x -= p) < 0) return nombre;
  return k[0][0];
};

export class Escenario {
  constructor({ liviano = false } = {}) {
    this.liviano = liviano;
    this.animo = .65;            // del público: 0 = abuchea, 1 = delira
    this.agachado = this.agachadoMeta = 0;      // cuánto baja el público, para que se vean las piernas de las que bailan
    // Para probar: ?animo=0 en la dirección deja al público fijo en ese ánimo.
    const fijo = new URLSearchParams(location.search).get('animo');
    this.animoFijo = fijo === null ? null : Number(fijo);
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
    this.muestra = new THREE.Object3D();
    this.#luces();
    this.#piso();
    this.#pantalla();
    this.#focos();
    this.#aire();
    this.#publico();
    this.#confeti();
    this.#fuegos();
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
    this.#vestir();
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
    const r = this.relleno = new THREE.DirectionalLight('#ffd9c4', .9);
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
    // El foco que sigue a quien canta: un haz desde arriba y un círculo de luz en el piso.
    const haz = new THREE.ConeGeometry(.62, 4, 32, 1, true), y = haz.attributes.position, tono = new Float32Array(y.count * 3);
    for (let k = 0; k < y.count; k++) tono.fill(y.getY(k) > 0 ? 1 : .35, k * 3, k * 3 + 3);
    haz.setAttribute('color', new THREE.BufferAttribute(tono, 3));
    haz.translate(0, 2, 0);
    const luz = (extra) => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, ...extra });
    this.seguidor = new THREE.Group();
    this.seguidor.add(new THREE.Mesh(haz, luz({ vertexColors: true, side: THREE.DoubleSide })), new THREE.Mesh(new THREE.CircleGeometry(.62, 40), luz()));
    this.seguidor.children[1].rotation.x = -Math.PI / 2;
    this.seguidor.children[1].position.y = .012;
    this.seguidor.visible = false;
    // Con 'ambas' hay un foco para cada una: el segundo comparte geometría y material con el primero.
    this.seguidores = [this.seguidor, this.seguidor.clone()];
    this.escena.add(...this.seguidores);
    this.tinte = { canta: null, meta: new THREE.Color(), color: new THREE.Color(), fuerza: 0 };
  }

  /** Tiñe el escenario con el color de quien canta ('ella', 'el' o 'ambas') y le pone el foco encima. Sin nadie, vuelven las luces del lugar. */
  tenir(canta, color) {
    this.tinte.canta = canta;
    if (!canta) return;
    this.tinte.meta.set(color);
    if (this.tinte.fuerza < .01) this.tinte.color.copy(this.tinte.meta);
  }

  #pintarLuces(dt) {
    const k = this.tinte, l = this.luces, va = 1 - Math.exp(-dt * 11);
    k.fuerza += ((k.canta ? 1 : 0) - k.fuerza) * (1 - Math.exp(-dt * 5));
    k.color.lerp(k.meta, va);
    const f = k.fuerza < .01 ? 0 : k.fuerza, mezcla = (donde, base, cuanto) => donde.set(base).lerp(k.color, cuanto * f);
    mezcla(this.rosa.color, l.costados[0], .95);
    mezcla(this.celeste.color, l.costados[1], .95);
    mezcla(this.relleno.color, l.relleno, .3);
    this.haces.forEach((h, i) => mezcla(h.material.color, l.haces[i % l.haces.length], .95));
    mezcla(this.tarima.color, this.decorado.tarima, .5);
    this.tarima.emissive.copy(k.color).multiplyScalar(.16 * f);
    if (['ella', 'el', 'ambas'].includes(k.canta)) this.ultimoFoco = k.canta;           // al apagarse, se queda donde estaba
    const a = this.ultimoFoco === 'ambas' ? ['ella', 'el'] : [this.ultimoFoco ?? 'ella'];
    this.seguidores.forEach((s, i) => {
      const m = f ? this[a[i]] : null;
      if (m) {
        // Recién prendido, aparece directo encima; si ya estaba, va hasta la otra.
        s.position.x = s.visible ? s.position.x + (m.raiz.position.x - s.position.x) * va : m.raiz.position.x;
        s.position.z = m.raiz.position.z;
      }
      s.visible = !!m;
    });
    if (!f) return;
    this.seguidor.children.forEach((x, i) => { x.material.color.copy(k.color); x.material.opacity = (i ? .5 : .2) * f; });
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
    const marco = this.marco = new THREE.Mesh(new THREE.BoxGeometry(3.06, 1.78, .1), new THREE.MeshStandardMaterial({ color: '#15102b', roughness: .4, metalness: .6 }));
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
    const c = this.lienzo.getContext('2d'), g = c.createLinearGradient(0, 0, 640, 360), [a, b] = this.decorado?.pantalla ?? ['#7a2a7e', '#2b3f9a'];
    this.renglones = renglones;
    g.addColorStop(0, a); g.addColorStop(1, b);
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

  // Foquitos: cada tira es una sola malla con todas las lamparitas y una nube de puntos para el brillo (dos llamadas a la placa).
  #focos() {
    this.tiras = [];
    this.geoFoco = new THREE.SphereGeometry(1, 10, 8);
    const n = this.liviano ? 22 : 36;
    this.aro = this.#ponerFocos(this.escena, Array.from({ length: n }, (_, i) => { const a = Math.PI * (i + .5) / n; return new THREE.Vector3(Math.cos(a) * 2.2, -.04, Math.sin(a) * 2.2); }), .034);
  }

  #ponerFocos(donde, puntos, radio, colores = COLORES) {
    const n = puntos.length, focos = new THREE.InstancedMesh(this.geoFoco, new THREE.MeshBasicMaterial({ toneMapped: false }), n);
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), o = this.muestra;
    const tira = { focos, base: [], donde, desfase: this.tiras.length };
    puntos.forEach((p, i) => {
      o.position.copy(p); o.rotation.set(0, 0, 0); o.scale.setScalar(radio); o.updateMatrix();
      focos.setMatrixAt(i, o.matrix);
      p.toArray(pos, i * 3);
      tira.base.push(new THREE.Color(colores[i % colores.length]));
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    tira.brillo = new THREE.Points(g, new THREE.PointsMaterial({ map: this.punto, size: radio * 9 * 3.4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    focos.frustumCulled = tira.brillo.frustumCulled = false;
    donde.add(focos, tira.brillo);
    this.tiras.push(tira);
    this.#pintarTira(tira, 0, 1);
    return tira;
  }

  #pintarTira(tira, pulso, fuerza) {
    const col = tira.brillo.geometry.attributes.color.array;
    tira.base.forEach((c, i) => {
      const f = ((i + Math.floor(pulso)) % 2 ? 1 : .4) * fuerza;
      this.tinta.copy(c);
      if (tira === this.aro) this.tinta.lerp(this.tinte.color, this.tinte.fuerza * .95);      // los foquitos del escenario también
      this.tinta.multiplyScalar(f);
      tira.focos.setColorAt(i, this.tinta);
      this.tinta.multiplyScalar(.75).toArray(col, i * 3);
    });
    tira.focos.instanceColor.needsUpdate = true;
    tira.brillo.geometry.attributes.color.needsUpdate = true;
  }

  /** Cambia el lugar del show: 'estadio', 'playa', 'tele' o 'nochebuena' (ver decorados/todos.js). */
  ponerDecorado(id) {
    const d = DECORADOS[id] ?? DECORADOS.estadio;
    if (this.decorado === d) return;
    const viejo = this.grupoDecorado;
    if (viejo) {
      this.tiras = this.tiras.filter((f) => f.donde !== viejo);
      viejo.traverse((o) => {
        if (o.geometry && o.geometry !== this.geoFoco) o.geometry.dispose();
        for (const m of [o.material ?? []].flat()) { if (m.map && m.map !== this.punto) m.map.dispose(); m.dispose(); }
      });
      viejo.removeFromParent();
    }
    this.decorado = d;
    const g = this.grupoDecorado = new THREE.Group();
    this.escena.add(g);
    this.escena.background.set(d.cielo);
    this.escena.fog.color.set(d.niebla[2] ?? d.cielo);
    [this.escena.fog.near, this.escena.fog.far] = d.niebla;
    this.suelo.color.set(d.suelo);
    this.suelo.roughness = d.sueloRugoso ?? .95;
    this.tarima.color.set(d.tarima);
    this.marco.material.color.set(d.marco ?? '#15102b');
    // Luces del lugar
    const l = this.luces = { ...LUCES, frente: d.luz ?? LUCES.frente, ...d.luces };
    this.frente.color.set(l.frente);
    this.frente.intensity = l.fuerza;
    this.relleno.color.set(l.relleno);
    this.relleno.intensity = l.fuerzaRelleno;
    this.rosa.color.set(l.costados[0]);
    this.celeste.color.set(l.costados[1]);
    this.haces.forEach((h, i) => h.material.color.set(l.haces[i % l.haces.length]));
    this.escena.environmentIntensity = l.ambiente;
    this.render.toneMappingExposure = l.exposicion;
    // Aire: nieve, arena con viento, polvito de estudio o nada.
    this.#ponerAire(d.aire ?? (d.nieve ? 'nieve' : null));
    this.aro.base = this.aro.base.map((_, i) => new THREE.Color((d.colores ?? COLORES)[i % (d.colores ?? COLORES).length]));
    this.#apagarFuegos();
    d.armar(g, {
      liviano: this.liviano, punto: this.punto, escenario: this,
      focos: (puntos, radio, colores) => this.#ponerFocos(g, puntos, radio, colores ?? d.colores),
    });
    this.#vestirPublico({ ...PUBLICO, ...d.publico });
    this.#vestir();
    if (this.renglones) this.cartel(...this.renglones);
  }

  #vestir() { for (const m of [this.ella, this.el]) m?.vestir(this.decorado.id); }

  // ---------- Aire: nieve, viento con arena, polvito ----------

  #aire() {
    const n = this.copos = this.liviano ? 180 : 420, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([azar(-5, 5), azar(-.5, 4.4), azar(-4, 3)], i * 3);
    this.geoNieve = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(this.geoNieve, new THREE.PointsMaterial({ map: this.punto, size: .06, transparent: true, depthWrite: false, opacity: .9 }));
    pts.frustumCulled = false;
    this.copitos = pts;
    this.escena.add(pts);
  }

  #ponerAire(tipo) {
    this.tipoAire = tipo;
    const m = this.copitos.material;
    this.copitos.visible = !!tipo;
    if (tipo === 'nieve') Object.assign(m, { size: .06, opacity: .9 }), m.color.set('#ffffff');
    if (tipo === 'viento') Object.assign(m, { size: .035, opacity: .55 }), m.color.set('#fff0cf');
    if (tipo === 'polvo') Object.assign(m, { size: .03, opacity: .35 }), m.color.set('#dfe6ff');
  }

  #moverAire(dt, t) {
    const p = this.geoNieve.attributes.position.array, tipo = this.tipoAire;
    if (!tipo) return;
    for (let k = 0; k < this.copos; k++) {
      const i = k * 3;
      if (tipo === 'nieve') {
        p[i + 1] -= (.16 + (k % 7) * .035) * dt;
        p[i] += Math.sin(t + k) * .0012;
        if (p[i + 1] < -.5) p[i + 1] = 4.4;
      } else if (tipo === 'viento') {
        // Ráfagas: la arena cruza rápido y baja de golpe cuando el viento afloja.
        const rafaga = 1.6 + Math.sin(t * .9) * .9 + Math.sin(t * 2.3 + k * .01) * .4;
        p[i] += (1.2 + (k % 5) * .35) * rafaga * dt;
        p[i + 1] += (Math.sin(t * 3 + k) * .25 - .05) * dt;
        if (p[i] > 5.5) { p[i] = -5.5; p[i + 1] = azar(-.5, 1.6); }
        if (p[i + 1] < -.5) p[i + 1] = 1.2;
      } else {
        p[i + 1] += Math.sin(t * .4 + k) * .04 * dt;
        p[i] += Math.cos(t * .3 + k * .7) * .04 * dt;
      }
    }
    this.geoNieve.attributes.position.needsUpdate = true;
  }

  // ---------- Público ----------
  // Cada persona tiene cuerpo, cabeza, dos brazos, peinado y lo que el lugar le ponga (sombrero, bufanda, flotador, celular…).
  // Todo va en InstancedMesh: una llamada a la placa por tipo de parte, sin importar cuánta gente haya.

  #publico() {
    const n = this.gente = this.liviano ? 36 : 64;
    const mat = (o) => new THREE.MeshStandardMaterial({ roughness: .75, ...o });
    const medio = (r, a = 14, b = 8) => new THREE.SphereGeometry(r, a, b, 0, Math.PI * 2, 0, Math.PI / 2);
    const g = {
      cuerpo: new THREE.CapsuleGeometry(.15, .3, 3, 10), cabeza: new THREE.SphereGeometry(.145, 14, 12),
      brazo: new THREE.CapsuleGeometry(.042, .25, 2, 8).translate(0, -.165, 0),
      melena: new THREE.CapsuleGeometry(.105, .17, 3, 10), rodete: new THREE.SphereGeometry(.068, 10, 8), jopo: new THREE.SphereGeometry(.1, 10, 8).scale(1.15, .75, 1.45),
      gorro: new THREE.ConeGeometry(.152, .27, 14), pompon: new THREE.SphereGeometry(.045, 8, 6),
      lana: juntar([medio(.155)], [new THREE.TorusGeometry(.152, .028, 6, 18), 0, 0, 0, Math.PI / 2]),
      sombrero: juntar([new THREE.CylinderGeometry(.23, .23, .018, 22)], [new THREE.CylinderGeometry(.11, .135, .12, 16), 0, .065, 0]),
      gorra: juntar([medio(.152)], [new THREE.BoxGeometry(.2, .016, .15), 0, .006, -.18]),
      orejeras: juntar([new THREE.TorusGeometry(.152, .016, 6, 14, Math.PI)], [new THREE.SphereGeometry(.058, 10, 8), -.152, 0, 0], [new THREE.SphereGeometry(.058, 10, 8), .152, 0, 0]),
      lentes: juntar([new THREE.CylinderGeometry(.055, .055, .016, 14), -.062, 0, 0], [new THREE.CylinderGeometry(.055, .055, .016, 14), .062, 0, 0], [new THREE.BoxGeometry(.04, .012, .014)], [new THREE.BoxGeometry(.012, .012, .13), -.118, 0, .065], [new THREE.BoxGeometry(.012, .012, .13), .118, 0, .065]),
      flotador: new THREE.TorusGeometry(.18, .065, 8, 20).rotateX(Math.PI / 2),
      bufanda: juntar([new THREE.TorusGeometry(.105, .046, 8, 16), 0, 0, 0, Math.PI / 2], [new THREE.BoxGeometry(.085, .26, .035), .05, -.14, .115, .12, 0, .1]),
      cuello: new THREE.TorusGeometry(.098, .028, 6, 16).rotateX(Math.PI / 2),
      vara: new THREE.CapsuleGeometry(.012, .16, 2, 6), celu: new THREE.BoxGeometry(.06, .11, .014), bengala: new THREE.CylinderGeometry(.006, .006, .24, 4),
    };
    const brillante = new THREE.MeshBasicMaterial({ toneMapped: false });
    const materiales = { lentes: mat({ roughness: .2, metalness: .4 }), vara: brillante, flotador: mat({ roughness: .35 }), celu: mat({ roughness: .3, metalness: .5 }), bengala: mat({ color: '#666' }) };
    this.partes = {};
    for (const [k, geo] of Object.entries(g)) {
      const m = this.partes[k] = new THREE.InstancedMesh(geo, materiales[k] ?? mat({}), k === 'brazo' ? n * 2 : n);
      m.frustumCulled = false;
      m.count = 0;
      m.setColorAt(0, new THREE.Color());
      this.escena.add(m);
    }
    // Carteles de abucheo (se ven solo cuando abuchean).
    this.carteles = CARTELES_BUU.map((texto, i) => {
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.42, .24), new THREE.MeshBasicMaterial({ map: letrero(texto, { fondo: ['#fff7e0', '#ffe14d', '#e9f3ff', '#ffd0e4'][i], tinta: '#2a1a3a', ancho: 256, alto: 146, borde: '#2a1a3a', redondeo: 18 }), transparent: true }), n);
      m.frustumCulled = false; m.count = 0;
      this.escena.add(m);
      return m;
    });
    // Brillo de lo que tienen en la mano (celulares, bengalas, varitas).
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const gb = new THREE.BufferGeometry();
    gb.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    gb.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.brilloMano = new THREE.Points(gb, new THREE.PointsMaterial({ map: this.punto, size: .5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.brilloMano.frustumCulled = false;
    this.escena.add(this.brilloMano);
    // Dónde está cada uno: 4 filas, la 0 pegada a la tarima.
    const r = sorteo(3);
    this.lugares = Array.from({ length: n }, (_, i) => {
      const fila = i % 4, x = (Math.floor(i / 4) + .5 + (fila % 2) * .5) / (n / 4) * 2 - 1;
      return { x: x * (2.3 - fila * .12) + r.entre(-.07, .07), z: 2.55 + fila * .36 + r.entre(-.04, .04), y: .50 + fila * .03 + r.entre(-.06, .05), f: r.entre(0, 6), s: i % 2 ? 1 : -1, ganas: r.entre(.6, 1.2), fila };
    });
  }

  /** Viste al público para el lugar (lo pide el decorado en «publico»). Sale siempre igual para el mismo lugar. */
  #vestirPublico(c) {
    const r = sorteo(c.semilla), k = new THREE.Color(), listas = {}, cuantosCartel = CARTELES_BUU.map(() => 0);
    for (const p of Object.keys(this.partes)) listas[p] = [];
    const agregar = (parte, i, color) => { const l = listas[parte]; this.partes[parte].setColorAt(l.length, k.set(color)); l.push(i); return l.length - 1; };
    const pieles = c.piel ?? PIELES, pelos = c.pelo ?? PELOS;
    this.festejo = c.festejo;
    const col = this.brilloMano.geometry.attributes.color.array;
    col.fill(0);
    this.lugares.forEach((l, i) => {
      const lugar = l.donde = {}, piel = r.uno(pieles), pelo = r.uno(pelos), ropa = r.uno(c.ropa);
      l.alto = r.entre(.82, 1.18); l.ancho = r.entre(.85, 1.3); l.cabeza = r.entre(.92, 1.06);
      if (r() < .12) { l.alto = .72; l.ancho = .8; l.cabeza = .95; }              // algún chico
      l.peinado = pesado(r, c.peinados);
      lugar.cuerpo = agregar('cuerpo', i, ropa);
      lugar.cabeza = agregar('cabeza', i, l.peinado === 'pelado' ? piel : pelo);
      if (l.peinado === 'afro') l.cabeza *= 1.3;
      lugar.brazo = listas.brazo.length;
      for (const _ of [0, 1]) agregar('brazo', i, c.brazos === 'piel' ? piel : ropa);
      if (l.peinado === 'largo') lugar.melena = agregar('melena', i, pelo);
      if (l.peinado === 'rodete') lugar.rodete = agregar('rodete', i, pelo);
      if (l.peinado === 'jopo') lugar.jopo = agregar('jopo', i, pelo);
      l.sombrero = pesado(r, c.cabeza);
      const colorCabeza = r.uno(c.colorCabeza ?? ['#d8323c']);
      if (l.sombrero !== 'nada') lugar[l.sombrero] = agregar(l.sombrero, i, colorCabeza);
      if (l.sombrero === 'gorro' || l.sombrero === 'lana') lugar.pompon = agregar('pompon', i, l.sombrero === 'lana' ? r.uno(['#ffffff', '#ffd23f', '#ff6b8a']) : '#ffffff');
      for (const [extra, chance] of Object.entries(c.extras)) if (r() < chance && !(extra === 'lentes' && l.sombrero !== 'nada')) lugar[extra] = agregar(extra, i, r.uno(c.colorExtras[extra] ?? ['#1b1b22']));
      l.mano = c.mano && r() < c.mano.cuanto ? c.mano.cual : null;
      if (l.mano) {
        const brillo = { vara: COLORES[i * 3 % 5], celu: '#ffffff', bengala: '#ffd27a' }[l.mano];
        lugar.mano = agregar(l.mano, i, l.mano === 'celu' ? '#22222a' : brillo);
        k.set(brillo).multiplyScalar(l.mano === 'vara' ? .35 : 1).toArray(col, i * 3);
      }
      // Algunos de las primeras filas, a los costados (para no tapar el centro), tienen un cartelito para cuando abuchean.
      l.cartel = l.fila <= 1 && Math.abs(l.x) > .8 && i % 3 === 0 ? Math.floor(i / 3) % CARTELES_BUU.length : -1;
      if (l.cartel >= 0) { lugar.cartel = cuantosCartel[l.cartel]; cuantosCartel[l.cartel]++; }
      l.subeFlotador = lugar.flotador !== undefined && l.fila <= 1 && r() < .6;
    });
    for (const [p, l] of Object.entries(listas)) {
      if (!this.partes[p]) continue;
      this.partes[p].count = l.length;
      this.partes[p].visible = l.length > 0;
      if (this.partes[p].instanceColor) this.partes[p].instanceColor.needsUpdate = true;
    }
    this.carteles.forEach((m, j) => { m.count = cuantosCartel[j]; });
    this.brilloMano.material.size = c.mano?.cual === 'celu' ? .55 : c.mano?.cual === 'bengala' ? .7 : .35;
    this.brilloMano.geometry.attributes.color.needsUpdate = true;
  }

  #moverPublico(t, pulso, beat, a) {
    const o = this.muestra, feliz = Math.max(0, (a - .3) / .7), enojo = Math.max(0, (.35 - a) / .35), loco = Math.max(0, (a - .8) / .2);
    const P = this.partes, mano = this.brilloMano.geometry.attributes.position.array, v = new THREE.Vector3(), e = new THREE.Euler();
    const pon = (malla, k, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
      if (k === undefined) return;
      o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix();
      malla.setMatrixAt(k, o.matrix);
    };
    const aplaude = this.festejo === 'aplaude';
    this.lugares.forEach((l, i) => {
      const d = l.donde;
      // Saltan con el ritmo; los más locos saltan más alto cuando deliran.
      const salto = aplaude ? beat * .03 * feliz : beat * (.11 + .1 * loco) * feliz * l.ganas;
      const niega = Math.sin(t * 9 + l.f) * .035 * enojo;
      const x = l.x + Math.sin(pulso * Math.PI / 2 + l.f * .15) * .04 * feliz + niega * .5;
      const yc = -.62 + l.y + salto - this.agachado, arriba = yc + .3 * l.alto, yh = arriba + .1 * l.cabeza, z = l.z, ch = l.cabeza, hx = x + niega;
      const ladea = enojo * Math.sin(l.f) * .25;    // cabeza de costado, como diciendo «¿qué es esto?»
      pon(P.cuerpo, d.cuerpo, x, yc, z, 0, 0, 0, l.ancho, l.alto, l.ancho * .9);
      pon(P.cabeza, d.cabeza, hx, yh, z, 0, 0, ladea, ch);
      pon(P.melena, d.melena, hx, yh - .1 * ch, z + .06, 0, 0, ladea * .5, ch);
      pon(P.rodete, d.rodete, hx, yh + .1 * ch, z + .08, 0, 0, 0, ch);
      pon(P.jopo, d.jopo, hx, yh + .1 * ch, z - .02, 0, 0, 0, ch);
      pon(P.gorro, d.gorro, hx + .01, yh + .12 * ch, z, 0, 0, -.12 + ladea, ch);
      pon(P.pompon, d.pompon, hx + (d.gorro !== undefined ? .04 : 0), yh + (d.gorro !== undefined ? .26 : .17) * ch, z, 0, 0, 0, ch);
      pon(P.lana, d.lana, hx, yh + .01, z, 0, 0, ladea, ch);
      pon(P.sombrero, d.sombrero, hx, yh + .09 * ch, z, .08, 0, ladea + Math.sin(t * 2.2 + l.f) * .05, ch);
      pon(P.gorra, d.gorra, hx, yh + .02 * ch, z, 0, l.f > 3 ? Math.PI : 0, ladea, ch);
      pon(P.orejeras, d.orejeras, hx, yh + .02, z, 0, 0, ladea, ch);
      pon(P.lentes, d.lentes, hx, yh + .115 * ch, z + .045, .75, 0, ladea, ch);
      pon(P.bufanda, d.bufanda, x, arriba - .02, z, 0, 0, 0, l.ancho * .95);
      pon(P.cuello, d.cuello, x, arriba - .01, z, 0, 0, 0, l.ancho * .95);
      // Flotador: a la cintura o, cuando deliran, arriba de la cabeza.
      if (d.flotador !== undefined) {
        const sube = l.subeFlotador ? Math.min(1, feliz * 1.6) : 0;
        pon(P.flotador, d.flotador, x, yc - .03 + sube * (yh - yc + .3 + beat * .05), z, sube * .3, 0, sube * Math.sin(t * 4 + l.f) * .3, l.ancho * (1 - sube * .25));
      }
      // Brazos. Feliz: arriba y agitando. Aplauden: adelante. Enojados: con el cartel arriba o cruzados.
      const tieneCartel = l.cartel >= 0 && enojo > .02;
      for (const s of [-1, 1]) {
        let rz, rx = 0;
        if (tieneCartel) { rz = s * (2.75 - .25 * (1 - enojo)); }
        else if (aplaude) { rz = s * (.35 + .2 * Math.abs(Math.sin(t * 9 + l.f))) * (.3 + feliz); rx = .9 * (.4 + feliz * .6); }
        else {
          const arribaB = Math.min(1, feliz * l.ganas * 1.3) * (s > 0 || l.ganas > .85 || loco > .3 ? 1 : .35);
          rz = s * (.12 + arribaB * (2.2 + Math.sin(pulso * Math.PI + l.f + s) * .35)) - s * enojo * .55;
          rx = enojo * .9;
        }
        const hombroX = x + s * .14 * l.ancho, hombroY = arriba - .06;
        pon(P.brazo, d.brazo + (s > 0 ? 1 : 0), hombroX, hombroY, z, rx, 0, rz, 1, l.alto * .95, 1);
        if (s > 0) {
          v.set(0, -.36 * l.alto * .95, 0).applyEuler(e.set(rx, 0, rz));
          const mx = hombroX + v.x, my = hombroY + v.y, mz = z + v.z;
          if (d.mano !== undefined) {
            const k = l.mano;
            pon(P[k], d.mano, mx, my + (k === 'bengala' ? .1 : .04), mz, 0, 0, Math.sin(t * 5 + l.f) * .3 * feliz);
            const prende = l.mano === 'celu' ? Math.min(1, Math.max(0, feliz * 1.5 - .2)) : feliz > .05 ? 1 : 0;
            mano[i * 3] = mx; mano[i * 3 + 1] = (prende ? my + (k === 'bengala' ? .22 : .06) : -50); mano[i * 3 + 2] = mz + .02;
          }
          if (tieneCartel) {
            const sube = Math.min(1, enojo * 2);
            const m = this.carteles[l.cartel];
            o.position.set(x, my + .05 - (1 - sube) * .5, z + .05); o.rotation.set(0, 0, Math.sin(t * 3 + l.f) * .12); o.scale.setScalar(sube * .8); o.updateMatrix();
            m.setMatrixAt(d.cartel, o.matrix);
          }
        }
      }
    });
    for (const p of Object.values(P)) p.instanceMatrix.needsUpdate = true;
    for (const m of this.carteles) { m.instanceMatrix.needsUpdate = true; m.visible = enojo > .02; }
    this.brilloMano.geometry.attributes.position.needsUpdate = true;
  }

  // ---------- Confeti y fuegos artificiales ----------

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
    this.festejo3 = 3.5;            // unos segundos de fuegos seguidos
  }

  // Partículas para fuegos artificiales (en el cielo) o chispas (bengalas de escenario, adentro). Una sola nube de puntos.
  #fuegos() {
    const n = this.chispas = this.liviano ? 260 : 520;
    const g = new THREE.BufferGeometry();
    this.posF = new Float32Array(n * 3).fill(-100);
    this.colF = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.posF, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.colF, 3));
    this.nubeFuegos = new THREE.Points(g, new THREE.PointsMaterial({ map: this.punto, size: .34, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
    this.nubeFuegos.frustumCulled = false;
    this.escena.add(this.nubeFuegos);
    this.velF = new Float32Array(n * 3);
    this.vidaF = new Float32Array(n);
    this.largoF = new Float32Array(n);
    this.tipoF = new Uint8Array(n);       // 0 nada, 1 cohete, 2 chispa
    this.baseF = new Float32Array(n * 3);
    this.proximoFuego = 0;
    this.libreF = 0;
  }

  #apagarFuegos() {
    if (!this.tipoF) return;
    this.tipoF.fill(0); this.posF.fill(-100); this.colF.fill(0);
    this.festejo3 = 0;
  }

  #chispa(x, y, z, vx, vy, vz, vida, color, tipo = 2) {
    const n = this.chispas;
    for (let k = 0; k < n; k++) {
      const i = (this.libreF + k) % n;
      if (this.tipoF[i]) continue;
      this.libreF = (i + 1) % n;
      this.posF.set([x, y, z], i * 3); this.velF.set([vx, vy, vz], i * 3);
      this.vidaF[i] = this.largoF[i] = vida; this.tipoF[i] = tipo;
      this.tinta.set(color).toArray(this.baseF, i * 3);
      return i;
    }
    return -1;
  }

  /** Una explosión de fuegos artificiales. También la pueden usar los decorados. */
  explotar(x, y, z, color = COLORES[Math.floor(Math.random() * 5)], cuantas = this.liviano ? 34 : 60, fuerza = 1.6) {
    const otro = COLORES[Math.floor(Math.random() * 5)];
    for (let k = 0; k < cuantas; k++) {
      const u = azar(-1, 1), a = azar(0, Math.PI * 2), r = Math.sqrt(1 - u * u), f = fuerza * azar(.85, 1.05);
      this.#chispa(x, y, z, Math.cos(a) * r * f, u * f, Math.sin(a) * r * f * .5, azar(1.1, 1.7), k % 4 ? color : otro);
    }
  }

  #moverFuegos(dt, a) {
    const d = this.decorado.fuegos, n = this.chispas;
    // ¿Toca tirar? Cuando deliran, o unos segundos después del confeti.
    this.festejo3 = Math.max(0, (this.festejo3 ?? 0) - dt);
    const ganas = Math.max(this.festejo3 > 0 ? 1 : 0, (a - .78) / .22);
    if (d && ganas > 0) {
      this.proximoFuego -= dt * ganas;
      if (d.tipo === 'cielo' && this.proximoFuego < 0) {
        this.proximoFuego = azar(.5, 1.1) * (this.liviano ? 1.4 : 1);
        // Que exploten donde se vean: arriba de la pantalla gigante si hay lugar (celu parado) o a los costados (acostado).
        const z = d.z ?? -10, c = this.camara.position, lejos = c.z - z, tg = Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
        const arribaPantalla = c.y + (2.8 - c.y) * lejos / (c.z + 1.75), techo = c.y + lejos * tg * .82;
        const anchoPantalla = 1.6 * lejos / (c.z + 1.75), borde = lejos * tg * this.camara.aspect * .85;
        let x, y;
        if (techo - arribaPantalla > 1.1) { x = azar(-borde, borde) * .8; y = azar(arribaPantalla + .6, techo); }
        else { x = (Math.random() < .5 ? -1 : 1) * azar(Math.min(anchoPantalla + .9, borde - .4), borde); y = azar(Math.max(1.6, techo - 2.6), techo - .3); }
        this.#chispa(x * .92, y - 2.3, z, x * .08 / .65, 4.2, 0, .65, '#fff1c4', 1);
      }
      if (d.tipo === 'fuente') {
        for (const [x, y, z] of d.puntos) for (let k = 0; k < (this.liviano ? 1 : 2); k++) {
          if (Math.random() > ganas * .9) continue;
          this.#chispa(x + azar(-.03, .03), y, z, azar(-.35, .35), azar(2.4, 3.4), azar(-.3, .3), azar(.7, 1.1), Math.random() < .6 ? '#fff1b0' : '#ffb347');
        }
      }
    }
    const p = this.posF, v = this.velF, c = this.colF, b = this.baseF;
    let algo = false;
    for (let i = 0; i < n; i++) {
      const tipo = this.tipoF[i];
      if (!tipo) continue;
      algo = true;
      const j = i * 3;
      this.vidaF[i] -= dt;
      if (this.vidaF[i] <= 0) {
        const x = p[j], y = p[j + 1], z = p[j + 2];
        this.tipoF[i] = 0; c[j] = c[j + 1] = c[j + 2] = 0; p[j + 1] = -100;
        if (tipo === 1) this.explotar(x, y, z);
        continue;
      }
      if (tipo === 1) {                                           // el cohete sube y deja una estela finita
        p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; v[j + 1] -= 2 * dt;
        c[j] = b[j]; c[j + 1] = b[j + 1]; c[j + 2] = b[j + 2];
        continue;
      }
      v[j] *= 1 - dt * 1.4; v[j + 1] = v[j + 1] * (1 - dt * 1.4) - 1.6 * dt; v[j + 2] *= 1 - dt * 1.4;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      const vida = this.vidaF[i] / this.largoF[i], f = vida * (vida > .35 || Math.sin(i + this.t * 40) > 0 ? 1 : .2);
      c[j] = b[j] * f; c[j + 1] = b[j + 1] * f; c[j + 2] = b[j + 2] * f;
    }
    this.nubeFuegos.visible = algo;
    if (algo) { this.nubeFuegos.geometry.attributes.position.needsUpdate = this.nubeFuegos.geometry.attributes.color.needsUpdate = true; }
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
    const t = this.t, beat = Math.abs(Math.sin(pulso * Math.PI)), a = this.animoFijo ?? this.animo, l = this.luces;
    for (const m of [this.ella, this.el]) m?.mover(dt, pulso);
    this.#moverAire(dt, t);
    for (const tira of this.tiras) this.#pintarTira(tira, pulso + tira.desfase, .55 + .45 * Math.min(1, a * 1.4));
    this.#pintarLuces(dt);
    const s = Math.sin(pulso * Math.PI), sube = .75 + .35 * a;
    this.rosa.intensity = (l.fuerzaCostados + l.fuerzaCostados * .47 * s) * sube;
    this.celeste.intensity = (l.fuerzaCostados - l.fuerzaCostados * .47 * s) * sube;
    this.haces.forEach((h, i) => {
      h.rotation.z = Math.sin(pulso * Math.PI / 4 + i * 1.7) * (.42 + .2 * a);
      h.rotation.x = -.25 + Math.sin(pulso * Math.PI / 8 + i) * .2;
      h.material.opacity = (.04 + .11 * a * (.5 + .5 * beat)) * (l.hacesFuerza + this.tinte.fuerza * .6);
    });
    this.decorado.cuadro?.({ t, dt, pulso, animo: a, beat, aspecto: this.camara.aspect, escenario: this });
    this.agachado += (this.agachadoMeta - this.agachado) * (1 - Math.exp(-dt * 3));
    this.#moverPublico(t, pulso, beat, a);
    this.#moverFuegos(dt, a);
    const o = this.muestra;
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
    // Cámara que flota apenas (cada lugar tiene su vaivén).
    if (!this.camaraLibre) {
      const c = this.decorado.camara ?? {}, va = c.vaiven ?? .28, ri = c.ritmo ?? 1;
      this.camara.position.set(Math.sin(t * .21 * ri) * va, this.mira + (c.alto ?? .35) + Math.sin(t * .33 * ri) * .05, this.lejos);
      this.camara.lookAt(0, this.mira, 0);
    }
    this.render.render(this.escena, this.camara);
  }
}
