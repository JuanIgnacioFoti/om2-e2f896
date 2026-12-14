// "We Wish You a Merry Christmas" (tradicional inglesa: dominio público), con arreglo propio.
import { componer } from '../../comun/componer.js';

const con = (tiempos, midis, silabas) => midis.map((m, i) => [m, tiempos[i], silabas[i]]);
const DESEO = [1, 1, .5, .5, .5, .5, 1, 1], HOY = [.5, .5, 1, 1, 1, 2];
const A = (a, b, c, d) => [
  con(DESEO, [62, 67, 67, 69, 67, 66, 64, 64], a), con(DESEO, [64, 69, 69, 71, 69, 67, 66, 62], b), con(DESEO, [62, 71, 71, 72, 71, 69, 67, 64], c), d];
const wish = (w) => [w, 'wish', 'you', 'a', 'mer-', 'ry', 'Christ-', 'mas,'], pudin = (w) => [w, 'bring', 'us', 'some', 'fig-', 'gy', 'pud-', 'ding,'];
const ANIO = con(HOY, [62, 62, 64, 69, 66, 67], ['and', 'a', 'hap-', 'py', 'New', 'Year!']);
const DESEAMOS = A(wish('We'), wish('we'), wish('we'), ANIO);
const PUDIN = A(pudin('Now'), pudin('now'), pudin('now'), con([1, 1, 1, 1, 2], [62, 64, 69, 66, 67], ['and', 'bring', 'it', 'right', 'here!']));
const NUEVAS = [
  con([1, 1, 1, 1, 2], [62, 67, 67, 67, 66], ['Good', 'ti-', 'dings', 'we', 'bring']), con([1, 1, 1, 1, 2], [66, 67, 66, 64, 62], ['to', 'you', 'and', 'your', 'kin;']),
  con([1, 1, 1, 1, 1, 1], [69, 71, 69, 67, 74, 62], ['good', 'ti-', 'dings', 'for', 'Christ-', 'mas']), ANIO];
const aA = ['G', 'C', 'A7', 'D', 'B7', 'Em', 'C Am D7', 'G'], aB = ['G', 'D', 'A7', 'D', 'G', 'G', 'C Am D7', 'G'];
const SALTO = ['Festejo', 'Cactus', 'Festejo', 'Cactus', 'Disco', 'Disco para el otro lado', ['Manos arriba', 6]];

export const felicesFiestas = componer({
  id: 'we-wish-you', titulo: 'We Wish You a Merry Christmas', de: 'La del brindis', bpm: 132, compas: 3, intro: 4, anacrusa: 1, estilo: 'vals',
  partes: [
    { filas: DESEAMOS, cada: 6, coreo: ['Avión', 'Cactus', 'Corazón gigante', 'Festejo'] },
    { filas: DESEAMOS, cada: 3, coreo: SALTO, fuerte: true },
    { filas: NUEVAS, cada: 6, coreo: ['Egipcio', 'Egipcio al revés', 'Taxi', 'Taxi para el otro lado'] },
    { filas: PUDIN, cada: 3, coreo: ['Egipcio', 'Egipcio al revés', 'Egipcio', 'Egipcio al revés', 'Taxi', 'Taxi para el otro lado', ['Jarra', 6]], fuerte: true },
    { filas: NUEVAS, cada: 6, coreo: ['Avión', 'Jarra', 'Corazón gigante', 'Manos arriba'] },
    { filas: DESEAMOS, cada: 3, coreo: SALTO, fuerte: true },
  ],
  acordes: ['G', 'C', 'D7', 'G', ...aA, ...aA, ...aB, ...aA, ...aB, ...aA],
  adorno: [74, 71, 71, 76, 72, 72, 72, 69, 66, 67, null, null],
});
