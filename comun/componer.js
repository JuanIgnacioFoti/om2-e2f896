// Arma una canción libre (dominio público) a partir de sus datos: melodía con letra, acordes y coreo.
// Devuelve lo que usa el juego: { id, titulo, de, bpm, intro, dura, turnos, notas, renglones, pasos, eventos }.
//
// componer({
//   id, titulo, de, bpm,
//   compas: 4,          tiempos por compás (3 = vals)
//   intro: 2,           compases antes de cantar
//   anacrusa: 0,        tiempos que la voz se adelanta al primer compás
//   turnos: 4,          cada cuántos renglones cambia quién canta
//   estilo: 'pop',      'pop', 'vals' o 'lento'
//   partes: [{
//     filas: [[[midi, tiempos, 'sílaba'], …], …],    cada fila es un renglón; guion al final = la palabra sigue
//     coreo: ['Avión', ['Disco', 2], …], cada: 4,     pose (y cuántos tiempos dura, si no son los de «cada»)
//     fuerte: false,                                  el estribillo lleva más batería
//   }],
//   acordes: ['C', 'F G7', …],    uno por compás, contando la intro; varios en un compás se lo reparten
//   adorno: [67, 69, …],          opcional: una melodía para la intro, una nota por tiempo
// })
import { pose } from './baile.js';

const TONO = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'F#m7' → [bajo, ...notas del acorde cerca del do central]. */
export function acorde(nombre) {
  const r = /^([A-G])([#b]?)(m?)(7?)$/.exec(nombre);
  if (!r) throw new Error(`No conozco el acorde ${nombre}`);
  const base = (TONO[r[1]] + (r[2] === '#' ? 1 : r[2] === 'b' ? 11 : 0)) % 12;
  const clases = [0, r[3] ? 3 : 4, 7, ...(r[4] ? [10] : [])].map((i) => (base + i) % 12);
  return [base < 4 ? 48 + base : 36 + base, ...clases.map((c) => 59 + ((c + 1) % 12)).sort((a, b) => a - b)];
}

export function componer({ id, titulo, de, bpm, compas = 4, intro = 2, anacrusa = 0, turnos = 4, estilo = 'pop', partes, acordes, adorno = [] }) {
  const S = 60 / bpm, notas = [], renglones = [], pasos = [], fuertes = [];
  let t = intro * compas - anacrusa;
  partes.forEach(({ filas, coreo = [], cada = 4, fuerte = false }, parte) => {
    let p = t;
    const inicioParte = t;
    for (const fila of filas) {
      const desde = notas.length;
      for (const [midi, tiempos, silaba] of fila) {
        // Se corta un poquito antes para dejar respirar.
        notas.push({ inicio: t * S, fin: (t + tiempos - Math.min(.3, tiempos * .15)) * S, midi, silaba, renglon: renglones.length, parte });
        t += tiempos;
      }
      renglones.push({ desde, hasta: notas.length, inicio: notas[desde].inicio, fin: t * S });
    }
    p += anacrusa;
    for (const x of coreo) {
      const [nombre, tiempos] = Array.isArray(x) ? x : [x, cada];
      pasos.push({ t: (p + tiempos / 2) * S, pose: pose(nombre), parte, fuerte });
      p += tiempos;
    }
    if (fuerte) fuertes.push([inicioParte + anacrusa, t + anacrusa]);
  });
  const compases = acordes.map((c) => c.split(' ').map(acorde));
  const esFuerte = (tiempo) => fuertes.some(([a, b]) => tiempo >= a && tiempo < b);

  function eventos(m) {
    const e = [], en = (tiempo, f) => e.push({ t: tiempo * S, tocar: f });
    compases.forEach((enCompas, c) => {
      const b = c * compas, f = esFuerte(b), enIntro = c < intro, remate = c === compases.length - 1;
      const en_ = (k) => enCompas[Math.min(enCompas.length - 1, Math.floor(k / compas * enCompas.length))];
      for (let k = 0; k < compas; k++) {
        const ac = en_(k), arriba = ac.slice(1);
        if (estilo === 'pop') {
          if (!enIntro && (f || k % 2 === 0)) en(b + k, (x) => m.bombo(x, .6));
          if (!enIntro && k % 2 === 1) en(b + k, (x) => m.palma(x, f ? .26 : .17));
          for (const h of [0, .5]) {
            en(b + k + h, (x) => m.cascabel(x, h ? .05 : .085));
            if (f) en(b + k + h, (x) => m.platillo(x, h ? .08 : .035));
            if (!enIntro) en(b + k + h, (x) => m.nota(ac[0] - 12 + (h ? 12 : 0), x, S * .4, .17, { tipo: 'sawtooth', corte: 420 }));
          }
          if (!remate || k < compas / 2) en(b + k + .5, (x) => arriba.forEach((n, i) => m.nota(n, x, S * .28, .038, { tipo: 'sawtooth', corte: f ? 2100 : 1300, desafina: i * 5 - 5 })));
        } else if (estilo === 'vals') {
          en(b + k, (x) => m.cascabel(x, k ? .05 : .09));
          if (f) en(b + k + .5, (x) => m.cascabel(x, .035));
          if (k === 0) {
            if (!enIntro) en(b, (x) => m.bombo(x, f ? .6 : .42));
            en(b, (x) => m.nota(ac[0] - 12, x, S * .9, .2, { tipo: 'sawtooth', corte: 380 }));
          } else if (!remate) {
            if (f) en(b + k, (x) => m.palma(x, .15));
            en(b + k, (x) => arriba.forEach((n, i) => m.nota(n, x, S * .34, .04, { tipo: 'sawtooth', corte: f ? 1900 : 1300, desafina: i * 5 - 5 })));
          }
        } else {                                        // lento: cajita de música
          if (k === 0) { en(b, (x) => m.nota(ac[0], x, S * compas * .95, .1, { ataque: .08 })); en(b, (x) => m.cascabel(x, .035)); }
          if (!remate) for (const h of [0, .5]) en(b + k + h, (x) => m.nota(arriba[(k * 2 + h * 2) % arriba.length] + 12, x, S * .5, .03, { tipo: 'sine' }));
        }
      }
      // Colchón de fondo
      enCompas.forEach((ac, i) => {
        const largo = compas / enCompas.length;
        en(b + i * largo, (x) => ac.slice(1).forEach((n) => m.nota(n, x, S * (largo - .2), estilo === 'lento' ? .034 : .026, { tipo: 'sawtooth', corte: estilo === 'lento' ? 700 : 900, ataque: Math.min(.12, S * largo * .3), desafina: 6 })));
      });
    });
    // Campanita guía: bajita, para saber qué nota cantar.
    notas.forEach((n) => e.push({ t: n.inicio, tocar: (x) => { m.nota(n.midi + 12, x, (n.fin - n.inicio) * .8, .05); m.nota(n.midi + 24, x, .12, .016, { tipo: 'sine' }); } }));
    adorno.forEach((n, i) => { if (n) en(i, (x) => m.nota(n, x, S * .5, .06)); });
    return e.sort((a, b) => a.t - b.t);
  }

  return { id, titulo, de, bpm, compas, turnos, intro: intro * compas * S, dura: (compases.length * compas + 1) * S, notas, renglones, pasos, eventos };
}
