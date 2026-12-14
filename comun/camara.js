// La cámara y quién es quién: entrega el cuerpo de la izquierda y el de la derecha de la pantalla (en espejo).
import { PoseLandmarker } from './lib/vision_bundle.js';
import { repartir, P } from './baile.js';
import { Ventanas, medio } from './ventanas.js';

export const ES_CELU = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
const esperar = (s) => new Promise((ok) => setTimeout(ok, s * 1000));

export class Camara {
  constructor() {
    this.video = Object.assign(document.createElement('video'), { playsInline: true, muted: true, autoplay: true });
    this.video.setAttribute('playsinline', '');
    this.cuerpos = [null, null];
    this.jugadores = 2;
    this.porSegundo = 0;
    this.marcas = [];
    this.donde = '';
    this.fallas = 0;
    this.exposicionManual = false;
    this.ventanas = null;                          // dos detectores, uno por jugador (si el aparato puede)
    this.vistos = { total: 0, todos: 0 };          // en cuántos análisis estaban todos los que juegan
    addEventListener('pagehide', () => this.soltarExposicion());
  }

  get ancho() { return this.video.videoWidth || 16; }
  get alto() { return this.video.videoHeight || 9; }

  async abrir() {
    const flujo = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
    });
    this.video.srcObject = flujo;
    this.pista = flujo.getVideoTracks()[0];
    await this.video.play();
    this.#avisar();
  }

  /** Antes de cada show: se olvida de los de antes. */
  reiniciar(jugadores) {
    this.jugadores = jugadores;
    this.cuerpos = [null, null];
    this.ventanas?.reiniciar();
  }

  #avisar() {
    if (!('requestVideoFrameCallback' in this.video)) { this.sinAviso = true; return; }
    this.video.requestVideoFrameCallback(() => { this.nueva = true; this.imagenes = (this.imagenes || 0) + 1; this.#avisar(); });
  }

  /** Se puede llamar varias veces: carga una sola. */
  cargarDetector() { return this.cargando ??= this.#cargar().catch((e) => { this.cargando = null; throw e; }); }

  async #cargar() {
    const modelo = ES_CELU ? 'lite' : 'full';
    try {
      const w = new Worker(new URL('./detector.js', import.meta.url), { type: 'module' });
      const listo = await new Promise((ok, mal) => {
        const reloj = setTimeout(() => mal(new Error('tardó demasiado')), 45000);
        w.onmessage = ({ data }) => { clearTimeout(reloj); if (data.nota) console.warn('Va un solo detector:', data.nota); else data.listo ? ok(data) : mal(new Error(data.error)); };
        w.onerror = (e) => { clearTimeout(reloj); mal(new Error(e.message || 'no cargó')); };
        w.postMessage({ modelo, dobles: new URLSearchParams(location.search).get('detector') !== 'uno' });
      });
      this.donde = `segundo plano ${listo.listo}${listo.dobles ? ' x2' : ''}`;
      if (listo.dobles) this.ventanas = new Ventanas();
      w.onmessage = ({ data }) => {
        if (data.aviso) {
          console.warn(data.aviso);
          if (++this.fallas === 4) { w.terminate(); this.ocupado = false; this.#enPrimerPlano(modelo); }
          return;
        }
        this.ocupado = false;
        this.#recibir(this.partes ? this.ventanas.recibir(data.cuerpos, this.partes) : data.cuerpos, data.demora);
      };
      this.detectar = async () => {
        this.ocupado = true;
        try {
          const v = this.video, W = v.videoWidth, partes = this.ventanas && this.jugadores === 2 ? this.ventanas.partes() : null;
          const imagenes = await Promise.all(partes ? partes.map(({ x, w: ancho }) => createImageBitmap(v, Math.round(x * W), 0, Math.round(ancho * W), v.videoHeight)) : [createImageBitmap(v)]);
          this.partes = partes;
          w.postMessage({ imagenes, t: performance.now() }, imagenes);
        } catch { this.ocupado = false; }
      };
    } catch (e) {
      console.warn('El detector va en primer plano:', e.message);
      await this.#enPrimerPlano(modelo);
    }
  }

  async #enPrimerPlano(modelo) {
    this.detectar = this.ventanas = this.partes = null;
    const base = new URL('./lib/wasm/', import.meta.url).href;
    let d = null;
    for (const delegate of ['GPU', 'CPU']) {
      try {
        d = await PoseLandmarker.createFromOptions(
          { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' },
          { baseOptions: { modelAssetPath: new URL(`./modelos/pose_${modelo}.task`, import.meta.url).href, delegate }, runningMode: 'VIDEO', numPoses: 2 });
        this.donde = `primer plano ${delegate}`;
        break;
      } catch (x) { if (delegate === 'CPU') throw x; }
    }
    this.detectar = () => {
      const t = performance.now();
      this.#recibir(d.detectForVideo(this.video, t).landmarks, performance.now() - t);
    };
  }

  /** Con poca luz la cámara baja a 10 cuadros: se le pide una exposición más corta. */
  async ajustarLuz() {
    if (this.sinAviso) return;
    const medir = async (s) => { const a = this.imagenes || 0; await esperar(s); return ((this.imagenes || 0) - a) / s; };
    const puede = this.pista.getCapabilities?.() ?? {};
    if (await medir(1) >= 20 || !puede.exposureMode?.includes('manual') || !puede.exposureTime) return;
    for (const ms of [30, 15]) {
      const exposureTime = Math.max(puede.exposureTime.min, Math.min(puede.exposureTime.max, ms * 10));
      try { await this.pista.applyConstraints({ advanced: [{ exposureMode: 'manual', exposureTime }] }); } catch { return; }
      this.exposicionManual = true;
      await esperar(.4);
      if (await medir(1) >= 20) return;
    }
  }

  soltarExposicion() {
    if (!this.exposicionManual) return;
    this.exposicionManual = false;
    this.pista?.applyConstraints({ advanced: [{ exposureMode: 'continuous' }] }).catch(() => {});
  }

  /** Se llama en cada cuadro del juego. Analiza a lo sumo unas 24 imágenes por segundo. */
  mirar(ahora) {
    if (!this.detectar || this.ocupado || this.video.readyState < 2) return;
    if (this.sinAviso ? this.video.currentTime === this.ultimo : !this.nueva) return;
    if (ahora - (this.anterior || 0) < (ES_CELU ? 45 : 30)) return;
    this.anterior = ahora;
    this.nueva = false;
    this.ultimo = this.video.currentTime;
    this.detectar();
  }

  #recibir(crudos, demora) {
    const ahora = performance.now();
    this.demora = demora;
    this.marcas.push(ahora);
    while (ahora - this.marcas[0] > 1000) this.marcas.shift();
    this.porSegundo = this.marcas.length;
    this.cuerpos = elegir(crudos, this.jugadores, this.cuerpos);
    this.vistos.total++;
    if (this.cuerpos.filter(Boolean).length >= this.jugadores) this.vistos.todos++;
    this.alDetectar?.(this.cuerpos);
  }
}

