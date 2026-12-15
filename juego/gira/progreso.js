// Lo que se va logrando en la gira. Queda guardado en el aparato.
import { FECHAS } from './guion.js';

const leer = () => { try { return JSON.parse(localStorage.getItem('gira')) ?? {}; } catch { return {}; } };

/** { estadio: { puntos, estrellas, foto, bis } , … } solo con las fechas hechas. «bis» son los puntos extra, si lo tocaron. */
export const progreso = leer;
export const proxima = (p = leer()) => FECHAS.findIndex((f) => !p[f.id]);
export const terminada = (p = leer()) => proxima(p) < 0;
export const abierta = (i, p = leer()) => i === 0 || !!p[FECHAS[i - 1].id];
/** Los lugares que ya se pueden usar en el show libre. */
export const lugares = (p = leer()) => FECHAS.filter((f, i) => i === 0 || p[f.id]).map((f) => f.decorado);

/** Todos los puntos de una fecha: los del show y los del bis. */
export const puntosDeFecha = (q) => (q?.puntos ?? 0) + (q?.bis ?? 0);

/** Guarda el resultado de una fecha o, con «bis», el de la segunda canción. Siempre queda lo mejor: nada de lo que salga mal resta. */
export function anotar(id, { puntos, estrellas, foto, bis = false }) {
  const p = leer(), a = p[id] ?? { puntos: 0, estrellas: 0, foto: null }, mejores = Math.max(estrellas, a.estrellas);
  if (bis) p[id] = { ...a, estrellas: mejores, foto: a.foto ?? foto ?? null, bis: Math.max(puntos, a.bis ?? 0) };
  else if (puntos >= a.puntos) p[id] = { ...a, puntos, estrellas: mejores, foto: foto ?? a.foto };
  const guardar = () => localStorage.setItem('gira', JSON.stringify(p));
  try { guardar(); } catch {
    for (const f of Object.values(p)) f.foto = null;          // sin lugar: mejor perder las fotos que el avance
    try { guardar(); } catch { /* modo privado */ }
  }
  return p;
}
