// Los lugares donde se puede hacer el show.
//
// Un decorado es: { id, nombre, cielo, niebla: [desde, hasta, color?], suelo, tarima, luz, nieve, armar, cuadro? } y, si quiere:
//   aire        'nieve' | 'viento' (arena que vuela) | 'polvo' (polvito de estudio) | null. Si no está, usa «nieve».
//   colores     los de los foquitos (también el aro de la tarima).      pantalla  [color, color] del fondo de los carteles.
//   marco       color del marco de la pantalla gigante.                 sueloRugoso  0 (brilla) a 1 (mate).
//   luces       { frente, fuerza, relleno, fuerzaRelleno, costados: [izq, der], fuerzaCostados, haces: [...], hacesFuerza,
//                 ambiente, exposicion }: cada lugar con su luz (lo que falte sale de LUCES en escenario.js).
//   publico     cómo se viste la gente: { ropa, pelo, piel, brazos: 'piel'|'ropa', peinados: {corto, largo, rodete, pelado,
//                 afro, jopo: peso}, cabeza: {gorro, lana, sombrero, gorra, orejeras, nada: peso}, colorCabeza,
//                 extras: {lentes, flotador, bufanda, cuello: chance}, colorExtras, mano: {cual: 'vara'|'celu'|'bengala',
//                 cuanto}, festejo: 'salta'|'aplaude', semilla }.
//   fuegos      { tipo: 'cielo', z } fuegos artificiales (el escenario busca dónde se ven) o { tipo: 'fuente', puntos }.
//   camara      { vaiven, ritmo, alto }: cuánto flota la cámara.
//
//   armar(grupo, { focos, liviano, punto, escenario })   agrega todo adentro de «grupo» (cuando se cambia de lugar, se borra solo).
//        focos(puntos, radio, colores?)       pone una tira de foquitos que titilan con la música; devuelve { focos, brillo }.
//   cuadro({ t, dt, pulso, animo, beat, aspecto, escenario })   opcional, en cada cuadro.
//        animo: 0 = el público abuchea, 1 = delira. aspecto: ancho / alto de la pantalla (menos de 1 = celu parado).
//
// Para que ande liviano en el celu: lo quieto se junta con aplanar() (piezas.js) y lo repetido va en InstancedMesh.
import { estadio } from './estadio.js';
import { playa } from './playa.js';
import { tele } from './tele.js';
import { nochebuena } from './nochebuena.js';

export const DECORADOS = { estadio, playa, tele, nochebuena };