const tamano = (p) => Math.hypot((p[P.hombroI].x + p[P.hombroD].x - p[P.caderaI].x - p[P.caderaD].x) / 2,
  (p[P.hombroI].y + p[P.hombroD].y - p[P.caderaI].y - p[P.caderaD].y) / 2);

/**
 * Decide quién es cada uno. Descarta cuerpos muy chicos (gente de fondo, un póster) y, si se ve a uno solo,
 * lo deja en el lado donde estaba aunque cruce el medio. Con un jugador, devuelve [cuerpo, null].
 */
export function elegir(crudos, jugadores, antes) {
  const grande = Math.max(0, ...crudos.map(tamano));
  const lista = crudos.filter((c) => tamano(c) > grande * .35);
  if (jugadores === 1) {
    if (!lista.length) return [null, null];
    const ref = antes[0] ? medio(antes[0]) : .5;
    lista.sort((a, b) => (Math.abs(medio(a) - ref) - tamano(a)) - (Math.abs(medio(b) - ref) - tamano(b)));
    return [lista[0], null];
  }
  const r = repartir(lista);
  const solo = r[0] && r[1] ? null : r[0] || r[1];
  if (solo && antes.filter(Boolean).length) {
    const d = antes.map((a) => (a ? Math.abs(medio(a) - medio(solo)) : 9));
    if (Math.min(...d) < .15) return d[0] <= d[1] ? [solo, null] : [null, solo];
  }
  return r;
}
