// Música y sonidos, todo con WebAudio: temas sintetizados o un archivo de audio, y las voces del público.
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export class Musica {
  constructor(audio) {
    this.audio = audio;
    this.general = audio.createDynamicsCompressor();
    this.general.threshold.value = -14;
    this.general.connect(audio.destination);
    this.ruido = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.sonando = false;
  }

  // ---------- Tocar una canción ----------

  /** cancion: { dura, eventos: [{ t, tocar }] } o { dura, audio: AudioBuffer, desde }. */
  empezar(cancion, espera = .3) {
    this.parar();
    this.bus = this.audio.createGain();
    this.bus.connect(this.general);
    this.inicio = this.audio.currentTime + espera;
    this.sonando = true;
    if (cancion.audio) {
      this.fuente = this.audio.createBufferSource();
      this.fuente.buffer = cancion.audio;
      this.fuente.connect(this.bus);
      this.fuente.start(this.inicio, cancion.desde || 0, cancion.dura + 1);
      return;
    }
    let k = 0;
    const eventos = cancion.eventos(this);
    const programar = () => {
      const hasta = this.t + 1.5;
      while (k < eventos.length && eventos[k].t < hasta) { eventos[k].tocar(this.inicio + eventos[k].t); k++; }
    };
    programar();
    this.reloj = setInterval(programar, 200);
  }

  parar(fundido = .05) {
    clearInterval(this.reloj);
    if (this.bus) {
      const b = this.bus, ahora = this.audio.currentTime;
      b.gain.setValueAtTime(b.gain.value, ahora);
      b.gain.linearRampToValueAtTime(0, ahora + fundido);
      setTimeout(() => b.disconnect(), fundido * 1000 + 60);
    }
    this.bus = null;
    this.sonando = false;
  }

  /** Segundos de canción que se están oyendo ahora. */
  get t() { return this.audio.currentTime - this.inicio; }

  // ---------- Instrumentos ----------

  nota(midi, cuando, dura, volumen, { tipo = 'triangle', corte = 0, ataque = .012, salida = this.bus, desafina = 0 } = {}) {
    const a = this.audio, g = a.createGain(), o = a.createOscillator();
    o.type = tipo;
    o.frequency.value = hz(midi);
    o.detune.value = desafina;
    g.gain.setValueAtTime(0, cuando);
    g.gain.linearRampToValueAtTime(volumen, cuando + ataque);
    g.gain.setTargetAtTime(volumen * .55, cuando + ataque, dura * .4);
    g.gain.setTargetAtTime(0, cuando + dura, .04);
    let x = o;
    if (corte) {
      const f = a.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = 2;
      f.frequency.setValueAtTime(corte * 2.2, cuando);
      f.frequency.setTargetAtTime(corte, cuando, .09);
      o.connect(f);
      x = f;
    }
    x.connect(g).connect(salida);
    o.start(cuando);
    o.stop(cuando + dura + .3);
  }

  soplido(cuando, dura, volumen, tipo, frecuencia, q = 1, salida = this.bus) {
    const a = this.audio, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = this.ruido;
    f.type = tipo;
    f.frequency.value = frecuencia;
    f.Q.value = q;
    g.gain.setValueAtTime(volumen, cuando);
    g.gain.exponentialRampToValueAtTime(.0008, cuando + dura);
    s.connect(f).connect(g).connect(salida);
    s.start(cuando, Math.random());
    s.stop(cuando + dura + .02);
  }

  bombo(cuando, volumen = .75) {
    const a = this.audio, o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(150, cuando);
    o.frequency.exponentialRampToValueAtTime(44, cuando + .13);
    g.gain.setValueAtTime(volumen, cuando);
    g.gain.exponentialRampToValueAtTime(.001, cuando + .26);
    o.connect(g).connect(this.bus);
    o.start(cuando);
    o.stop(cuando + .28);
  }

  palma(cuando, volumen = .3) { for (const d of [0, .011, .024]) this.soplido(cuando + d, .13, volumen, 'bandpass', 1500, .9); }
  platillo(cuando, volumen = .07) { this.soplido(cuando, .05, volumen, 'highpass', 8200); }
  cascabel(cuando, volumen = .05) {
    this.soplido(cuando, .11, volumen, 'bandpass', 6800, 6);
    this.soplido(cuando + .012, .09, volumen * .8, 'bandpass', 9300, 8);
  }

  // ---------- Público y avisos ----------

  festejar(fuerza = 1) {
    const a = this.audio, t = a.currentTime, g = a.createGain();
    g.connect(this.general);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.20 * fuerza, t + .18);
    g.gain.setTargetAtTime(0, t + .9 + fuerza * .7, .45);
    for (const [f, q] of [[900, .7], [1700, .9], [2900, 1.2]]) {
      const s = a.createBufferSource(), b = a.createBiquadFilter();
      s.buffer = this.ruido; s.loop = true;
      b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
      s.connect(b).connect(g);
      s.start(t, Math.random());
      s.stop(t + 4);
    }
    for (let i = 0; i < 3 + fuerza * 4; i++) {       // chiflidos y "¡uuu!"
      const o = a.createOscillator(), v = a.createGain(), c = t + Math.random() * 1.1, f = 700 + Math.random() * 1300;
      o.type = 'sine';
      o.frequency.setValueAtTime(f, c);
      o.frequency.linearRampToValueAtTime(f * (1.3 + Math.random() * .5), c + .22);
      o.frequency.linearRampToValueAtTime(f * .9, c + .6);
      v.gain.setValueAtTime(0, c);
      v.gain.linearRampToValueAtTime(.018 * fuerza, c + .08);
      v.gain.linearRampToValueAtTime(0, c + .6);
      o.connect(v).connect(this.general);
      o.start(c);
      o.stop(c + .65);
    }
  }

  abuchear(fuerza = 1) {
    const a = this.audio, t = a.currentTime, g = a.createGain(), f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter();
    f1.type = 'bandpass'; f1.frequency.value = 330; f1.Q.value = 3;       // la "u"
    f2.type = 'lowpass'; f2.frequency.value = 850;
    f1.connect(g); f2.connect(g); g.connect(this.general);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.16 * fuerza, t + .3);
    g.gain.setTargetAtTime(0, t + 1.3, .3);
    for (let i = 0; i < 14; i++) {
      const o = a.createOscillator(), v = a.createGain(), f = 95 + Math.random() * 130, c = t + Math.random() * .25;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 1.1, c);
      o.frequency.linearRampToValueAtTime(f * .82, c + 1.7);
      v.gain.value = .12;
      o.connect(v); v.connect(f1); v.connect(f2);
      o.start(c);
      o.stop(c + 2.6);
    }
  }

  /** Una cajita de música, para la dedicatoria. */
  cajita() {
    const t = this.audio.currentTime + .4, paso = .3;
    [[60, 67, 72, 76, 79, 76, 72, 67], [57, 64, 69, 72, 76, 72, 69, 64], [53, 60, 65, 69, 72, 69, 65, 60], [55, 62, 67, 71, 74, 71, 67, 79], [60, 67, 72, 76, 84]].forEach((c, i) => c.forEach((m, k) => {
      this.nota(m + 12, t + (i * 8 + k) * paso, 1.5, k ? .05 : .08, { tipo: 'sine', salida: this.general });
    }));
  }

  /** El público pide otra: «¡O-tra! ¡O-tra!», con palmas. */
  pedirOtra(espera = 1.6, veces = 4) {
    const a = this.audio, t = a.currentTime + espera, g = a.createGain(), f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter(), dura = .84;
    f1.type = f2.type = 'bandpass'; f1.Q.value = 3; f2.Q.value = 5;
    f1.connect(g); f2.connect(g); g.connect(this.general);
    g.gain.setValueAtTime(0, 0);
    const tonos = Array.from({ length: 12 }, () => {
      const o = a.createOscillator(), v = a.createGain(), f = 130 * 2 ** (Math.round(Math.random()) + (Math.random() - .5) * .22);
      o.type = 'sawtooth';
      v.gain.value = .12;
      o.connect(v); v.connect(f1); v.connect(f2);
      o.start(t);
      o.stop(t + veces * dura + .3);
      return { o, f };
    });
    for (let k = 0; k < veces; k++) {
      // Cada sílaba: cuándo, cuánto dura, la boca (los dos tonos de la vocal) y qué tan agudo.
      for (const [d, largo, uno, dos, alto] of [[0, .24, 470, 850, 1], [.32, .34, 800, 1300, .89]]) {
        const c = t + k * dura + d;
        f1.frequency.setValueAtTime(uno, c); f2.frequency.setValueAtTime(dos, c);
        g.gain.setTargetAtTime(.8, c, .02);
        g.gain.setTargetAtTime(0, c + largo * .7, .04);
        for (const { o, f } of tonos) o.frequency.setValueAtTime(f * alto, c);
        for (let i = 0; i < 4; i++) this.soplido(c + Math.random() * .045, .11, .2, 'bandpass', 1200 + Math.random() * 900, .9, this.general);
      }
    }
  }

  tic(alto = false) { this.nota(alto ? 88 : 81, this.audio.currentTime, .07, .16, { salida: this.general }); }
  logro() { [72, 76, 79, 84].forEach((m, i) => this.nota(m, this.audio.currentTime + i * .075, .2, .13, { salida: this.general })); }
}
