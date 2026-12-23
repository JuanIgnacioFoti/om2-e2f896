import { POSES, pose } from './baile.js';

const GIRO = 360;
// A y B son dos movimientos de cuerpo en espejo. C y D les dan aire a las piernas.
// Cada frase dura 8 golpes. Primero se aprende despacio y después se repite al doble.
const ritmo = (t) => t.split(' ').map((x) => ['ABCD'.indexOf(x[0]), { '': 1, '+': 1.5, '-': .5, '=': 2 }[x.slice(1)]]);
const ESTROFAS = [
  'A B A- B- A- B- C D A- B- A- B-',
  'A+ B- A+ B- C D A- B- A- B-',
  'A B C D A- B- A- B- C- D- A- B-',
].map(ritmo);
const ESTRIBILLO = ritmo('A B A- B- C D A- B- C- D- A- B-');
const ESTROFAS_SUAVES = ['A= B= C D A- B- A- B-', 'A B A B C D A- B- A- B-', 'A+ B- C= D= A B'].map(ritmo);
const ESTRIBILLO_SUAVE = ritmo('A B A- B- A- B- C D A- B- A- B-');
const LENTO = 2.2, APURADO = .7;                // segundos: un golpe nunca es más largo que eso, y un paso más corto ya pide aire
const nombres = (lista) => new Set(POSES.filter((p) => lista.includes(p.nombre)));
const SEGUN_GRUPO = new Map([
  ['amor', nombres(['Corazón gigante', 'Corazón de bolsillo'])],
  ['saltar', nombres(['Festejo', 'Manos arriba'])],
  ['tristes', nombres(['Jarra', 'Bandeja', 'Bandeja al revés', 'Alitas', 'Corazón de bolsillo', 'Remo', 'Remo al revés', 'Brazos al viento', 'Brazos al viento para el otro lado'])],
]);
// La base de cada frase, que se repite varias veces: [con los brazos libres, con brazos…]. Va una familia distinta por frase.
const PARES_CUERPO = [
  [
    ['Cadera', 'Cadera para el otro lado'],
    ['Cadera y mano en la cintura', 'Cadera y la otra mano en la cintura'],
    ['Cadera y mano arriba', 'Cadera y la otra mano arriba'],
  ],
  [
    ['Paso al costado', 'Paso para el otro lado'],
    ['Paso y señalá', 'Paso y señalá al otro lado'],
  ],
  [
    ['Punta al costado', 'Punta para el otro lado'],
    ['Punta y manos en la cintura', 'La otra punta y manos en la cintura'],
    ['Punta y brazo', 'La otra punta y brazo'],
  ],
  [
    ['Marcha', 'Marcha con la otra'],
    ['Marcha y brazo', 'Marcha y el otro brazo'],
    ['Marcha y manos juntas', 'La otra marcha y manos juntas'],
  ],
].map((familia) => familia.map((par) => par.map(pose)));
const [CADERA, PASO, PUNTA, MARCHA] = PARES_CUERPO;
// Las piernas: de a pares (una y la otra, si hay tiempo para cambiar de pie) o sueltas.
const PARES_PIERNAS = [
  ['Rodilla y festejá', 'La otra rodilla y festejá'],
  ['Estocada y brazo', 'La otra estocada y brazo'],
  ['Patada y brazo', 'La otra patada y brazo'],
  ['Mano a la rodilla', 'La otra mano a la rodilla'],
  ['Guerrera', 'Guerrera para el otro lado'],
  ['Paso y brazos al viento', 'Paso y brazos al viento para el otro lado'],
  ['Patada y avión', 'La otra patada y avión'],
  ['Árbol', 'Árbol con la otra pierna'],
].map((par) => par.map(pose));
const [AGACHE, ESTRELLA, CORAZON, SALTO, SENTADILLA, RANA, SALTO_ESTRELLA] = ['Manos en las rodillas', 'Estrella', 'Corazón gigante y piernas abiertas', 'Salto con los brazos arriba',
  'Sentadilla y manos en la cintura', 'Rana', 'Salto estrella'].map(pose);
// Las mismas, con los brazos libres: para arrancar una estrofa.
const LIBRES = [['Rodilla arriba', 'La otra rodilla'], ['Patada al costado', 'Patada para el otro lado'], ['Estocada', 'Estocada para el otro lado']].map((par) => par.map(pose));
const CAMBIO = .7, AIRE = 5;                    // segundos para cambiar de pie; pasos entre un movimiento de piernas y otro

const angulos = (p) => [...(p.izq ?? [245, 275]), ...(p.der ?? [295, 265])];
const firma = (p) => angulos(p).join(',');
const reflejar = (g) => (540 - g) % GIRO;
const porAngulos = new Map(POSES.map((p) => [firma(p), p]));
const espejo = new Map(POSES.map((p) => [p, porAngulos.get([...p.der, ...p.izq].map(reflejar).join(','))]));

