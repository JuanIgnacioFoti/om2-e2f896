import { FilesetResolver, PoseLandmarker } from '../comun/lib/vision_bundle.js';
import { POSES, HUESOS, P, puntosPose, repartir, cuerpoEntero, palabra } from '../comun/baile.js';
import { MELODIA, ACORDES, notasEnSegundos, detectarNota, evaluarCanto, nombreNota, VOLUMEN_MIN } from '../comun/voz.js';

const $ = (id) => document.getElementById(id);
const video = $('video'), lienzo = $('lienzo'), ctx = lienzo.getContext('2d');
const url = new URLSearchParams(location.search);
const ES_CELU = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
const MODELO = url.get('modelo') || (ES_CELU ? 'lite' : 'full');
const ESPERA = Number(url.get('espera') ?? 8);      // segundos para alejarse
const BPM = 100, TIEMPO = 60 / BPM;
const COLORES = ['#ffc94d', '#7fe0ff'];

let detector = null, procesador = '', audio = null, mic = null, analizador = null, muestras = null, salida = null;
let cuerpos = [null, null], nota = { midi: null, volumen: 0 };
let hayCuadro = false, imagenes = 0, ultimoVideo = -1, marcas = [], demoras = [];
let dibujoExtra = null, alCuadro = null;
let volumenMin = VOLUMEN_MIN;            // se ajusta solo al ruido del lugar
let pista = null, luz = 0, exposicion = 'automática', porSegundoAntes = 0;
let soloCanto = false, r = null;
const SIMULAR = url.has('simular');      // canta la compu, para probar sin nadie

const esperar = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
const cartel = (t) => { $('cartel').textContent = t; };
const porciento = (x) => Math.round(x * 100);
const promedio = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);

// ---------- Arranque ----------

async function cargarDetector() {
  const base = new URL('../comun/lib/wasm/', import.meta.url).href;
  const archivos = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
  for (const delegate of ['GPU', 'CPU']) {
    try {
      detector = await PoseLandmarker.createFromOptions(archivos, {
        baseOptions: { modelAssetPath: new URL(`../comun/modelos/pose_${MODELO}.task`, import.meta.url).href, delegate },
        runningMode: 'VIDEO', numPoses: 2,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
      procesador = delegate;
      return;
    } catch (e) {
      console.warn('No anduvo con', delegate, e);
      if (delegate === 'CPU') throw e;
    }
  }
}

async function abrirMicrofono(cancelarEco) {
  if (mic) { mic.nodo.disconnect(); mic.flujo.getTracks().forEach((t) => t.stop()); mic = null; }
  const flujo = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: cancelarEco, noiseSuppression: false, autoGainControl: false },
  });
  // Saca zumbidos graves (ventilador, heladera) que no son voz.
  const nodo = audio.createBiquadFilter();
  nodo.type = 'highpass';
  nodo.frequency.value = 85;
  audio.createMediaStreamSource(flujo).connect(nodo);
  nodo.connect(analizador);
  mic = { flujo, nodo };
}

/** Cuántas imágenes por segundo entrega la cámara de verdad, y qué tan clara se ve (0 a 255). */
async function medirCamara(segundos) {
  const antes = imagenes, t = performance.now();
  await esperar(segundos);
  const chico = document.createElement('canvas');
  chico.width = 32; chico.height = 18;
  const c = chico.getContext('2d', { willReadFrequently: true });
  c.drawImage(video, 0, 0, 32, 18);
  const d = c.getImageData(0, 0, 32, 18).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) / 3;
  luz = s / (d.length / 4);
  return (imagenes - antes) / ((performance.now() - t) / 1000);
}

/**
 * Con poca luz la cámara alarga la exposición y baja a 10 cuadros. Acá se le pide una exposición corta:
 * se ve más oscuro, pero el baile se sigue bien. Al terminar vuelve a la automática (soltarCamara).
 */
async function ajustarCamara() {
  if (!AVISA) return;
  porSegundoAntes = await medirCamara(1.5);
  const puede = pista.getCapabilities?.() ?? {};
  if (porSegundoAntes >= 22 || !puede.exposureMode?.includes('manual') || !puede.exposureTime) return;
  const { min, max } = puede.exposureTime;                 // en décimas de milisegundo
  for (const ms of [30, 15]) {
    const tiempo = Math.max(min, Math.min(max, ms * 10));
    try { await pista.applyConstraints({ advanced: [{ exposureMode: 'manual', exposureTime: tiempo }] }); } catch { return; }
    exposicion = `${ms} ms`;
    await esperar(0.4);
    if (await medirCamara(1.2) >= 22) return;
  }
}
async function soltarCamara() {
  if (exposicion === 'automática') return;
  try { await pista.applyConstraints({ advanced: [{ exposureMode: 'continuous' }] }); } catch { /* ya está cerrada */ }
}
addEventListener('pagehide', soltarCamara);

