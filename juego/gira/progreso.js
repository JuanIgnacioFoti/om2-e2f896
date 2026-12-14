// Lo que se va logrando en la gira. Queda guardado en el aparato.
import { FECHAS } from './guion.js';

const leer = () => { try { return JSON.parse(localStorage.getItem('gira')) ?? {}; } catch { return {}; } };

/** { estadio: { puntos, estrellas, foto } , … } solo con las fechas hechas. */
export const progreso = leer;
export const proxima = (p = leer()) => FECHAS.findIndex((f) => !p[f.id]);
export const terminada = (p = leer()) => proxima(p) < 0;
export const abierta = (i, p = leer()) => i === 0 || !!p[FECHAS[i - 1].id];
/** Los lugares que ya se pueden usar en el show libre. */
export const lugares = (p = leer()) => FECHAS.filter((f, i) => i === 0 || p[f.id]).map((f) => f.decorado);

/** Guarda el resultado de una fecha. Si ya estaba hecha, queda el mejor. */
export function anotar(id, { puntos, estrellas, foto }) {
  const p = leer();
  if (!p[id] || puntos >= p[id].puntos) p[id] = { puntos, estrellas, foto: foto ?? p[id]?.foto ?? null };
  const guardar = () => localStorage.setItem('gira', JSON.stringify(p));
  try { guardar(); } catch {
    for (const f of Object.values(p)) f.foto = null;          // sin lugar: mejor perder las fotos que el avance
    try { guardar(); } catch { /* modo privado */ }
  }
  return p;
}