// Una figura asimétrica se contesta del otro lado. Las simétricas se alternan entre sí.
const SIMETRICAS = POSES.filter((p) => espejo.get(p) === p);
const PAREJAS = POSES.flatMap((p) => {
  const par = espejo.get(p);
  if (par === p) return SIMETRICAS.filter((q) => q !== p).map((q) => [p, q]);
  return par ? [[p, par]] : [];
});

function distancia(a, b) {
  const fin = angulos(b);
  return angulos(a).reduce((suma, g, i) => {
    const giro = Math.abs(g - fin[i]);
    return suma + Math.min(giro, GIRO - giro);
  }, 0) / 4;
}

function azarDe(id) {
  let estado = 2166136261;
  for (const letra of id) estado = Math.imul(estado ^ letra.codePointAt(0), 16777619);
  return () => {
    estado = (estado + 0x6D2B79F5) | 0;
    let mezcla = Math.imul(estado ^ (estado >>> 15), estado | 1);
    mezcla ^= mezcla + Math.imul(mezcla ^ (mezcla >>> 7), mezcla | 61);
    return ((mezcla ^ (mezcla >>> 14)) >>> 0) / 4294967296;
  };
}

function sortear(opciones, azar, peso) {
  const pesos = opciones.map(peso);
  let ficha = azar() * pesos.reduce((suma, x) => suma + x, 0);
  return opciones.find((_, i) => (ficha -= pesos[i]) < 0) ?? opciones.at(-1);
}

const girar = (lista, azar) => { const k = Math.floor(azar() * lista.length); return [...lista.slice(k), ...lista.slice(0, k)]; };
const mediana = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

/**
 * Los golpes de la canción, de a medios: [{ t, fuerte, entero }]. Los tiempos preparados caen siempre en el pulso; acá se parten al medio
 * (o en cuatro, si vienen muy separados), así todo lo que se baila cae en el ritmo.
 */
function medios(pasos) {
  const cada = pasos.length > 1 ? mediana(pasos.slice(1).map((p, i) => p.t - pasos[i].t)) : 1.8, partes = cada >= LENTO ? 4 : 2;
  const salida = pasos.flatMap(({ t, fuerte = false }, i) => {
    const hueco = (pasos[i + 1]?.t ?? t) - t;
    return Array.from({ length: hueco ? partes : 1 }, (_, k) => ({ t: +(t + hueco * k / partes).toFixed(3), fuerte }));
  });
  return { salida, golpe: cada / (partes / 2) };
}