async function arrancar(ev) {
  soloCanto = ev.currentTarget.id === 'solo-canto';
  $('arrancar').disabled = $('solo-canto').disabled = true;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no deja usar la cámara. Abrilo en Safari o en Chrome.');
    // El audio se crea con el toque, si no el iPhone no lo deja sonar.
    audio = new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    analizador = audio.createAnalyser();
    analizador.fftSize = 2048;
    muestras = new Float32Array(analizador.fftSize);
    salida = audio.createDynamicsCompressor();
    salida.connect(audio.destination);

    $('estado').textContent = 'Pidiendo permiso para la cámara y el micrófono…';
    const camara = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
    });
    video.srcObject = camara;
    await video.play();
    pista = camara.getVideoTracks()[0];
    esperarImagen();
    await abrirMicrofono(true);
    $('estado').textContent = 'Cargando el detector de cuerpos (unos 20 MB, la primera vez tarda)…';
    if (!detector) await cargarDetector();
    $('estado').textContent = 'Ajustando la cámara a la luz…';
    await ajustarCamara();
    navigator.wakeLock?.request('screen').catch(() => {});
    $('inicio').hidden = true;
    $('arriba').hidden = false;
    requestAnimationFrame(cuadro);
    await guion();
  } catch (e) {
    console.error(e);
    $('arrancar').disabled = $('solo-canto').disabled = false;
    $('inicio').hidden = false;
    $('final').hidden = true;
    $('estado').textContent = e.name === 'NotAllowedError'
      ? 'No diste permiso para la cámara o el micrófono. Habilitalos en el navegador y probá de nuevo.'
      : e.name === 'NotFoundError' ? 'No encontré una cámara o un micrófono conectados.'
      : 'No arrancó: ' + (e.message || e);
  }
}

// ---------- Cada cuadro ----------

// Avisa cuando la cámara trae una imagen nueva, para no analizar dos veces la misma.
const AVISA = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
function esperarImagen() {
  if (!AVISA) return;
  video.requestVideoFrameCallback(() => { hayCuadro = true; imagenes++; esperarImagen(); });
}

function cuadro() {
  requestAnimationFrame(cuadro);
  const ahora = performance.now();
  if (video.readyState >= 2 && (AVISA ? hayCuadro : video.currentTime !== ultimoVideo)) {
    hayCuadro = false;
    ultimoVideo = video.currentTime;
    const res = detector.detectForVideo(video, ahora);
    demoras.push(performance.now() - ahora);
    cuerpos = repartir(res.landmarks);
    marcas.push(ahora);
    while (marcas.length && ahora - marcas[0] > 1000) marcas.shift();
    if (r) {
      r.cuadros++;
      const n = cuerpos.filter(Boolean).length;
      if (n >= 1) r.conUno++;
      if (n === 2) r.conDos++;
      if (n && cuerpos.filter(Boolean).every(cuerpoEntero)) r.enteros++;
    }
  }
  analizador.getFloatTimeDomainData(muestras);
  nota = detectarNota(muestras, audio.sampleRate, volumenMin);
  alCuadro?.();
  dibujar();
  const n = cuerpos.filter(Boolean).length;
  $('dato-personas').textContent = n === 1 ? '1 persona' : `${n} personas`;
  $('dato-cuadros').textContent = `${marcas.length} por segundo`;
  $('dato-nota').textContent = nota.midi === null ? (nota.volumen < volumenMin ? 'silencio' : 'ruido') : nombreNota(nota.midi);
}

