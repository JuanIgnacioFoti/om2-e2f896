// "Jingle Bells" (James Pierpont, 1857: dominio público), con arreglo propio sintetizado.
import { componer } from '../../comun/componer.js';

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
const JINGLE = [
  [[64, 1, 'Jin-'], [64, 1, 'gle'], [64, 2, 'bells,'], [64, 1, 'jin-'], [64, 1, 'gle'], [64, 2, 'bells,']],
  [[64, 1, 'jin-'], [67, 1, 'gle'], [60, 1.5, 'all'], [62, .5, 'the'], [64, 4, 'way!']],
  [[65, 1, 'Oh'], [65, 1, 'what'], [65, 1.5, 'fun'], [65, .5, 'it'], [65, 1, 'is'], [64, 1, 'to'], [64, 1, 'ride'], [64, .5, 'in'], [64, .5, 'a']],
];
const ESTRIBILLO = [
  ...JINGLE, [[64, 1, 'one‑'], [62, 1, 'horse'], [62, 1, 'o-'], [64, 1, 'pen'], [62, 2, 'sleigh,'], [67, 2, 'hey!']],
  ...JINGLE, [[67, 1, 'one‑'], [67, 1, 'horse'], [65, 1, 'o-'], [62, 1, 'pen'], [60, 4, 'sleigh!']],
];
const BAILE = ['Festejo', 'Cactus', 'Festejo', 'Cactus', 'Disco', 'Disco para el otro lado', 'Corazón gigante', 'Corazón gigante',
  'Egipcio', 'Egipcio al revés', 'Egipcio', 'Egipcio al revés', 'Taxi', 'Taxi para el otro lado', 'Manos arriba', 'Jarra'];

export const jingle = componer({
  id: 'jingle-bells', titulo: 'Jingle Bells', de: 'La de siempre', bpm: 112, intro: 2,
  partes: [
    { filas: ESTROFA, cada: 4, coreo: ['Avión', 'Cactus', 'Egipcio', 'Egipcio al revés', 'Jarra', 'Festejo', 'Disco', 'Disco para el otro lado',
      'Avión', 'Corazón gigante', 'Taxi', 'Taxi para el otro lado', 'Jarra', 'Cactus', 'Disco', 'Manos arriba'] },
    { filas: ESTRIBILLO, cada: 2, coreo: [...BAILE, ...BAILE], fuerte: true },
  ],
  acordes: ['C', 'C',
    'C', 'C', 'C', 'F', 'F', 'G', 'G7', 'C', 'C', 'C', 'C', 'F', 'F', 'G', 'G7', 'C',
    'C', 'C', 'C', 'C', 'F', 'C', 'D7', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C'],
  adorno: [76, 72, 76, 72, 76, 72, 76, 67],
});