/** Arma la coreo sobre los tiempos preparados en cada canción: [{ t, pose, fuerte }]. La misma canción da siempre la misma. */
export function armarCoreo({ id, grupo, pasos }) {
  if (!pasos.length) return [];
  const azar = azarDe(id), { salida: marcas, golpe } = medios(pasos);
  const favoritas = SEGUN_GRUPO.get(grupo), triste = grupo === 'tristes', suave = triste || golpe / 2 < APURADO;
  // Cuanto más rápido van los pasos, menos giran los brazos de uno a otro.
  const amplitud = Math.max(-1, Math.min(1, (golpe / 2 - .8) / .25)) - (triste ? .30 : 0);
  const cantidadEstrofas = azar() < .5 && triste ? 2 : 3;
  // La cadera cansa si se repite: nunca es la base del estribillo, y como mucho lo es de una estrofa.
  const familias = triste ? girar([CADERA, PASO, PUNTA], azar) : [...girar([PASO, PUNTA, MARCHA], azar)];
  if (!triste) familias.splice(1 + Math.floor(azar() * 3), 0, CADERA);
  const lado = Number(azar() < .5), otro = 1 - lado;
  const soloCuerpo = 1 + Number(azar() < .5), usados = new Set();

  const pesoPareja = ([a, b], apertura) => {
    const giro = (distancia(apertura[1], a) + distancia(a, b) + distancia(b, apertura[0])) / 3;
    const afinidad = Number(favoritas?.has(a) ?? false) + Number(favoritas?.has(b) ?? false);
    return Math.exp(amplitud * (giro - 52) / 18) * (1 + 5 * afinidad);
  };

  const frases = Array.from({ length: cantidadEstrofas + 1 }, (_, i) => {
    const familia = familias[i % familias.length];
    const par = i === soloCuerpo ? familia[0] : sortear(familia.slice(1), azar, (p) => {
      const arriba = p[0].nombre.endsWith('arriba');
      return arriba && triste ? 0 : Math.exp(amplitud * (distancia(...p) - 30) / 20);
    });
    const apertura = [par[lado], par[otro]];
    const libres = PAREJAS.filter((p) => p.every((q) => !usados.has(q)));
    const cierre = sortear(libres, azar, (p) => pesoPareja(p, apertura));
    cierre.forEach((p) => usados.add(p));
    // El estribillo es lo que más se repite: después de las piernas sigue con otra base.
    const segunda = i || triste ? [] : sortear(familias.filter((f) => f !== CADERA && f !== familia), azar, () => 1)[0];
    return [...apertura, ...cierre, ...(segunda.length ? [segunda[lado], segunda[otro]] : [])];
  });
  const ritmos = suave ? ESTROFAS_SUAVES : ESTROFAS, primero = Math.floor(azar() * ritmos.length);
  const casillas = (r) => r.flatMap(([k, dura]) => [k, ...Array(dura * 2 - 1).fill(null)]);
  const estribillo = [frases[0], casillas(suave ? ESTRIBILLO_SUAVE : ESTRIBILLO)];
  const estrofas = frases.slice(1).map((f, i) => [f, casillas(ritmos[(primero + i) % ritmos.length])]);

  let figuras, tiempos, posicion = Infinity, estrofa = 0, veniaFuerte;
  // El estribillo tiene siempre las mismas piernas; las estrofas van rotando.
  const abierta = grupo === 'amor' ? CORAZON : ESTRELLA, enOrden = (par) => [par[lado], par[otro]];
  const propias = [[abierta, SALTO], [RANA, SALTO_ESTRELLA], ...(grupo === 'saltar' ? [] : [1, 2, 4, 6].map((i) => enOrden(PARES_PIERNAS[i])))];
  const delEstribillo = propias[Math.floor(azar() * propias.length)];
  const quedan = (lista) => girar(lista, azar).filter((x) => !delEstribillo.includes(x) && !delEstribillo.includes(x[0]));
  const pares = quedan(PARES_PIERNAS), sueltas = quedan([AGACHE, abierta, SENTADILLA, SALTO, RANA, SALTO_ESTRELLA]), libres = girar(LIBRES, azar);
  let pareja = null, ultimaPierna = -AIRE, vaPar = azar() < .5, cualPar = 0, cualSuelta = 0, cualLibre = 0, conPiernas = azar() < .5;
  const salida = [];
  for (const [i, { t, fuerte }] of marcas.entries()) {
    // Si cambia la fuerza en medio de un par, terminá el movimiento del otro lado.
    if (!pareja && (!(posicion < tiempos?.length) || fuerte !== veniaFuerte)) {
      [figuras, tiempos] = fuerte ? estribillo : estrofas[estrofa++ % estrofas.length];
      posicion = 0;
      veniaFuerte = fuerte;
      if (!fuerte) conPiernas = !conPiernas;
    }
    const k = tiempos[posicion++];
    if (k === null) continue;
    let figura = pareja ?? figuras[k];
    if (pareja) pareja = null;
    else if (k === 0 && posicion === 1 && conPiernas && !triste && !fuerte) {        // una estrofa sí y una no arrancan con las piernas
      [figura, pareja] = enOrden(libres[cualLibre++ % libres.length]);
      ultimaPierna = salida.length + 1;
    } else if (k === 0 && figuras[4] && posicion - 1 > tiempos.indexOf(2)) [, , , , figura, pareja] = figuras;
    else if (k === 0) pareja = figuras[1];
    else if (k === 2 && !triste && fuerte) {
      // La primera vez de cada frase, con las piernas; si se repite al doble, con los brazos.
      if (tiempos.indexOf(2) === posicion - 1) [figura, pareja] = delEstribillo;
    } else if (k === 2 && !triste && salida.length - ultimaPierna >= AIRE) {
      const respuesta = marcas[i + tiempos.indexOf(3, posicion) - posicion + 1];
      ultimaPierna = salida.length;
      if (vaPar && respuesta?.t - t >= CAMBIO) {
        [figura, pareja] = enOrden(pares[cualPar++ % pares.length]);
      } else figura = sueltas[cualSuelta++ % sueltas.length];
      vaPar = !vaPar;
    }
    salida.push({ t, pose: figura, fuerte });
  }
  // El final puede caer antes de la respuesta. Si queda espacio, completá el par en el último medio golpe.
  if (pareja && marcas.at(-1).t > salida.at(-1).t) salida.push({ ...marcas.at(-1), pose: pareja });
  else if (pareja && salida.length > 1) {
    const anterior = salida.at(-2).pose;
    salida.at(-1).pose = pose(anterior.nombre === 'Alitas' ? 'Jarra' : 'Alitas');
  }
  return salida;
}
