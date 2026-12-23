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
  { nombre: 'Brazos al viento', izq: [125, 120], der: [110, 115] },
  { nombre: 'Brazos al viento para el otro lado', izq: [70, 65], der: [55, 60] },
  { nombre: 'Arquero', izq: [180, 180], der: [0, 180] },
  { nombre: 'Arquero para el otro lado', izq: [180, 0], der: [0, 0] },
  { nombre: 'Dab', izq: [150, 150], der: [40, 165] },
  { nombre: 'Dab para el otro lado', izq: [140, 15], der: [30, 30] },
  { nombre: 'Manos juntas', izq: [240, 35], der: [300, 145] },
];

// Pasos con el cuerpo. izq o der en null = ese brazo queda libre: descansa, y no suma ni resta.
// cuerpo = una de las claves de HACE, en espejo: «I» es hacia la izquierda de la pantalla.
export const POSES_CUERPO = [
  { nombre: 'Cadera', izq: null, der: null, cuerpo: 'caderaI' },
  { nombre: 'Cadera para el otro lado', izq: null, der: null, cuerpo: 'caderaD' },
  { nombre: 'Paso al costado', izq: null, der: null, cuerpo: 'pasoI' },
  { nombre: 'Paso para el otro lado', izq: null, der: null, cuerpo: 'pasoD' },
  { nombre: 'Rodilla arriba', izq: null, der: null, cuerpo: 'rodillaI' },
  { nombre: 'La otra rodilla', izq: null, der: null, cuerpo: 'rodillaD' },
  { nombre: 'Agacharse', izq: null, der: null, cuerpo: 'agacharse' },
  { nombre: 'Patada al costado', izq: null, der: null, cuerpo: 'patadaI' },
  { nombre: 'Patada para el otro lado', izq: null, der: null, cuerpo: 'patadaD' },
  { nombre: 'Piernas abiertas', izq: null, der: null, cuerpo: 'abrir' },
  { nombre: 'Salto', izq: null, der: null, cuerpo: 'saltar' },
  { nombre: 'Punta al costado', izq: null, der: null, cuerpo: 'puntaI' },
  { nombre: 'Punta para el otro lado', izq: null, der: null, cuerpo: 'puntaD' },
  { nombre: 'Marcha', izq: null, der: null, cuerpo: 'marchaI' },
  { nombre: 'Marcha con la otra', izq: null, der: null, cuerpo: 'marchaD' },
  { nombre: 'Sentadilla abierta', izq: null, der: null, cuerpo: 'sentadilla' },
  { nombre: 'Estocada', izq: null, der: null, cuerpo: 'estocadaI' },
  { nombre: 'Estocada para el otro lado', izq: null, der: null, cuerpo: 'estocadaD' },
];

