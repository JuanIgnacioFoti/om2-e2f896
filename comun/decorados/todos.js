// Los lugares donde se puede hacer el show.
//
// Un decorado es: { id, nombre, cielo, niebla: [desde, hasta], suelo, tarima, luz, nieve, armar, cuadro? }
//   armar(grupo, { focos, liviano, punto })   agrega todo adentro de «grupo» (cuando se cambia de lugar, se borra solo).
//        focos(puntos, radio)                 pone una tira de foquitos que titilan con la música.
//   cuadro({ t, dt, pulso, animo })           opcional, en cada cuadro. animo: 0 = el público abuchea, 1 = delira.
import { estadio } from './estadio.js';
import { playa } from './playa.js';
import { tele } from './tele.js';
import { nochebuena } from './nochebuena.js';

export const DECORADOS = { estadio, playa, tele, nochebuena };