function dibujar() {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
  if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
  ctx.clearRect(0, 0, W, H);
  const vw = video.videoWidth || 16, vh = video.videoHeight || 9;
  const e = Math.min(W / vw, H / vh), w = vw * e, h = vh * e, x0 = (W - w) / 2, y0 = (H - h) / 2;
  ctx.save();
  ctx.translate(x0 + w, y0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, w, h);
  cuerpos.forEach((c, i) => {
    if (!c) return;
    ctx.strokeStyle = COLORES[i];
    ctx.lineWidth = Math.max(4, h * 0.011);
    ctx.lineCap = 'round';
    for (const [a, b] of HUESOS) {
      if (c[a].visibility < 0.5 || c[b].visibility < 0.5) continue;
      ctx.beginPath();
      ctx.moveTo(c[a].x * w, c[a].y * h);
      ctx.lineTo(c[b].x * w, c[b].y * h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(c[P.nariz].x * w, c[P.nariz].y * h, h * 0.03, 0, 7);
    ctx.stroke();
  });
  ctx.restore();
  dibujoExtra?.(W, H);
}

/** Muñequito con la pose pedida. (x, y) es el centro y t el tamaño. */
function dibujarPose(pose, x, y, t, color) {
  const punta = (px, py, g, largo) => [px + Math.cos(g * Math.PI / 180) * largo, py - Math.sin(g * Math.PI / 180) * largo];
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = t * 0.075;
  ctx.lineCap = ctx.lineJoin = 'round';
  const hombro = y - t * 0.16, cadera = y + t * 0.14;
  ctx.beginPath(); ctx.arc(x, y - t * 0.32, t * 0.085, 0, 7); ctx.fill();
  const linea = (...pts) => { ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); };
  linea([x - t * 0.09, hombro], [x + t * 0.09, hombro], [x + t * 0.06, cadera], [x - t * 0.06, cadera], [x - t * 0.09, hombro]);
  linea([x - t * 0.05, cadera], [x - t * 0.1, y + t * 0.44]);
  linea([x + t * 0.05, cadera], [x + t * 0.1, y + t * 0.44]);
  for (const [lado, [g1, g2]] of [[-1, pose.izq], [1, pose.der]]) {
    const h = [x + lado * t * 0.09, hombro], c = punta(...h, g1, t * 0.17), m = punta(...c, g2, t * 0.17);
    linea(h, c, m);
  }
}

// ---------- Sonido ----------

function tocarNota(midi, cuando, dura, volumen, tipo = 'triangle') {
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = tipo;
  o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  g.gain.setValueAtTime(0, cuando);
  g.gain.linearRampToValueAtTime(volumen, cuando + 0.02);
  g.gain.setValueAtTime(volumen, cuando + Math.max(0.03, dura - 0.06));
  g.gain.linearRampToValueAtTime(0, cuando + dura);
  o.connect(g).connect(salida);
  o.start(cuando);
  o.stop(cuando + dura + 0.02);
}

function golpe(cuando, fuerte) {
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.setValueAtTime(fuerte ? 160 : 900, cuando);
  o.frequency.exponentialRampToValueAtTime(fuerte ? 45 : 600, cuando + 0.12);
  g.gain.setValueAtTime(fuerte ? 0.7 : 0.12, cuando);
  g.gain.exponentialRampToValueAtTime(0.001, cuando + 0.15);
  o.connect(g).connect(salida);
  o.start(cuando);
  o.stop(cuando + 0.16);
}

function acompanamiento(inicio, compases) {
  for (let c = 0; c < compases; c++) {
    const ac = ACORDES[c % ACORDES.length];
    for (let t = 0; t < 4; t++) {
      const cuando = inicio + (c * 4 + t) * TIEMPO;
      golpe(cuando, t % 2 === 0);
      if (t % 2 === 0) tocarNota(ac[0], cuando, TIEMPO * 0.9, 0.3);
      else ac.slice(1).forEach((m) => tocarNota(m, cuando, TIEMPO * 0.5, 0.12));
    }
  }
}

async function cuentaAtras(segundos, texto) {
  for (let s = segundos; s > 0; s--) {
    cartel(`${texto} ${s}`);
    await esperar(1);
  }
}

// ---------- Las tres pruebas ----------

async function bailar() {
  const inicio = audio.currentTime + 4 * TIEMPO + 0.15;
  const pasos = 4;                       // tiempos por pose
  acompanamiento(inicio - 4 * TIEMPO, 1 + POSES.length);
  const mejores = POSES.map(() => [0, 0]);
  const visto = [0, 0];
  let anunciada = -1;
  dibujoExtra = (W, H) => {
    const t = (audio.currentTime - inicio) / (pasos * TIEMPO);
    const i = Math.max(0, Math.min(POSES.length - 1, Math.floor(t)));
    const tam = Math.min(W, H) * 0.36;
    ctx.fillStyle = '#10241fd9';
    ctx.beginPath(); ctx.roundRect(W / 2 - tam * 0.5, H - tam * 1.12, tam, tam * 1.05, tam * 0.1); ctx.fill();
    dibujarPose(POSES[i], W / 2, H - tam * 0.6, tam * 0.95, '#fff6e6');
    // Barra: se llena y al final hay que estar en la pose.
    ctx.fillStyle = '#ffc94d';
    ctx.fillRect(W / 2 - tam * 0.42, H - tam * 0.13, tam * 0.84 * Math.max(0, Math.min(1, t - i)), tam * 0.035);
    if (POSES[i + 1]) {
      const c = tam * 0.55;
      ctx.fillStyle = '#10241fa6';
      ctx.beginPath(); ctx.roundRect(W / 2 + tam * 0.56, H - c * 1.14, c, c * 1.05, c * 0.1); ctx.fill();
      dibujarPose(POSES[i + 1], W / 2 + tam * 0.56 + c / 2, H - c * 0.6, c * 0.95, '#b9cdbf');
    }
  };
  alCuadro = () => {
    const t = (audio.currentTime - inicio) / (pasos * TIEMPO);
    if (t < 0) { cartel(String(Math.ceil(-t * pasos))); return; }
    const i = Math.floor(t);
    if (i >= POSES.length) return;
    cuerpos.forEach((c, j) => {
      if (!c) return;
      visto[j]++;
      if (t - i > 0.35) mejores[i][j] = Math.max(mejores[i][j], puntosPose(c, POSES[i], video.videoWidth, video.videoHeight));
    });
    if (i !== anunciada && i > 0) {
      const p = mejores[i - 1], textos = p.filter((x, j) => visto[j] > 10).map(palabra);
      cartel(textos.join('  ·  ') || 'No los veo');
    }
    anunciada = i;
  };
  await esperar(inicio - audio.currentTime + POSES.length * pasos * TIEMPO + 0.2);
  alCuadro = dibujoExtra = null;
  r.baile = [0, 1].map((j) => (visto[j] > 10 ? porciento(promedio(mejores.map((m) => m[j]))) : null));
}

/** Mide cuánto acierta el micrófono contra la melodía. Devuelve de 0 a 1. */
async function escuchar(notas, inicio, mostrar) {
  const serie = [], volumenes = [];
  alCuadro = () => {
    const t = audio.currentTime - inicio;
    const i = notas.findIndex((n) => t >= n.inicio && t < n.fin);
    mostrar?.(t, i);
    if (t < 0) return;
    serie.push({ t, midi: nota.midi });
    volumenes.push(nota.volumen);
  };
  await esperar(inicio - audio.currentTime + notas.at(-1).fin + 0.5);
  alCuadro = null;
  volumenes.sort((a, b) => a - b);
  return { ...evaluarCanto(serie, notas), volumen: volumenes[volumenes.length >> 1] ?? 0 };
}

async function callarse(cancelarEco) {
  await abrirMicrofono(cancelarEco);
  volumenMin = VOLUMEN_MIN;
  await esperar(0.6);
  // Los primeros 4 compases, con la melodía sonando fuerte: el peor caso.
  const notas = notasEnSegundos(MELODIA.slice(0, 11), BPM);
  const inicio = audio.currentTime + 0.3;
  acompanamiento(inicio, 4);
  notas.forEach((n) => tocarNota(n.midi, inicio + n.inicio, n.fin - n.inicio, 0.45, 'sawtooth'));
  return escuchar(notas, inicio);
}

/** Voz de mentira: una octava abajo, bajita, un poco desafinada y con 0,15 s de atraso. */
function simularVoz(notas, inicio) {
  const normal = salida, g = audio.createGain();
  g.gain.value = 0.02;
  g.connect(analizador);
  salida = g;
  notas.forEach((n) => tocarNota(n.midi - 12 + 0.3, inicio + n.inicio + 0.15, n.fin - n.inicio, 1, 'sawtooth'));
  salida = normal;
}

async function cantar() {
  const notas = notasEnSegundos(MELODIA, BPM);
  const inicio = audio.currentTime + 4 * TIEMPO + 0.2;
  for (let t = 0; t < 4; t++) golpe(inicio - (4 - t) * TIEMPO, t % 2 === 0);
  tocarNota(MELODIA[0][0], inicio - 4 * TIEMPO, TIEMPO * 1.8, 0.3);   // la nota para arrancar
  acompanamiento(inicio, 8);
  if (SIMULAR) simularVoz(notas, inicio);
  const renglones = [[0, 6], [6, 11], [11, 20], [20, 26]];
  let puesto = -1;
  const traza = [];
  dibujoExtra = (W, H) => {
    // Pentagrama simple: barras = notas pedidas, puntos = lo que canta.
    const alto = H * 0.24, y0 = H * 0.5, seg = 5, t = audio.currentTime - inicio;
    const X = (s) => W * 0.25 + ((s - t) / seg) * W, Y = (m) => y0 + alto * (1 - (m - 58) / 12);
    ctx.fillStyle = '#10241fb3';
    ctx.fillRect(0, y0 - alto * 0.1, W, alto * 1.25);
    for (const n of notas) {
      if (n.fin < t - 2 || n.inicio > t + seg) continue;
      ctx.fillStyle = t >= n.inicio && t < n.fin ? '#ffc94d' : '#7fa894';
      ctx.beginPath(); ctx.roundRect(X(n.inicio), Y(n.midi) - alto * 0.04, X(n.fin) - X(n.inicio) - 4, alto * 0.09, alto * 0.045); ctx.fill();
    }
    ctx.fillStyle = '#ff7a6e';
    for (const p of traza) if (p.t > t - 1.3) { ctx.beginPath(); ctx.arc(X(p.t), Y(p.m), alto * 0.035, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff6e6';
    ctx.fillRect(X(t) - 1, y0 - alto * 0.1, 3, alto * 1.25);
  };
  cartel('¡A cantar!');
  const res = await escuchar(notas, inicio, (t, i) => {
    if (t < 0) cartel(String(Math.ceil(-t / TIEMPO)));
    else cartel('');
    const ref = i >= 0 ? notas[i].midi : 64;
    if (nota.midi !== null) {
      let m = nota.midi;                 // se dibuja en la octava de la melodía
      while (m - ref > 6) m -= 12;
      while (m - ref < -6) m += 12;
      traza.push({ t, m });
    }
    const k = i < 0 ? Math.max(0, puesto) : renglones.findIndex(([a, b]) => i >= a && i < b);
    const [a, b] = renglones[k];
    if (k !== puesto) { puesto = k; $('letra').innerHTML = notas.slice(a, b).map((n) => `<i>${n.silaba}</i>`).join(' ').replaceAll('-</i> ', '</i>'); }
    [...$('letra').children].forEach((el, j) => { el.className = i < 0 ? '' : a + j < i ? 'ya' : a + j === i ? 'ahora' : ''; });
  });
  dibujoExtra = null;
  $('letra').textContent = '';
  return res;
}

async function guion() {
  r = { cuadros: 0, conUno: 0, conDos: 0, enteros: 0 };
  demoras = [];
  const t0 = performance.now();
  if (!soloCanto) await cuentaAtras(ESPERA, 'Aléjense hasta que se vean enteros:');
  r.cuadros = r.conUno = r.conDos = r.enteros = 0;
  const t1 = performance.now();
  if (!soloCanto) await bailar();
  cartel(soloCanto ? 'Primero, nadie hable ni cante' : '¡Bien! Ahora nadie hable ni cante');
  await esperar(2.5);
  cartel('Shhh…');
  r.ecoCon = await callarse(true);
  r.ecoSin = await callarse(false);
  // La cancelación de eco se come parte de la voz: se usa solo si el parlante regala puntos.
  r.cancelarEco = r.ecoSin.puntos > 0.15 && r.ecoCon.puntos < r.ecoSin.puntos - 0.05;
  await abrirMicrofono(r.cancelarEco);
  // Cuenta como voz lo que suena más fuerte que la música que se cuela.
  volumenMin = Math.max(VOLUMEN_MIN, Math.min(0.02, (r.cancelarEco ? r.ecoCon : r.ecoSin).volumen * 1.4));
  await cuentaAtras(Math.min(ESPERA, 5), 'Ahora sí, canten Jingle Bells:');
  r.canto = await cantar();
  r.porSegundo = r.cuadros / ((performance.now() - t1) / 1000);
  r.demora = promedio(demoras);
  r.total = (performance.now() - t0) / 1000;
  cartel('');
  mostrarFinal();
}

// ---------- Resultado ----------

function mostrarFinal() {
  const f = r;
  r = null;
  soltarCamara();
  const uno = f.conUno / f.cuadros || 0, dos = f.conDos / f.cuadros || 0, enteros = f.enteros / (f.conUno || 1);
  const eco = (f.cancelarEco ? f.ecoCon : f.ecoSin).puntos, canto = f.canto.puntos;
  const v = [];
  v.push(f.porSegundo >= 20 ? '✅ El detector va fluido.' : f.porSegundo >= 12 ? '🟡 El detector va justo, pero se puede jugar.' : '❌ El detector va lento en este aparato.');
  v.push(dos > 0.8 ? '✅ Los vio a los dos casi todo el tiempo.' : dos > 0.4 ? '🟡 A uno de los dos lo perdió seguido.' : uno > 0.8 ? '🟡 Vio bien a una sola persona.' : '❌ Le costó ver a alguien.');
  if (enteros < 0.6) v.push('🟡 No se los veía de cuerpo entero: más lejos o con más ángulo.');
  f.baile?.forEach((b, i) => { if (b !== null) v.push(`💃 Baile, ${i ? 'derecha' : 'izquierda'}: ${b} %`); });
  v.push(eco < 0.15 ? '✅ El parlante no engaña al micrófono.' : eco < 0.35 ? '🟡 El parlante engaña un poco al micrófono.' : '❌ El micrófono confunde el parlante con la voz: harían falta auriculares.');
  if (f.canto.conVoz < 0.4) v.push('🟡 La voz llegó muy bajita: más cerca del micrófono.');
  else if (canto < 0.5 && Math.abs(f.canto.corrimiento) > 0.8) v.push(`🎵 Cantaste parejo pero ${f.canto.corrimiento > 0 ? 'más agudo' : 'más grave'} que la música.`);
  v.push(canto - eco > 0.35 ? `✅ Escuchó bien el canto: ${porciento(canto)} %` : `🟡 El canto casi no se distingue: ${porciento(canto)} %`);
  $('veredictos').replaceChildren(...v.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  const datos = {
    aparato: ES_CELU ? 'celu' : 'compu', navegador: navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''),
    camara: `${video.videoWidth}x${video.videoHeight}`, pantalla: `${innerWidth}x${innerHeight}`,
    camaraPorSegundo: +porSegundoAntes.toFixed(1), exposicion, luz: Math.round(luz),
    detector: `${MODELO} ${procesador}`, porSegundo: +f.porSegundo.toFixed(1), demoraMs: Math.round(f.demora),
    unaPersona: porciento(uno), dosPersonas: porciento(dos), cuerpoEntero: porciento(enteros), baile: f.baile ?? 'no',
    regaloConCancelacion: porciento(f.ecoCon.puntos), regaloSinCancelacion: porciento(f.ecoSin.puntos),
    volumenParlante: +f.ecoSin.volumen.toFixed(4), canto: porciento(canto), volumenCanto: +f.canto.volumen.toFixed(4),
    volumenMinimo: +volumenMin.toFixed(4), conVoz: porciento(f.canto.conVoz), corrimiento: +f.canto.corrimiento.toFixed(1), atrasoMs: Math.round(f.canto.atraso * 1000),
    cancelarEco: f.cancelarEco, musica: 'sin contestar',
  };
  const escribir = () => { $('crudo').textContent = Object.entries(datos).map(([k, x]) => `${k}: ${x}`).join('\n'); };
  escribir();
  window.__resultado = datos;
  $('final').hidden = false;
  $('volumen').onclick = (ev) => {
    if (!ev.target.dataset.v) return;
    datos.musica = ev.target.dataset.v;
    [...$('volumen').children].forEach((b) => b.classList.toggle('elegido', b === ev.target));
    escribir();
  };
  $('copiar').onclick = async () => {
    try { await navigator.clipboard.writeText($('crudo').textContent); $('copiar').textContent = '¡Copiado!'; }
    catch { getSelection().selectAllChildren($('crudo')); $('copiar').textContent = 'Copialo de abajo'; }
    setTimeout(() => { $('copiar').textContent = 'Copiar resultado'; }, 2000);
  };
}

$('arrancar').onclick = $('solo-canto').onclick = arrancar;
$('otra').onclick = () => { $('final').hidden = true; ajustarCamara().then(guion).catch((e) => { console.error(e); cartel('Se trabó. Recargá la página.'); }); };
window.__estado = () => ({ cuerpos, nota, procesador, porSegundo: marcas.length });
