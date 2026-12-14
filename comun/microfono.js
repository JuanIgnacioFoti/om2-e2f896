// El micrófono: en cada cuadro dice qué nota se está cantando.
import { detectarNota, VOLUMEN_MIN } from './voz.js';

const ES_IPHONE = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export class Microfono {
  constructor(audio) {
    this.audio = audio;
    this.analizador = audio.createAnalyser();
    this.analizador.fftSize = 2048;
    this.muestras = new Float32Array(2048);
    this.volumenMin = VOLUMEN_MIN;
    this.auriculares = false;
    this.nota = { midi: null, volumen: 0 };
    this.oidos = [];
  }

  /** En el iPhone el parlante tapa a la voz, así que hace falta cancelar el eco. En la compu eso se come la voz. */
  async abrir() {
    const cancelar = ES_IPHONE && !this.auriculares;
    if (this.flujo && this.cancelando === cancelar) return;
    this.flujo?.getTracks().forEach((t) => t.stop());
    this.filtro?.disconnect();
    this.cancelando = cancelar;
    this.flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: cancelar, noiseSuppression: false, autoGainControl: false } });
    this.filtro = this.audio.createBiquadFilter();
    this.filtro.type = 'highpass';
    this.filtro.frequency.value = 85;
    this.audio.createMediaStreamSource(this.flujo).connect(this.filtro);
    this.filtro.connect(this.analizador);
  }

  escuchar() {
    this.analizador.getFloatTimeDomainData(this.muestras);
    this.nota = detectarNota(this.muestras, this.audio.sampleRate, this.volumenMin);
    if (this.midiendo) this.oidos.push(this.nota.volumen);
    return this.nota;
  }

  /** Durante la introducción se mide cuánto se cuela la música: de ahí para arriba es voz. */
  empezarMedicion() { this.midiendo = true; this.oidos = []; }
  terminarMedicion() {
    this.midiendo = false;
    const o = this.oidos.sort((a, b) => a - b);
    if (o.length) this.volumenMin = Math.max(VOLUMEN_MIN, Math.min(.02, o[o.length >> 1] * 1.4));
  }
}
