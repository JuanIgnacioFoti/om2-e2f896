import { POSES } from './baile.js';

const GIRO = 360;
const TAM_FRASE = 4;                            // A y B, fáciles; C y D, un paso y su espejo

// Los ritmos de una frase: [pose, cuánto dura], en golpes. Cada una dura 8 golpes. Primero se aprende despacio y después se repite al doble.
const ritmo = (t) => t.split(' ').map((x) => ['ABCD'.indexOf(x[0]), { '': 1, '+': 1.5, '-': .5, '=': 2 }[x.slice(1)]]);
const ESTROFAS = [
  'A B A- B- A- B- C D C- D- C- D-',
  'A+ B- A+ B- C D C- D- C- D-',
  'A B C D A- B- A- B- C- D- C- D-',
].map(ritmo);
const ESTRIBILLO = ritmo('A- B- A- B- C D A- B- A- B- C- D- C- D-');
// Para las lentas y para las que ya vienen rápidas: igual acelera, pero con más aire.
const ESTROFAS_SUAVES = ['A= B= A B A- B- A- B-', 'A B A B C D C- D- C- D-', 'A+ B- A+ B- C= D='].map(ritmo);
const ESTRIBILLO_SUAVE = ritmo('A B A- B- A- B- C D C- D- C- D-');
const LENTO = 2.2, APURADO = .7;                // segundos: un golpe nunca es más largo que eso, y un paso más corto ya pide aire
const nombres = (lista) => new Set(POSES.filter((p) => lista.includes(p.nombre)));
const FACILES = nombres([
  'Avión', 'Festejo', 'Cactus', 'Jarra', 'Manos arriba', 'Bandeja', 'Bandeja al revés', 'Alitas', 'Corazón de bolsillo',
]);
const SEGUN_GRUPO = new Map([
  ['amor', nombres(['Corazón gigante', 'Corazón de bolsillo'])],
  ['saltar', nombres(['Festejo', 'Manos arriba'])],
  ['tristes', nombres(['Jarra', 'Bandeja', 'Bandeja al revés', 'Alitas', 'Corazón de bolsillo', 'Remo', 'Remo al revés'])],
]);

const angulos = (p) => [...p.izq, ...p.der];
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
const APERTURAS = PAREJAS.filter((par) => par.every((p) => FACILES.has(p)));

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

const mediana = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

/**
 * Los golpes de la canción, de a medios: [{ t, fuerte, entero }]. Los tiempos preparados caen siempre en el pulso; acá se parten al medio
 * (o en cuatro, si vienen muy separados), así todo lo que se baila cae en el ritmo.
 */
function medios(pasos) {
  const cada = pasos.length > 1 ? mediana(pasos.slice(1).map((p, i) => p.t - pasos[i].t)) : 1.8, partes = cada >= LENTO ? 4 : 2;
  const salida = pasos.flatMap(({ t, fuerte = false }, i) => {
    const hueco = Math.min(pasos[i + 1]?.t - t || 0, cada * 1.4);
    return Array.from({ length: hueco ? partes : 1 }, (_, k) => ({ t: +(t + hueco * k / partes).toFixed(3), fuerte }));
  });
  return { salida, golpe: cada / (partes / 2) };
}

/** Arma la coreo sobre los tiempos preparados en cada canción: [{ t, pose, fuerte }]. La misma canción da siempre la misma. */
export function armarCoreo({ id, grupo, pasos }) {
  if (!pasos.length) return [];
  const azar = azarDe(id), { salida: marcas, golpe } = medios(pasos);
  const favoritas = SEGUN_GRUPO.get(grupo), suave = grupo === 'tristes' || golpe / 2 < APURADO;
  // Cuanto más rápido van los pasos, menos giran los brazos de uno a otro.
  const amplitud = Math.max(-1, Math.min(1, (golpe / 2 - .8) / .25)) - (grupo === 'tristes' ? .30 : 0);
  const cantidadEstrofas = azar() < .5 ? 2 : 3;
  const inicios = new Set(), segundos = new Set(), aperturas = [];

  const pesoPareja = ([a, b], anterior) => {
    const propio = distancia(a, b);
    const giro = anterior ? (distancia(anterior, a) + propio) / 2 : propio;
    const afinidad = Number(favoritas?.has(a) ?? false) + Number(favoritas?.has(b) ?? false);
    return Math.exp(amplitud * (giro - 52) / 18) * (1 + 5 * afinidad);
  };

  // Cada frase reserva su primera pose. Así tampoco se repite en una
  // unión si una frase se corta antes por un cambio de fuerza.
  for (let i = 0; i <= cantidadEstrofas; i++) {
    const opciones = APERTURAS.filter(([a, b]) => !inicios.has(a) && !inicios.has(b) && !segundos.has(a));
    const apertura = sortear(opciones, azar, (par) => pesoPareja(par));
    aperturas.push(apertura);
    inicios.add(apertura[0]);
    segundos.add(apertura[1]);
  }
  const disponibles = PAREJAS.filter((par) => par.every((p) => !inicios.has(p)));
  const cierres = disponibles.filter(([a, b]) => espejo.get(a) === b && !FACILES.has(a)), usados = new Set();

  const frases = aperturas.map((apertura) => {
    const frase = [...apertura];
    while (frase.length < TAM_FRASE) {
      const ultimo = frase.at(-1), libres = cierres.filter(([a]) => a !== ultimo && !usados.has(a));
      const par = sortear(libres.length ? libres : cierres, azar, (pareja) => pesoPareja(pareja, ultimo));
      par.forEach((p) => usados.add(p));          // cada frase cierra con un paso distinto
      frase.push(...par);
    }
    return frase;
  });
  const ritmos = suave ? ESTROFAS_SUAVES : ESTROFAS, primero = Math.floor(azar() * ritmos.length);
  const conRitmo = (poses, r) => r.flatMap(([k, dura]) => [poses[k], ...Array(dura * 2 - 1).fill(null)]);       // una casilla cada medio golpe
  const estribillo = conRitmo(frases[0], suave ? ESTRIBILLO_SUAVE : ESTRIBILLO);
  const estrofas = frases.slice(1).map((f, i) => conRitmo(f, ritmos[(primero + i) % ritmos.length]));

  let frase, posicion = Infinity, estrofa = 0, veniaFuerte;
  const salida = [];
  for (const { t, fuerte } of marcas) {
    if (!(posicion < frase?.length) || fuerte !== veniaFuerte) {
      frase = fuerte ? estribillo : estrofas[estrofa++ % estrofas.length];
      posicion = 0;
      veniaFuerte = fuerte;
    }
    const pose = frase[posicion++];
    if (pose) salida.push({ t, pose, fuerte });
  }
  return salida;
}
