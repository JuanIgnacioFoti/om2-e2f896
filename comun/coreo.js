import { POSES } from './baile.js';

const GIRO = 360;
const TAM_FRASE = 8;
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

/** Reparte poses sobre los tiempos preparados en cada canción. */
export function armarCoreo({ id, bpm = 110, grupo, pasos }) {
  if (!pasos.length) return [];
  const azar = azarDe(id);
  const favoritas = SEGUN_GRUPO.get(grupo);
  const amplitud = Math.max(-1, Math.min(1, (112 - bpm) / 42)) - (grupo === 'tristes' ? .30 : 0);
  const cantidadEstrofas = azar() < .5 ? 2 : 3;
  const inicios = new Set(), segundos = new Set(), aperturas = [];

  const pesoPareja = ([a, b], anterior) => {
    const propio = distancia(a, b);
    const giro = anterior ? (distancia(anterior, a) + propio) / 2 : propio;
    const afinidad = Number(favoritas?.has(a) ?? false) + Number(favoritas?.has(b) ?? false);
    return Math.exp(amplitud * (giro - 52) / 18) * (1 + 2.5 * afinidad);
  };

  // Cada frase reserva su primera pose. Así tampoco se repite en una
  // unión si una tanda de ocho se corta antes por un cambio de fuerza.
  for (let i = 0; i <= cantidadEstrofas; i++) {
    const opciones = APERTURAS.filter(([a, b]) => !inicios.has(a) && !inicios.has(b) && !segundos.has(a));
    const apertura = sortear(opciones, azar, (par) => pesoPareja(par));
    aperturas.push(apertura);
    inicios.add(apertura[0]);
    segundos.add(apertura[1]);
  }
  const disponibles = PAREJAS.filter((par) => par.every((p) => !inicios.has(p)));
  const cierres = disponibles.filter(([a, b]) => espejo.get(a) === b && !FACILES.has(a));

  const [estribillo, ...estrofas] = aperturas.map((apertura, indice) => {
    const frase = [...apertura];
    while (frase.length < TAM_FRASE) {
      const ultimo = frase.at(-1);
      const opciones = (frase.length === TAM_FRASE - 2 ? cierres : disponibles).filter(([a]) => a !== ultimo);
      const par = sortear(opciones, azar, (pareja) => {
        const nuevas = pareja.filter((p) => !frase.includes(p)).length;
        const arranque = indice === 1 && frase.length === 2 && pareja.every((p) => FACILES.has(p)) ? 2 : 1;
        return pesoPareja(pareja, ultimo) * (1 + nuevas) * arranque;
      });
      frase.push(...par);
    }
    return frase;
  });

  let frase, posicion = TAM_FRASE, estrofa = 0, veniaFuerte;
  return pasos.map(({ t, fuerte = false }) => {
    if (posicion === TAM_FRASE || fuerte !== veniaFuerte) {
      frase = fuerte ? estribillo : estrofas[estrofa++ % estrofas.length];
      posicion = 0;
      veniaFuerte = fuerte;
    }
    return { t, pose: frase[posicion++], fuerte };
  });
}
