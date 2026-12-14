// Cuando juegan dos, el detector busca a cada uno en su parte de la imagen: en la imagen entera pierde seguido a uno de los dos.
// El corte no está fijo al medio: sigue a las personas. Acá x va de 0 a 1 en la imagen de la cámara, sin espejar.
import { P } from './baile.js';

const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const PACIENCIA = 5;                           // análisis sin ver al que falta antes de buscarlo del otro lado

export const medio = (p) => (p[P.hombroI].x + p[P.hombroD].x + p[P.caderaI].x + p[P.caderaD].x) / 4;
const ancho = (p) => Math.abs(p[P.hombroI].x - p[P.hombroD].x);

export class Ventanas {
  constructor() { this.reiniciar(); }

  reiniciar() { this.corte = .5; this.solape = .1; this.faltas = 0; this.lado = 0; }

  /** Las dos partes a analizar: [{ x, w }, { x, w }]. Se pisan un poco para no cortar los brazos. */
  partes() {
    const a = limitar(this.corte + this.solape, .3, 1), b = limitar(this.corte - this.solape, 0, .7);
    return [{ x: 0, w: a }, { x: b, w: 1 - b }];
  }

  /** porParte: el cuerpo que se vio en cada parte (o null). Devuelve los cuerpos en la imagen entera, sin repetidos, y acomoda el corte. */
  recibir(porParte, partes) {
    let lista = porParte.map((c, i) => c && c.map((p) => ({ ...p, x: partes[i].x + p.x * partes[i].w }))).filter(Boolean);
    // Si las dos partes vieron a la misma persona, cuenta una sola vez.
    if (lista.length === 2 && Math.abs(medio(lista[0]) - medio(lista[1])) < Math.max(.05, Math.min(ancho(lista[0]), ancho(lista[1])) * .6)) lista = [lista[0]];
    this.#acomodar(lista);
    return lista;
  }

  #acomodar(lista) {
    let corte = this.corte, solape = .1;
    if (lista.length === 2) {
      const [a, b] = lista.map(medio);
      corte = (a + b) / 2;
      solape = limitar(Math.abs(a - b) * .3, .03, .1);
      this.faltas = 0;
      this.lado = 0;
    } else if (lista.length === 1) {
      // Falta uno: se lo busca al costado del otro, primero donde hay más lugar y después del otro lado.
      const m = medio(lista[0]);
      this.lado ||= m < .5 ? 1 : -1;
      if (++this.faltas > PACIENCIA) { this.faltas = 0; this.lado = -this.lado; }
      corte = m + this.lado * (ancho(lista[0]) * .75 + .05);
      solape = .04;
    } else { corte = .5; this.faltas = 0; this.lado = 0; }
    corte = limitar(corte, .2, .8);
    // Mover el corte le hace perder el hilo al detector: solo si hace falta.
    if (Math.abs(corte - this.corte) > .06 || (lista.length < 2 && solape !== this.solape)) { this.corte = corte; this.solape = solape; }
  }
}
