// La letra: dónde se corta cada renglón, quién canta cada uno y cómo se parte para que entre en la pantalla.

const YO = /^i(['’]\w+)?[,.!?]*$/i;                         // «I» va siempre con mayúscula: no dice nada
const COLGADAS = new Set(('the a an of to in and or my your for on at with that from but so if when like it\'s i\'m you\'re i i\'ve i\'d '
  + 'el la los las lo un una de del en y o que a mi tu me te se con por para como su al no si es').split(' '));      // un renglón no termina bien acá
const limpia = (p) => p.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']/gu, '');

/** Las palabras de una canción de ellos: { texto, desde, hasta (notas), inicio, fin }. Una nota «-» alarga la palabra anterior. */
function palabrasDe(notas) {
  const salida = [];
  notas.forEach((n, i) => {
    if (n.silaba === '-' && salida.length) Object.assign(salida.at(-1), { hasta: i + 1, fin: n.fin });
    else salida.push({ texto: n.silaba, desde: i, hasta: i + 1, inicio: n.inicio, fin: n.fin });
  });
  return salida;
}

/** Cuánto conviene cortar entre dos palabras: pausas, mayúsculas, puntos y comas. */
function corte(antes, p, empezaba) {
  const pausa = Math.max(0, p.inicio - antes.fin), ultima = limpia(antes.texto), cuelga = COLGADAS.has(ultima);
  let x = Math.min(pausa, 1.1) * 3;
  if (/^[¿¡"'(]*\p{Lu}/u.test(p.texto)) x += YO.test(p.texto) ? (cuelga ? 0 : .8) : cuelga && !empezaba && pausa < .4 ? 0 : 4.6;      // después de «to» o «el» es un nombre propio
  if (/[.?!;:…]["')]*$/.test(antes.texto)) x += 2.5; else if (/,$/.test(antes.texto)) x += 1;
  if (empezaba) x += .8;
  return x - (cuelga ? 1.4 : 0);
}

function precio(largo) {
  return 1.6 + (largo < 14 ? (14 - largo) * .24 : largo > 32 ? (largo - 32) * .3 : 0) + (largo > 44 ? 5 : 0);
}

/**
 * Vuelve a cortar los renglones de una canción sacada de oído (el reconocedor a veces corta una palabra tarde) y reparte los turnos en las
 * pausas. Cambia «renglones» de la canción. Si la letra la escribieron ellos (letraEscrita), los cortes quedan como están.
 */
export function acomodarRenglones(c) {
  const viejos = c.renglones, duo = viejos.some((r, i) => i && r.turno < viejos[i - 1].turno);
  if (!c.letraEscrita) {
    const ps = palabrasDe(c.notas), empiezan = new Set(viejos.map((r) => r.desde)), n = ps.length;
    const mejor = [0], de = [0];
    for (let j = 1; j <= n; j++) {                           // el mejor reparto hasta la palabra j
      mejor[j] = -Infinity;
      let largo = -1;
      for (let i = j - 1; i >= 0 && j - i <= 14; i--) {
        largo += ps[i].texto.length + 1;
        if (largo > 52 && j - i > 1) break;
        const v = mejor[i] + (i ? corte(ps[i - 1], ps[i], empiezan.has(ps[i].desde)) : 0) - precio(largo);
        if (v > mejor[j]) { mejor[j] = v; de[j] = i; }
      }
    }
    const R = [];
    for (let j = n; j > 0; j = de[j]) R.unshift({ desde: ps[de[j]].desde, hasta: ps[j - 1].hasta });
    const antes = (i) => viejos.find((r) => i < r.hasta) ?? viejos.at(-1);
    for (const r of R) {
      r.inicio = c.notas[r.desde].inicio;
      r.fin = +(c.notas[r.hasta - 1].fin + .15).toFixed(3);
      const votos = new Map();
      for (let i = r.desde; i < r.hasta; i++) { const q = antes(i).turno; votos.set(q, (votos.get(q) ?? 0) + 1); }
      r.turno = [...votos].sort((a, b) => b[1] - a[1])[0][0];
    }
    R.forEach((r, i) => { if (R[i + 1]) r.fin = Math.min(r.fin, R[i + 1].inicio); });
    c.renglones = R;
  }
  if (!duo) repartirTurnos(c);
  return c;
}

/** Turnos de unos 13 segundos, cambiando en las pausas más largas, para que dé tiempo a pasar el micrófono. Los dúos siguen al disco. */
function repartirTurnos(c) {
  const R = c.renglones, mejor = [0], de = [0], pausa = (i) => Math.max(0, R[i].inicio - c.notas[R[i].desde - 1].fin);
  for (let j = 1; j <= R.length; j++) {
    mejor[j] = -Infinity;
    for (let i = j - 1; i >= 0; i--) {
      const dura = R[j - 1].fin - R[i].inicio;
      const v = mejor[i] - ((dura - 13) / 5) ** 2 + (i ? Math.min(pausa(i), 1.5) * 2.2 : 0);
      if (v > mejor[j]) { mejor[j] = v; de[j] = i; }
      if (dura > 40) break;
    }
  }
  const cortes = [];
  for (let j = R.length; j > 0; j = de[j]) cortes.unshift(de[j]);
  R.forEach((r, i) => { r.turno = cortes.findLastIndex((k) => k <= i); });
}

/**
 * La letra partida en filas de hasta «porFila» letras: [{ renglon, inicio, fin, texto, silabas: [{ s, inicio, fin }] }].
 * Un renglón largo se parte parejo, sin cortar palabras.
 */
export function filasDe({ notas, renglones }, porFila) {
  return renglones.flatMap((r, renglon) => {
    const palabras = [];
    let pegada = false;
    for (const n of notas.slice(r.desde, r.hasta)) {
      const ultima = palabras.at(-1);
      if (n.silaba === '-') { if (ultima) ultima.at(-1).fin = n.fin; continue; }
      const sigue = n.silaba.endsWith('-'), x = { s: sigue ? n.silaba.slice(0, -1) : n.silaba, inicio: n.inicio, fin: n.fin };
      if (pegada && ultima) ultima.push(x); else palabras.push([x]);
      pegada = sigue || n.silaba.endsWith('‑');
    }
    const largo = (l) => l.reduce((a, p) => a + p.reduce((b, x) => b + x.s.length, 0), 0) + l.length - 1;
    const cuantas = Math.ceil(largo(palabras) / porFila), filas = [];
    let resto = palabras;
    for (let k = cuantas; k > 0 && resto.length; k--) {
      const meta = largo(resto) / k;
      let n = 1;
      while (n < resto.length && largo(resto.slice(0, n + 1)) <= porFila && Math.abs(largo(resto.slice(0, n + 1)) - meta) <= Math.abs(largo(resto.slice(0, n)) - meta)) n++;
      filas.push(resto.slice(0, k === 1 ? resto.length : n));
      resto = resto.slice(n);
    }
    return filas.map((f) => {
      const silabas = f.flatMap((p) => p.map((x, i) => (i === p.length - 1 ? { ...x, s: `${x.s} ` } : x)));
      silabas.at(-1).s = silabas.at(-1).s.trimEnd();
      return { renglon, inicio: silabas[0].inicio, fin: silabas.at(-1).fin, texto: silabas.map((x) => x.s).join(''), silabas };
    });
  });
}
