// Poses de la coreografía y puntaje del baile.
// Todo en "modo espejo": izq = el brazo que se ve a la izquierda de la pantalla.
// Ángulos en grados: 0 = derecha, 90 = arriba, 180 = izquierda, 270 = abajo.

// Puntos del cuerpo de MediaPipe (izquierda/derecha de la persona, que en espejo coincide con la pantalla).
export const P = {
  nariz: 0, hombroI: 11, hombroD: 12, codoI: 13, codoD: 14, manoI: 15, manoD: 16,
  caderaI: 23, caderaD: 24, rodillaI: 25, rodillaD: 26, tobilloI: 27, tobilloD: 28,
};
export const HUESOS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

// brazo = del hombro al codo, ante = del codo a la mano.
export const POSES = [
  { nombre: 'Avión', izq: [180, 180], der: [0, 0] },
  { nombre: 'Festejo', izq: [125, 125], der: [55, 55] },
  { nombre: 'Cactus', izq: [180, 90], der: [0, 90] },
  { nombre: 'Disco', izq: [235, 235], der: [55, 55] },
  { nombre: 'Disco para el otro lado', izq: [125, 125], der: [305, 305] },
  { nombre: 'Jarra', izq: [215, 325], der: [325, 215] },
  { nombre: 'Corazón gigante', izq: [130, 45], der: [50, 135] },
  { nombre: 'Manos arriba', izq: [95, 90], der: [85, 90] },
  { nombre: 'Egipcio', izq: [180, 90], der: [0, 270] },
  { nombre: 'Egipcio al revés', izq: [180, 270], der: [0, 90] },
  { nombre: 'Taxi', izq: [215, 325], der: [80, 85] },
  { nombre: 'Taxi para el otro lado', izq: [100, 95], der: [325, 215] },
  { nombre: 'Bandeja', izq: [250, 330], der: [275, 10] },
  { nombre: 'Bandeja al revés', izq: [265, 170], der: [290, 210] },
  { nombre: 'Timbre', izq: [205, 265], der: [300, 70] },
  { nombre: 'Timbre al revés', izq: [240, 110], der: [335, 275] },
  { nombre: 'Semáforo', izq: [265, 305], der: [35, 70] },
  { nombre: 'Semáforo al revés', izq: [145, 110], der: [275, 235] },
  { nombre: 'Remo', izq: [245, 150], der: [5, 235] },
  { nombre: 'Remo al revés', izq: [175, 305], der: [295, 30] },
  { nombre: 'Manija', izq: [135, 245], der: [5, 280] },
  { nombre: 'Manija al revés', izq: [175, 260], der: [45, 295] },
  { nombre: 'Corazón de bolsillo', izq: [175, 315], der: [5, 225] },
  { nombre: 'Alitas', izq: [265, 150], der: [275, 30] },
];

const VISIBLE = 0.5;

/** Ángulo de a hacia b en espejo. puntos: 0..1 sin espejar; ancho/alto corrigen la proporción. */
function angulo(a, b, ancho, alto) {
  const dx = -(b.x - a.x) * ancho;
  const dy = (b.y - a.y) * alto;
  const g = Math.atan2(-dy, dx) * 180 / Math.PI;
  return g < 0 ? g + 360 : g;
}

function diferencia(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** De 0 a 1: perfecto hasta 18 grados de error, cero desde 65. */
function puntosAngulo(error) {
  return Math.max(0, Math.min(1, (65 - error) / (65 - 18)));
}

export const pose = (nombre) => POSES.find((p) => p.nombre === nombre);

/** Ángulos de los dos brazos en pantalla, para que el muñeco copie. Un brazo que no se ve devuelve null. */
export function brazos(puntos, ancho, alto) {
  const ve = (...ids) => ids.every((i) => (puntos[i].visibility ?? 1) >= VISIBLE);
  const lado = (h, c, m) => (ve(h, c, m) ? [angulo(puntos[h], puntos[c], ancho, alto), angulo(puntos[c], puntos[m], ancho, alto)] : null);
  return { izq: lado(P.hombroI, P.codoI, P.manoI), der: lado(P.hombroD, P.codoD, P.manoD) };
}

/** De 0 a 1: cuánto se parece el cuerpo a la pose. Un brazo que no se ve vale cero. */
export function puntosPose(puntos, pose, ancho, alto) {
  const tramos = [
    [P.hombroI, P.codoI, pose.izq[0]], [P.codoI, P.manoI, pose.izq[1]],
    [P.hombroD, P.codoD, pose.der[0]], [P.codoD, P.manoD, pose.der[1]],
  ];
  let total = 0;
  for (const [a, b, objetivo] of tramos) {
    if ((puntos[a].visibility ?? 1) < VISIBLE || (puntos[b].visibility ?? 1) < VISIBLE) continue;
    total += puntosAngulo(diferencia(angulo(puntos[a], puntos[b], ancho, alto), objetivo));
  }
  return total / tramos.length;
}

export function cuerpoEntero(puntos) {
  return [P.nariz, P.hombroI, P.hombroD, P.caderaI, P.caderaD, P.tobilloI, P.tobilloD].every((i) => {
    const p = puntos[i];
    return (p.visibility ?? 1) >= VISIBLE && p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1;
  });
}

function centro(puntos) {
  const ids = [P.hombroI, P.hombroD, P.caderaI, P.caderaD];
  return {
    x: ids.reduce((s, i) => s + puntos[i].x, 0) / 4,
    y: ids.reduce((s, i) => s + puntos[i].y, 0) / 4,
  };
}

/**
 * Reparte los cuerpos detectados entre el lado izquierdo y el derecho de la pantalla (en espejo).
 * Si el detector marca dos veces a la misma persona, se queda con una.
 */
export function repartir(cuerpos) {
  let lista = cuerpos.map((puntos) => ({ puntos, c: centro(puntos) }));
  if (lista.length === 2) {
    const [a, b] = lista;
    if (Math.hypot(a.c.x - b.c.x, a.c.y - b.c.y) < 0.06) lista = [a];
  }
  if (lista.length === 0) return [null, null];
  if (lista.length === 1) return lista[0].c.x > 0.5 ? [lista[0].puntos, null] : [null, lista[0].puntos];
  lista.sort((a, b) => b.c.x - a.c.x);
  return [lista[0].puntos, lista[1].puntos];
}

export function palabra(p) {
  if (p >= 0.85) return '¡Perfecto!';
  if (p >= 0.65) return '¡Muy bien!';
  if (p >= 0.4) return 'Bien';
  if (p > 0.15) return 'Mmm…';
  return 'Uh';
}