export const POSES_COMBINADAS = [
  { nombre: 'Cadera y mano arriba', izq: null, der: [65, 80], cuerpo: 'caderaI' },
  { nombre: 'Cadera y la otra mano arriba', izq: [115, 100], der: null, cuerpo: 'caderaD' },
  { nombre: 'Cadera y mano en la cintura', izq: [215, 325], der: null, cuerpo: 'caderaI' },
  { nombre: 'Cadera y la otra mano en la cintura', izq: null, der: [325, 215], cuerpo: 'caderaD' },
  { nombre: 'Paso y señalá', izq: [180, 180], der: null, cuerpo: 'pasoI' },
  { nombre: 'Paso y señalá al otro lado', izq: null, der: [0, 0], cuerpo: 'pasoD' },
  { nombre: 'Rodilla y festejá', izq: null, der: [55, 70], cuerpo: 'rodillaI' },
  { nombre: 'La otra rodilla y festejá', izq: [125, 110], der: null, cuerpo: 'rodillaD' },
  { nombre: 'Manos en las rodillas', izq: [260, 285], der: [280, 255], cuerpo: 'agacharse' },
  { nombre: 'Patada y brazo', izq: null, der: [35, 40], cuerpo: 'patadaI' },
  { nombre: 'La otra patada y brazo', izq: [145, 140], der: null, cuerpo: 'patadaD' },
  { nombre: 'Estrella', izq: [140, 140], der: [40, 40], cuerpo: 'abrir' },
  { nombre: 'Corazón gigante y piernas abiertas', izq: [130, 45], der: [50, 135], cuerpo: 'abrir' },
  { nombre: 'Salto con los brazos arriba', izq: [110, 100], der: [70, 80], cuerpo: 'saltar' },
  { nombre: 'Punta y manos en la cintura', izq: [215, 325], der: [325, 215], cuerpo: 'puntaI' },
  { nombre: 'La otra punta y manos en la cintura', izq: [215, 325], der: [325, 215], cuerpo: 'puntaD' },
  { nombre: 'Punta y brazo', izq: null, der: [20, 20], cuerpo: 'puntaI' },
  { nombre: 'La otra punta y brazo', izq: [160, 160], der: null, cuerpo: 'puntaD' },
  { nombre: 'Marcha y brazo', izq: null, der: [320, 80], cuerpo: 'marchaI' },
  { nombre: 'Marcha y el otro brazo', izq: [220, 100], der: null, cuerpo: 'marchaD' },
  { nombre: 'Mano a la rodilla', izq: null, der: [255, 215], cuerpo: 'rodillaI' },
  { nombre: 'La otra mano a la rodilla', izq: [285, 325], der: null, cuerpo: 'rodillaD' },
  { nombre: 'Sentadilla y manos en la cintura', izq: [215, 325], der: [325, 215], cuerpo: 'sentadilla' },
  { nombre: 'Estocada y brazo', izq: [215, 325], der: [35, 40], cuerpo: 'estocadaI' },
  { nombre: 'La otra estocada y brazo', izq: [145, 140], der: [325, 215], cuerpo: 'estocadaD' },
  { nombre: 'Guerrera', izq: [180, 180], der: [0, 180], cuerpo: 'estocadaI' },
  { nombre: 'Guerrera para el otro lado', izq: [180, 0], der: [0, 0], cuerpo: 'estocadaD' },
  { nombre: 'Patada y avión', izq: [180, 180], der: [0, 0], cuerpo: 'patadaI' },
  { nombre: 'La otra patada y avión', izq: [180, 180], der: [0, 0], cuerpo: 'patadaD' },
  { nombre: 'Árbol', izq: [115, 70], der: [65, 110], cuerpo: 'rodillaI' },
  { nombre: 'Árbol con la otra pierna', izq: [115, 70], der: [65, 110], cuerpo: 'rodillaD' },
  { nombre: 'Paso y brazos al viento', izq: [125, 120], der: [110, 115], cuerpo: 'pasoI' },
  { nombre: 'Paso y brazos al viento para el otro lado', izq: [70, 65], der: [55, 60], cuerpo: 'pasoD' },
  { nombre: 'Marcha y manos juntas', izq: [240, 35], der: [300, 145], cuerpo: 'marchaI' },
  { nombre: 'La otra marcha y manos juntas', izq: [240, 35], der: [300, 145], cuerpo: 'marchaD' },
  { nombre: 'Rana', izq: [180, 90], der: [0, 90], cuerpo: 'sentadilla' },
  { nombre: 'Salto estrella', izq: [145, 145], der: [35, 35], cuerpo: 'saltar' },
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

export const pose = (nombre) => POSES.find((p) => p.nombre === nombre)
  ?? POSES_CUERPO.find((p) => p.nombre === nombre) ?? POSES_COMBINADAS.find((p) => p.nombre === nombre);

/** Ángulos de los dos brazos en pantalla, para que el muñeco copie. Un brazo que no se ve devuelve null. */
export function brazos(puntos, ancho, alto) {
  const ve = (...ids) => ids.every((i) => (puntos[i].visibility ?? 1) >= VISIBLE);
  const lado = (h, c, m) => (ve(h, c, m) ? [angulo(puntos[h], puntos[c], ancho, alto), angulo(puntos[c], puntos[m], ancho, alto)] : null);
  return { izq: lado(P.hombroI, P.codoI, P.manoI), der: lado(P.hombroD, P.codoD, P.manoD) };
}

// ---------- El cuerpo: caderas, pasos, rodillas, agacharse, patadas, piernas abiertas y saltos ----------
// Todo se mide en «torsos» (de los hombros a la cadera), así da igual si están cerca o lejos de la cámara.

/** Dónde están los hombros y cuánto sale la cadera para un costado, en espejo y con el alto de la imagen como unidad. null si no se ven. */
function donde(puntos, ancho, alto) {
  const [a, b, c, d] = [P.hombroI, P.hombroD, P.caderaI, P.caderaD].map((i) => puntos[i]);
  if ([a, b, c, d].some((p) => (p.visibility ?? 1) < VISIBLE)) return null;
  const e = ancho / alto, hx = (1 - (a.x + b.x) / 2) * e, kx = (1 - (c.x + d.x) / 2) * e, y = (a.y + b.y) / 2, ky = (c.y + d.y) / 2;
  return { x: hx, y, ky, lado: kx - hx, torso: Math.hypot(kx - hx, ky - y) || .2 };
}

const TARDA = 4;                                 // segundos que tarda la referencia en acostumbrarse
const PASEO = 1.6;                               // un paso se mide contra dónde estuvo en estos últimos segundos: volver al centro también es un paso

/** Cómo está parada esa persona cuando no hace nada: se va ajustando sola. Llamar en cada cuadro con lo que devolvió antes (null al empezar). */
export function seguirReferencia(ref, puntos, ancho, alto, dt) {
  const d = puntos && donde(puntos, ancho, alto);
  if (!d) return ref;
  if (!ref) return { ...d, t: 0, paseo: [{ t: 0, x: d.x }] };
  // Si está más abajo, tarda más: varios pasos agachados seguidos no tienen que pasar por «parado».
  const abajo = d.y > ref.y ? 2.5 : 1;
  for (const k of ['y', 'ky', 'lado', 'torso']) ref[k] += (d[k] - ref[k]) * (1 - Math.exp(-dt / (TARDA * (k === 'y' || k === 'ky' ? abajo : 1))));
  ref.t += dt;
  ref.paseo.push({ t: ref.t, x: d.x });
  while (ref.paseo[0].t < ref.t - PASEO) ref.paseo.shift();
  return ref;
}

/**
 * Cuánto se movió respecto de la referencia, en torsos: cadera (negativo = izquierda de la pantalla), agache (positivo = más abajo), pasoI y
 * pasoD (cuánto avanzó hacia ese lado), rodillaI y rodillaD (cuánto más arriba que la otra; null si no se ven las piernas), salto (cuánto subió la
 * cadera: los hombros también suben al levantar los brazos) y, si se ven los pies (si no, null), patadaI y patadaD (cuánto salió ese pie, con el
 * otro en su lugar), alza (cuánto más arriba está el pie izquierdo que el derecho), abre (cuánto se separaron los dos, parejos) y, ya de 0 a 1,
 * sentadilla (abiertas y abajo) y estocadaI y estocadaD (el peso sobre ese pie, más abajo, y el otro bien lejos).
 */
export function medirCuerpo(puntos, ancho, alto, ref) {
  const d = ref && donde(puntos, ancho, alto);
  if (!d) return null;
  const i = puntos[P.rodillaI], r = puntos[P.rodillaD], ve = [i, r].every((p) => (p.visibility ?? 1) >= VISIBLE && p.y < 1), dif = (r.y - i.y) / ref.torso;
  const xs = ref.paseo.map((p) => p.x), pasoI = (Math.max(...xs) - d.x) / ref.torso, pasoD = (d.x - Math.min(...xs)) / ref.torso;
  const e = ancho / alto, pieI = (1 - puntos[P.tobilloI].x) * e, pieD = (1 - puntos[P.tobilloD].x) * e, pies = vePies(puntos);
  const agache = (d.y - ref.y) / ref.torso, separados = (pieD - pieI) / ref.torso, chueca = (2 * (d.x + d.lado) - pieI - pieD) / ref.torso;          // chueca: positivo = el pie izquierdo está más afuera
  return {
    cadera: (d.lado - ref.lado) / ref.torso, pasoI, pasoD, agache, rodillaI: ve ? dif : null, rodillaD: ve ? -dif : null,
    salto: (ref.ky - d.ky) / ref.torso, patadaI: pies ? Math.min(separados - PARADO, chueca) : null, patadaD: pies ? Math.min(separados - PARADO, -chueca) : null,
    abre: pies ? separados - Math.abs(chueca) : null, alza: pies ? (puntos[P.tobilloD].y - puntos[P.tobilloI].y) / ref.torso : null,
    sentadilla: pies ? Math.min((separados - Math.abs(chueca) - .5) / .35, (agache - .04) / .12) : null,
    estocadaI: pies ? Math.min((separados - .6) / .4, (agache - .01) / .08, (-chueca - .05) / .2) : null,
    estocadaD: pies ? Math.min((separados - .6) / .4, (agache - .01) / .08, (chueca - .05) / .2) : null,
  };
}
const PARADO = .4;                               // lo que separa los pies alguien parado, en torsos
export const vePies = (puntos) => [P.tobilloI, P.tobilloD].every((i) => (puntos[i].visibility ?? 1) >= VISIBLE && puntos[i].y < 1);

// Qué se mira en cada paso: [cuánto se movió, desde dónde empieza a sumar, dónde ya está perfecto], en torsos.
export const HACE = {
  caderaI: [(m) => -m.cadera, .05, .18], caderaD: [(m) => m.cadera, .05, .18],
  pasoI: [(m) => m.pasoI, .16, .40], pasoD: [(m) => m.pasoD, .16, .40],
  rodillaI: [(m) => m.rodillaI, .12, .42], rodillaD: [(m) => m.rodillaD, .12, .42],
  agacharse: [(m) => m.agache, .08, .28],
  patadaI: [(m) => m.patadaI, .15, .5], patadaD: [(m) => m.patadaD, .15, .5],
  abrir: [(m) => m.abre, .65, 1], saltar: [(m) => m.salto, .05, .15],
  puntaI: [(m) => m.patadaI, .05, .25], puntaD: [(m) => m.patadaD, .05, .25],                  // como la patada, pero alcanza con apoyar el pie más afuera
  marchaI: [(m) => m.rodillaI, .06, .22], marchaD: [(m) => m.rodillaD, .06, .22],              // como la rodilla, más bajita
  sentadilla: [(m) => m.sentadilla, 0, 1], estocadaI: [(m) => m.estocadaI, 0, 1], estocadaD: [(m) => m.estocadaD, 0, 1],
};

/** De 0 a 1: cuánto hizo el movimiento. null si no se puede saber (por ejemplo, si las rodillas quedan afuera de la imagen). */
function puntosCuerpo(puntos, cuerpo, ancho, alto, ref) {
  const m = medirCuerpo(puntos, ancho, alto, ref), [cuanto, desde, hasta] = HACE[cuerpo], x = m && cuanto(m);
  return x === null ? null : Math.max(0, Math.min(1, (x - desde) / (hasta - desde)));
}

/** El salto en el tiempo: se agacha un poco, despega y cae. falta = segundos hasta el momento justo. */
const despegue = (falta) => (Math.abs(falta) < .24 ? .42 * Math.cos(falta / .24 * Math.PI / 2) : falta > 0 && falta < .5 ? -.09 : 0);

/** Lo que tiene que hacer el muñeco (cuerpoMeta de muneco.js) para mostrar ese movimiento. falta: para el salto, que no se puede sostener. */
export const QUIETO = { inclina: 0, lado: 0, alto: 0, cadera: 0, rodillaI: 0, rodillaD: 0, patadaI: 0, patadaD: 0, puntaI: 0, puntaD: 0, abrir: 0 };
export const gestoDe = (cuerpo, falta = 0) => ({ ...QUIETO, ...({
  caderaI: { cadera: -1 }, caderaD: { cadera: 1 }, pasoI: { lado: -.16 }, pasoD: { lado: .16 },
  rodillaI: { rodillaI: 1 }, rodillaD: { rodillaD: 1 }, agacharse: { alto: -.2 },
  patadaI: { patadaI: 1 }, patadaD: { patadaD: 1 }, abrir: { abrir: 1 }, saltar: { alto: despegue(falta) },
  puntaI: { puntaI: 1 }, puntaD: { puntaD: 1 }, marchaI: { rodillaI: .6 }, marchaD: { rodillaD: .6 }, sentadilla: { abrir: 1, alto: -.17 },
  estocadaI: { puntaD: 1, alto: -.12 }, estocadaD: { puntaI: 1, alto: -.12 },
}[cuerpo]) });

/**
 * De 0 a 1: cuánto se parece el cuerpo a la pose. Un brazo que no se ve vale cero; uno libre (null) no cuenta.
 * Quedarse quieto da un 40 %, igual que con los brazos. null = esta pose no se puede medir ahora, y no se cuenta.
 */
export function puntosPose(puntos, pose, ancho, alto, ref = null) {
  const partes = [];
  for (const [p, h, c, m] of [[pose.izq, P.hombroI, P.codoI, P.manoI], [pose.der, P.hombroD, P.codoD, P.manoD]]) {
    if (!p) continue;
    let suma = 0;
    for (const [a, b, objetivo] of [[h, c, p[0]], [c, m, p[1]]]) {
      if ((puntos[a].visibility ?? 1) < VISIBLE || (puntos[b].visibility ?? 1) < VISIBLE) continue;
      suma += puntosAngulo(diferencia(angulo(puntos[a], puntos[b], ancho, alto), objetivo));
    }
    partes.push(suma / 2);
  }
  if (pose.cuerpo) {
    const x = puntosCuerpo(puntos, pose.cuerpo, ancho, alto, ref);
    if (x === null) return null;
    partes.push(.4 + .6 * x);
  }
  return partes.length ? partes.reduce((a, b) => a + b, 0) / partes.length : null;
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
  return 'Ok mañana';                            // en casa quiere decir «mal ahí»
}
