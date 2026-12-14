// "Deck the Halls" (melodía galesa del siglo XVI, letra de Thomas Oliphant, 1862: dominio público), con arreglo propio.
import { componer } from '../../comun/componer.js';

const con = (tiempos, midis, silabas) => midis.map((m, i) => [m, tiempos[i], silabas[i]]);
const LA = ['fa', 'la', 'la', 'la', 'la,', 'la', 'la', 'la', 'la!'];
const VERSO = [1.5, .5, 1, 1, 1, 1, 1, 1], CORO = [.5, .5, .5, .5, 1.5, .5, 1, 1, 2];
const estrofa = ([a, b, c, d]) => [
  con(VERSO, [72, 70, 69, 67, 65, 67, 69, 65], a), con(CORO, [67, 69, 70, 67, 69, 67, 65, 64, 65], LA),
  con(VERSO, [72, 70, 69, 67, 65, 67, 69, 65], b), con(CORO, [67, 69, 70, 67, 69, 67, 65, 64, 65], LA),
  con([1.5, .5, 1, 1, 1.5, .5, 1, 1], [67, 69, 70, 67, 69, 70, 72, 67], c),
  con([.5, .5, 1, .5, .5, 1, 1, 1, 2], [69, 71, 72, 74, 76, 77, 76, 74, 72], ['fa', 'la', 'la,', 'fa', 'la', 'la,', 'la', 'la', 'la!']),
  con(VERSO, [72, 70, 69, 67, 65, 67, 69, 65], d), con(CORO, [74, 74, 74, 74, 72, 70, 69, 67, 65], LA),
];
const ACORDES = ['F', 'F', 'C7 F', 'C7 F', 'F', 'F', 'C7 F', 'C7 F', 'C7', 'F C', 'F G7', 'C C7', 'F', 'F', 'Bb F', 'C7 F'];

export const deck = componer({
  id: 'deck-the-halls', titulo: 'Deck the Halls', de: 'Fa la la la la', bpm: 120, intro: 2,
  partes: [
    { filas: estrofa([
      ['Deck', 'the', 'halls', 'with', 'boughs', 'of', 'hol-', 'ly,'], ["'Tis", 'the', 'sea-', 'son', 'to', 'be', 'jol-', 'ly,'],
      ['Don', 'we', 'now', 'our', 'gay', 'ap-', 'pa-', 'rel,'], ['Troll', 'the', 'an-', 'cient', 'Yule-', 'tide', 'ca-', 'rol,']]),
    coreo: ['Avión', 'Cactus', ['Egipcio', 2], ['Egipcio al revés', 2], 'Festejo', 'Avión', 'Cactus', ['Egipcio', 2], ['Egipcio al revés', 2], 'Festejo',
      'Jarra', 'Corazón gigante', ['Taxi', 2], ['Taxi para el otro lado', 2], 'Manos arriba', 'Disco', 'Disco para el otro lado', ['Egipcio', 2], ['Egipcio al revés', 2], 'Festejo'] },
    { filas: estrofa([
      ['See', 'the', 'bla-', 'zing', 'Yule', 'be-', 'fore', 'us,'], ['Strike', 'the', 'harp', 'and', 'join', 'the', 'cho-', 'rus,'],
      ['Fol-', 'low', 'me', 'in', 'mer-', 'ry', 'mea-', 'sure,'], ['While', 'I', 'tell', 'of', 'Yule-', 'tide', 'trea-', 'sure,']]),
    cada: 2, fuerte: true,
    coreo: ['Disco', 'Disco para el otro lado', 'Disco', 'Disco para el otro lado', 'Egipcio', 'Egipcio al revés', ['Festejo', 4],
      'Cactus', 'Manos arriba', 'Cactus', 'Manos arriba', 'Egipcio', 'Egipcio al revés', ['Festejo', 4],
      'Taxi', 'Taxi para el otro lado', 'Jarra', 'Corazón gigante', 'Taxi', 'Taxi para el otro lado', ['Manos arriba', 4],
      'Disco', 'Disco para el otro lado', 'Avión', 'Cactus', 'Egipcio', 'Egipcio al revés', ['Festejo', 4]] },
  ],
  acordes: ['F', 'C7', ...ACORDES, ...ACORDES],
  adorno: [72, 69, 72, 69, 70, 67, 70, 67],
});
