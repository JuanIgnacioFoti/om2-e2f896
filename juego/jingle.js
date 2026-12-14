// "Jingle Bells" (James Pierpont, 1857: dominio público), con arreglo propio sintetizado.
import { pose } from '../comun/baile.js';

const BPM = 112, S = 60 / BPM, INTRO = 8;       // en tiempos

// [nota midi, tiempos, sílaba]. Guion al final = la palabra sigue (con ‑ el guion se ve). Cada fila es un renglón de la letra.
const ESTROFA = [
  [[55, 1, 'Dash-'], [64, 1, 'ing'], [62, 1, 'through'], [60, 1, 'the'], [55, 3, 'snow'], [55, .5, 'in'], [55, .5, 'a']],
  [[55, 1, 'one‑'], [64, 1, 'horse'], [62, 1, 'o-'], [60, 1, 'pen'], [57, 4, 'sleigh']],
  [[57, 1, "o'er"], [65, 1, 'the'], [64, 1, 'fields'], [62, 1, 'we'], [59, 4, 'go']],
  [[67, 1, 'laugh-'], [67, 1, 'ing'], [65, 1, 'all'], [62, 1, 'the'], [64, 4, 'way!']],
  [[55, 1, 'Bells'], [64, 1, 'on'], [62, 1, 'bob-'], [60, 1, 'tail'], [55, 4, 'ring']],
  [[55, 1, 'mak-'], [64, 1, 'ing'], [62, 1, 'spi-'], [60, 1, 'rits'], [57, 3, 'bright'], [57, 1, 'what']],
  [[57, 1, 'fun'], [65, 1, 'it'], [64, 1, 'is'], [62, 1, 'to'], [67, 1, 'ride'], [67, 1, 'and'], [67, 1, 'sing'], [67, 1, 'a']],
  [[69, 1, 'sleigh-'], [67, 1, 'ing'], [65, 1, 'song'], [62, 1, 'to-'], [60, 2, 'night'], [67, 2, 'Oh!']],
];
const ESTRIBILLO = [
  [[64, 1, 'Jin-'], [64, 1, 'gle'], [64, 2, 'bells,'], [64, 1, 'jin-'], [64, 1, 'gle'], [64, 2, 'bells,']],
  [[64, 1, 'jin-'], [67, 1, 'gle'], [60, 1.5, 'all'], [62, .5, 'the'], [64, 4, 'way!']],
  [[65, 1, 'Oh'], [65, 1, 'what'], [65, 1.5, 'fun'], [65, .5, 'it'], [65, 1, 'is'], [64, 1, 'to'], [64, 1, 'ride'], [64, .5, 'in'], [64, .5, 'a']],
  [[64, 1, 'one‑'], [62, 1, 'horse'], [62, 1, 'o-'], [64, 1, 'pen'], [62, 2, 'sleigh,'], [67, 2, 'hey!']],
  [[64, 1, 'Jin-'], [64, 1, 'gle'], [64, 2, 'bells,'], [64, 1, 'jin-'], [64, 1, 'gle'], [64, 2, 'bells,']],
  [[64, 1, 'jin-'], [67, 1, 'gle'], [60, 1.5, 'all'], [62, .5, 'the'], [64, 4, 'way!']],
  [[65, 1, 'Oh'], [65, 1, 'what'], [65, 1.5, 'fun'], [65, .5, 'it'], [65, 1, 'is'], [64, 1, 'to'], [64, 1, 'ride'], [64, .5, 'in'], [64, .5, 'a']],
  [[67, 1, 'one‑'], [67, 1, 'horse'], [65, 1, 'o-'], [62, 1, 'pen'], [60, 4, 'sleigh!']],
];
const C = [48, 60, 64, 67], F = [41, 60, 65, 69], G = [43, 59, 62, 67], G7 = [43, 59, 65, 67], D7 = [50, 60, 66, 69];
const ACORDES = [C, C,
  C, C, C, F, F, G, G7, C, C, C, C, F, F, G, G7, C,
  C, C, C, C, F, C, D7, G, C, C, C, C, F, C, G7, C];

