// Detección de la nota que se está cantando (algoritmo YIN) y puntaje.
// Son funciones puras: se prueban con node (ver pruebas/).

export const NOMBRES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

const UMBRAL = 0.15;        // qué tan "limpia" tiene que ser la nota (más bajo = más exigente)
const UMBRAL_FLOJO = 0.35;  // si no hay ninguna bien limpia, se acepta la mejor hasta acá (voz lejos del micrófono)
const HZ_MIN = 75;
const HZ_MAX = 1000;
export const VOLUMEN_MIN = 0.0015;

/** Devuelve { hz, midi, volumen }. hz y midi son null si no hay una nota clara. */
export function detectarNota(muestras, frecuenciaMuestreo, volumenMin = VOLUMEN_MIN) {
  const ventana = muestras.length >> 1;
  let suma = 0;
  for (let i = 0; i < muestras.length; i++) suma += muestras[i] * muestras[i];
  const volumen = Math.sqrt(suma / muestras.length);
  if (volumen < volumenMin) return { hz: null, midi: null, volumen };

  const tauMin = Math.max(2, Math.floor(frecuenciaMuestreo / HZ_MAX));
  const tauMax = Math.min(ventana - 1, Math.ceil(frecuenciaMuestreo / HZ_MIN));
  const d = new Float32Array(tauMax + 1);
  d[0] = 1;
  let acumulado = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let dif = 0;
    for (let i = 0; i < ventana; i++) {
      const x = muestras[i] - muestras[i + tau];
      dif += x * x;
    }
    acumulado += dif;
    d[tau] = acumulado > 0 ? (dif * tau) / acumulado : 1;
  }

  let mejor = tauMin;
  for (let tau = tauMin; tau < tauMax; tau++) if (d[tau] < d[mejor]) mejor = tau;
  const corte = d[mejor] < UMBRAL ? UMBRAL : d[mejor] < UMBRAL_FLOJO ? d[mejor] + 0.02 : 0;
  for (let tau = tauMin; tau < tauMax; tau++) {
    if (d[tau] >= corte) continue;
    while (tau + 1 < tauMax && d[tau + 1] < d[tau]) tau++;
    // Ajuste fino entre muestras (parábola).
    const a = d[tau - 1], b = d[tau], c = d[tau + 1];
    const den = a + c - 2 * b;
    const exacto = den !== 0 ? tau + (a - c) / (2 * den) : tau;
    const hz = frecuenciaMuestreo / exacto;
    return { hz, midi: 69 + 12 * Math.log2(hz / 440), volumen };
  }
  return { hz: null, midi: null, volumen };
}

/** Distancia en semitonos a la nota pedida, sin importar la octava (cada uno canta en la suya). */
export function distancia(midi, objetivo) {
  let d = (midi - objetivo) % 12;
  if (d > 6) d -= 12;
  if (d < -6) d += 12;
  return d;
}

/** De 0 a 1: perfecto hasta medio semitono, cero desde un semitono y medio. */
export function puntosNota(midi, objetivo) {
  if (midi === null) return 0;
  const error = Math.abs(distancia(midi, objetivo));
  return Math.max(0, Math.min(1, (1.5 - error) / 1.0));
}

/**
 * Puntaje de un canto ya grabado como serie [{ t, midi }]. Prueba distintos atrasos (parlante + aire + micrófono)
 * y se queda con el mejor. Devuelve { puntos, atraso, conVoz, corrimiento }:
 * conVoz = parte del tiempo en que se oyó una nota; corrimiento = semitonos de diferencia típica.
 */
export function evaluarCanto(serie, notas, atrasoMax = 0.4) {
  let mejor = { puntos: 0, atraso: 0, conVoz: 0, corrimiento: 0 };
  for (let k = 0; k * 0.02 <= atrasoMax + 1e-9; k++) {
    const atraso = k * 0.02, errores = [];
    let total = 0, puntos = 0, i = 0;
    for (const { t, midi } of serie) {
      const x = t - atraso;
      while (i < notas.length && x >= notas[i].fin) i++;
      if (i >= notas.length) break;
      if (x < notas[i].inicio + 0.08) continue;     // el cambio de nota no cuenta
      total++;
      if (midi === null) continue;
      puntos += puntosNota(midi, notas[i].midi);
      errores.push(distancia(midi, notas[i].midi));
    }
    const p = total ? puntos / total : 0;
    if (k === 0 || p > mejor.puntos + 1e-6) {
      errores.sort((a, b) => a - b);
      mejor = { puntos: p, atraso, conVoz: total ? errores.length / total : 0, corrimiento: errores[errores.length >> 1] ?? 0 };
    }
  }
  return mejor;
}

export function nombreNota(midi) {
  const n = Math.round(midi);
  return NOMBRES[((n % 12) + 12) % 12];
}

// Estribillo de "Jingle Bells" (James Pierpont, 1857: dominio público).
// [nota midi, tiempos, sílaba]
export const MELODIA = [
  [64, 1, 'Jin-'], [64, 1, 'gle'], [64, 2, 'bells'],
  [64, 1, 'jin-'], [64, 1, 'gle'], [64, 2, 'bells'],
  [64, 1, 'jin-'], [67, 1, 'gle'], [60, 1.5, 'all'], [62, 0.5, 'the'],
  [64, 4, 'way'],
  [65, 1, 'Oh'], [65, 1, 'what'], [65, 1.5, 'fun'], [65, 0.5, 'it'],
  [65, 1, 'is'], [64, 1, 'to'], [64, 1, 'ride'], [64, 0.5, 'in'], [64, 0.5, 'a'],
  [64, 1, 'one'], [62, 1, 'horse'], [62, 1, 'o-'], [64, 1, 'pen'],
  [62, 2, 'sleigh'], [67, 2, 'hey!'],
];
export const ACORDES = [
  [48, 64, 67], [48, 64, 67], [48, 64, 67], [48, 64, 67],
  [41, 65, 69], [48, 64, 67], [43, 65, 71], [43, 62, 71],
];

/** Pasa la melodía a [{ inicio, fin, midi, silaba }] en segundos. */
export function notasEnSegundos(melodia, bpm) {
  const s = 60 / bpm;
  let t = 0;
  return melodia.map(([midi, tiempos, silaba]) => {
    const nota = { inicio: t * s, fin: (t + tiempos) * s, midi, silaba };
    t += tiempos;
    return nota;
  });
}
