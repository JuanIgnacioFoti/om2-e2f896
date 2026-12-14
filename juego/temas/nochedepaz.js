// "Noche de paz" (Franz Xaver Gruber, 1818; letra en español de Federico Fliedner, 1871: dominio público), con arreglo propio.
import { componer } from '../../comun/componer.js';

export const nocheDePaz = componer({
  id: 'noche-de-paz', titulo: 'Noche de paz', de: 'La lenta, para lucirse', bpm: 84, compas: 3, intro: 4, turnos: 3, estilo: 'lento',
  partes: [{
    filas: [
      [[67, 1.5, 'No-'], [69, .5, 'che'], [67, 1, 'de'], [64, 3, 'paz,'], [67, 1.5, 'no-'], [69, .5, 'che'], [67, 1, 'de a-'], [64, 3, 'mor,']],
      [[74, 2, 'to-'], [74, 1, 'do'], [71, 2, 'duer-'], [71, 1, 'me en'], [72, 2, 'de-'], [72, 1, 'rre-'], [67, 3, 'dor.']],
      [[69, 1, 'En-'], [69, 1, 'tre'], [69, 1, 'los'], [72, 1.5, 'as-'], [71, .5, 'tros'], [69, 1, 'que es-'], [67, 1.5, 'par-'], [69, .5, 'cen'], [67, 1, 'su'], [64, 3, 'luz,']],
      [[69, 1, 'be-'], [69, 1, 'lla a-'], [69, 1, 'nun-'], [72, 1.5, 'cian-'], [71, .5, 'do al'], [69, 1, 'ni-'], [67, 1.5, 'ñi-'], [69, .5, 'to'], [67, 1, 'Je-'], [64, 3, 'sús,']],
      [[74, 1, 'bri-'], [74, 1, 'lla'], [74, 1, 'la es-'], [77, 1.5, 'tre-'], [74, .5, 'lla'], [71, 1, 'de'], [72, 3, 'pa-'], [76, 3, 'az,']],
      [[72, 1.5, 'bri-'], [67, .5, 'lla'], [64, 1, 'la es-'], [67, 1.5, 'tre-'], [65, .5, 'lla'], [62, 1, 'de'], [60, 6, 'paz.']],
    ],
    cada: 6,
    coreo: ['Avión', 'Corazón gigante', 'Cactus', 'Manos arriba', 'Egipcio', 'Egipcio al revés', 'Avión', 'Corazón gigante', 'Taxi', 'Taxi para el otro lado', 'Manos arriba', 'Corazón gigante'],
  }],
  acordes: ['C', 'C', 'F', 'G7',
    'C', 'C', 'C', 'C', 'G7', 'G7', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G7', 'G7', 'C', 'C', 'C', 'G7', 'C', 'C'],
});