// Coreo: la estrofa va cada 4 tiempos y el estribillo cada 2.
const BAILE_ESTROFA = ['Avión', 'Cactus', 'Egipcio', 'Egipcio al revés', 'Jarra', 'Festejo', 'Disco', 'Disco para el otro lado',
  'Avión', 'Corazón gigante', 'Taxi', 'Taxi para el otro lado', 'Jarra', 'Cactus', 'Disco', 'Manos arriba'];
const BAILE_ESTRIBILLO = ['Festejo', 'Cactus', 'Festejo', 'Cactus', 'Disco', 'Disco para el otro lado', 'Corazón gigante', 'Corazón gigante',
  'Egipcio', 'Egipcio al revés', 'Egipcio', 'Egipcio al revés', 'Taxi', 'Taxi para el otro lado', 'Manos arriba', 'Jarra'];

const notas = [], renglones = [], pasos = [];
let t = INTRO;
for (const [parte, filas] of [[0, ESTROFA], [1, ESTRIBILLO]]) {
  for (const fila of filas) {
    const desde = notas.length;
    for (const [midi, tiempos, silaba] of fila) {
      // Se corta un poquito antes para dejar respirar.
      notas.push({ inicio: t * S, fin: (t + tiempos - Math.min(.3, tiempos * .15)) * S, midi, silaba, renglon: renglones.length, parte });
      t += tiempos;
    }
    renglones.push({ desde, hasta: notas.length, inicio: notas[desde].inicio, fin: t * S });
  }
}
BAILE_ESTROFA.forEach((n, i) => pasos.push({ t: (INTRO + i * 4 + 2) * S, pose: pose(n), parte: 0 }));
[...BAILE_ESTRIBILLO, ...BAILE_ESTRIBILLO].forEach((n, i) => pasos.push({ t: (INTRO + 64 + i * 2 + 1) * S, pose: pose(n), parte: 1 }));

function eventos(m) {
  const e = [];
  const en = (tiempo, f) => e.push({ t: tiempo * S, tocar: f });
  ACORDES.forEach((ac, c) => {
    const b = c * 4, estribillo = c >= 18, intro = c < 2, remate = c === ACORDES.length - 1;
    for (let k = 0; k < 4; k++) {
      if (!intro && (estribillo || k % 2 === 0)) en(b + k, (x) => m.bombo(x, .6));
      if (!intro && k % 2 === 1) en(b + k, (x) => m.palma(x, estribillo ? .26 : .17));
      for (const h of [0, .5]) {
        en(b + k + h, (x) => m.cascabel(x, h ? .05 : .085));
        if (estribillo) en(b + k + h, (x) => m.platillo(x, h ? .08 : .035));
        // Bajo que salta de octava
        if (!intro) en(b + k + h, (x) => m.nota(ac[0] - 12 + (h ? 12 : 0), x, S * .4, .17, { tipo: 'sawtooth', corte: 420 }));
      }
      // Acordes cortitos a contratiempo
      if (!remate || k < 2) en(b + k + .5, (x) => ac.slice(1).forEach((n, i) => m.nota(n, x, S * .28, .038, { tipo: 'sawtooth', corte: estribillo ? 2100 : 1300, desafina: i * 5 - 5 })));
    }
    en(b, (x) => ac.slice(1).forEach((n) => m.nota(n, x, S * 3.8, .026, { tipo: 'sawtooth', corte: 900, ataque: .12, desafina: 6 })));
  });
  // Campanita guía: bajita, para saber qué nota cantar.
  notas.forEach((n) => e.push({ t: n.inicio, tocar: (x) => { m.nota(n.midi + 12, x, (n.fin - n.inicio) * .8, .05); m.nota(n.midi + 24, x, .12, .016, { tipo: 'sine' }); } }));
  [67, 69, 71, 72, 74, 76, 77, 79].forEach((n, i) => en(i, (x) => m.nota(i === 7 ? 67 : 76 - (i % 2) * 4, x, S * .5, .06)));
  return e.sort((a, b) => a.t - b.t);
}

export const jingle = {
  id: 'jingle-bells', titulo: 'Jingle Bells', de: 'La de siempre', bpm: BPM, intro: INTRO * S, dura: (ACORDES.length * 4 + 1) * S,
  notas, renglones, pasos, eventos,
};
