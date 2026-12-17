// Lo que se dibuja encima del show: la letra con las notas y los muñequitos de la coreo.
import { filasDe } from '../comun/renglones.js';

const CREMA = '#fff6e6', TINTA = '#1a1436';
export const COLOR = { ella: '#ffcf5a', el: '#c39bff', ambas: '#ff9ecb' };       // Taylor, amarillo; Olivia, violeta; las dos a la vez, rosa

export class Hud {
  constructor(lienzo) {
    this.lienzo = lienzo;
    this.c = lienzo.getContext('2d');
    this.traza = [];
  }

  limpiar() {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    if (this.lienzo.width !== w || this.lienzo.height !== h) { this.lienzo.width = w; this.lienzo.height = h; }
    this.c.setTransform(d, 0, 0, d, 0, 0);
    this.c.clearRect(0, 0, innerWidth, innerHeight);
    this.W = innerWidth; this.H = innerHeight;
    // La letra, lo más grande que se pueda: se lee desde lejos, bailando. Acostado, dos filas; parado, tres.
    this.acostado = this.W > this.H;
    this.filas = this.acostado ? 2 : 3;
    this.T = this.acostado ? Math.min(this.H * (this.H < 500 ? .155 : .108), this.W * .07) : Math.min(this.W * .125, this.H * .06);
    this.porFila = Math.max(10, Math.floor(this.W * .92 / (this.T * .53)));
  }

  /** Muñequito de palitos con la pose. */
  palitos(pose, x, y, t, color) {
    const c = this.c, r = Math.PI / 180;
    const punta = (p, g, l) => [p[0] + Math.cos(g * r) * l, p[1] - Math.sin(g * r) * l];
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = t * .078;
    c.lineCap = c.lineJoin = 'round';
    const hombro = y - t * .16, cadera = y + t * .14;
    const linea = (...p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };
    c.beginPath(); c.arc(x, y - t * .33, t * .09, 0, 7); c.fill();
    c.beginPath(); c.moveTo(x - t * .10, hombro); c.lineTo(x + t * .10, hombro); c.lineTo(x + t * .07, cadera); c.lineTo(x - t * .07, cadera); c.closePath(); c.fill(); c.stroke();
    linea([x - t * .05, cadera], [x - t * .1, y + t * .44]);
    linea([x + t * .05, cadera], [x + t * .1, y + t * .44]);
    for (const [s, [g1, g2]] of [[-1, pose.izq ?? [255, 275]], [1, pose.der ?? [285, 265]]]) {
      const h = [x + s * t * .10, hombro], codo = punta(h, g1, t * .17);
      linea(h, codo, punta(codo, g2, t * .17));
    }
  }

  /** Lo que mide el cuadro de las poses. grande = solo baile, sin letra. */
  tamPose(grande, abajo) {
    if (grande) return this.acostado ? this.H * (this.H < 500 ? .34 : .27) : this.W * .34;
    return this.acostado ? Math.min(this.H * .235, (this.H - abajo - (this.H < 500 ? 44 : 90)) / 1.3) : this.W * .25;
  }

  /**
   * Cómo se reparte la pantalla del show. letra y poses: si hay. grande: solo baile. Devuelve lo que ocupa la letra («abajo», para coreo) y cuánto se
   * corre el escenario para que los personajes queden en el lugar libre: «corre» a la izquierda y «sube».
   */
  lugar({ letra, poses, grande }) {
    const abajo = letra ? this.altoLetra : 8;
    return {
      abajo,
      corre: poses && this.acostado ? this.tamPose(grande, abajo) * (grande ? .55 : .75) : 0,
      sube: letra ? Math.min(this.altoLetra * .34, this.H * .17) : this.acostado ? this.H * .05 : 0,
    };
  }

  /**
   * La fila de poses: corren hacia la izquierda y hay que estar en la pose cuando llegan al marco.
   * de(t): a quién le toca la de ese momento, 'ella', 'el' o 'ambas' (color).
   */
  coreo(pasos, t, { de, grande, abajo }) {
    const c = this.c, tam = this.tamPose(grande, abajo), y = this.H - abajo - tam * .62, v = tam * 1.5;      // v: lo que corren por segundo
    const marco = this.W - tam * (this.acostado ? 3.1 : 2.35), seg = (this.W - marco) / v + .4, color = (q) => COLOR[q] ?? CREMA;
    const proximos = pasos.filter((p) => p.t > t - .3 && p.t < t + seg);
    if (!proximos.length) return;
    c.save();
    c.beginPath(); c.roundRect(marco - tam * .58, y - tam * .62, this.W - marco + tam * 1.2, tam * 1.22, tam * .16);
    c.fillStyle = '#1a1436c4'; c.fill(); c.clip();
    for (const p of proximos.reverse()) {
      const x = marco + (p.t < t ? (p.t - t) * .4 : p.t - t) * v, cerca = Math.max(0, 1 - Math.abs(p.t - t) / .3);
      c.globalAlpha = p.t < t ? Math.max(0, 1 - (t - p.t) / .3) : 1;
      this.palitos(p.pose, x, y, tam * (.8 + .22 * cerca), color(de(p.t)));
    }
    c.restore();
    const pulso = Math.max(0, 1 - Math.abs(proximos.at(-1).t - t) / .25);
    c.strokeStyle = color(de(t));
    c.lineWidth = 3 + pulso * 6;
    c.beginPath(); c.roundRect(marco - tam * .54, y - tam * .56, tam * 1.08, tam * 1.1, tam * .14); c.stroke();
  }

  /** Las filas de la letra para este tamaño de pantalla (se arman una sola vez). */
  #filasDe(cancion) {
    const k = `${cancion.id}|${this.porFila}`;
    if (this.clave !== k) { this.clave = k; this.lista = filasDe(cancion, this.porFila); this.sube = { i: 0, t: -9 }; }
    return this.lista;
  }

  /** Lo que ocupa abajo la letra, con las notas. */
  get altoLetra() { return this.T * (.95 + this.filas * 1.14 + .22); }

  /**
   * Letra y notas. nota = lo que se canta ahora; de(renglón) = quién lo canta; nombre(g) = cómo se llama. Devuelve el alto que ocupó.
   * Arriba, lo que se canta; abajo, lo que viene, del color de quien lo canta. Al terminar una fila, las de abajo suben.
   */
  letra(cancion, t, { nota, de, nombre }) {
    const { notas, renglones } = cancion, c = this.c, W = this.W, T = this.T, filas = this.#filasDe(cancion);
    const i = filas.findIndex((x) => t < x.fin + .1);
    if (i < 0) return 0;
    const r = filas[i].renglon, R = renglones[r], alto = this.altoLetra, y0 = this.H - alto;
    const g = c.createLinearGradient(0, y0 - T * .9, 0, this.H);
    g.addColorStop(0, '#1a143600'); g.addColorStop(.22, '#1a1436d9'); g.addColorStop(1, '#1a1436f5');
    c.fillStyle = g; c.fillRect(0, y0 - T * .9, W, this.H);
    this.#notas(notas, R, t, nota, COLOR[de(r)], y0);
    if (this.sube.i !== i) this.sube = { i, t };
    const falta = Math.max(0, 1 - (t - this.sube.t) / .2) ** 2, y1 = y0 + T * .95;       // 1 = recién empieza a subir
    for (let k = i; k < Math.min(filas.length, i + this.filas); k++) {
      const f = filas[k], q = de(f.renglon), antes = filas[k - 1], ultima = k === i + this.filas - 1;
      // Al empezar cada turno va el nombre, para que se sepa de quién es lo que viene.
      const nuevo = !antes || de(antes.renglon) !== q;
      this.#fila(f, t, y1 + (k - i + falta * (ultima ? .3 : 1) + .82) * T * 1.14, { color: COLOR[q], ahora: k === i, aparece: (k === i ? 1 : .78) * (ultima ? 1 - falta : 1), cartel: nuevo ? nombre(q) : null });
    }
    return alto + T * .5;
  }

  #fila(f, t, y, { color, ahora, aparece, cartel }) {
    const c = this.c, W = this.W;
    let T = this.T;
    const letra = (x) => { c.font = `600 ${x}px Fredoka, sans-serif`; };
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    letra(T * .5);
    let chapa = cartel ? c.measureText(cartel).width + T * .5 : 0;
    letra(T);
    let total = c.measureText(f.texto).width;
    const sobra = W * .95 / (total + chapa * 1.12);
    if (sobra < 1) { T *= sobra; total *= sobra; chapa *= sobra; letra(T); }
    let x = (W - total - chapa * 1.12) / 2;
    c.globalAlpha = aparece;
    if (cartel) {
      c.fillStyle = color;
      c.beginPath(); c.roundRect(x, y - T * .72, chapa, T * .8, T * .4); c.fill();
      c.fillStyle = TINTA; letra(T * .5);
      c.fillText(cartel, x + T * .25, y - T * .15);
      letra(T);
      x += chapa * 1.12;
    }
    const i = ahora ? f.silabas.findLastIndex((s) => t >= s.inicio) : -1;
    f.silabas.forEach((q, k) => {
      const ancho = c.measureText(q.s).width, sola = q.s.trimEnd();
      if (k === i && t < q.fin + .35) {          // la palabra de ahora: marcada con el color de quien canta
        const w = c.measureText(sola).width;
        c.fillStyle = color;
        c.beginPath(); c.roundRect(x - T * .14, y - T * .84, w + T * .28, T * 1.1, T * .2); c.fill();
        c.fillStyle = TINTA;
      } else {
        c.lineWidth = T * .13; c.strokeStyle = '#120d2ad0'; c.strokeText(sola, x, y);
        c.fillStyle = k <= i ? '#ffffff80' : color;
      }
      c.fillText(sola, x, y);
      x += ancho;
    });
    c.globalAlpha = 1;
  }

  /** Las notas del renglón, y arriba lo que se está cantando. */
  #notas(notas, R, t, nota, color, y0) {
    const c = this.c, W = this.W, B = this.T * .95, x0 = W * .06, ancho = W * .88, dur = R.fin - R.inicio, X = (s) => x0 + (s - R.inicio) / dur * ancho;
    const suyas = notas.slice(R.desde, R.hasta), min = Math.min(...suyas.map((n) => n.midi)), max = Math.max(...suyas.map((n) => n.midi));
    const gr = B * .17, paso = Math.min(B * .1, B * .62 / Math.max(1, max - min)), Y = (m) => y0 + B * .45 - (m - (min + max) / 2) * paso;
    for (const n of suyas) {
      const ya = t > n.fin, ahora = t >= n.inicio && !ya;
      c.fillStyle = ahora ? color : ya ? '#7a6cb8' : '#b9addf';
      c.beginPath(); c.roundRect(X(n.inicio), Y(n.midi) - gr / 2, Math.max(gr, X(n.fin) - X(n.inicio)), gr, gr / 2); c.fill();
    }
    const actual = suyas.find((n) => t >= n.inicio && t < n.fin + .1) || suyas.find((n) => t < n.inicio);
    if (nota !== null && nota !== undefined && actual) {
      let m = nota;
      while (m - actual.midi > 6) m -= 12;
      while (m - actual.midi < -6) m += 12;
      this.traza.push({ t, m, bien: Math.abs(m - actual.midi) < 1.3 });
    }
    this.traza = this.traza.filter((p) => p.t >= R.inicio - .05 && p.t <= t + .1);
    for (const p of this.traza) {
      c.fillStyle = p.bien ? '#7dffb0' : '#ff8a80';
      c.beginPath(); c.arc(X(p.t), Math.max(y0 - B * .1, Math.min(y0 + B, Y(p.m))), gr * .38, 0, 7); c.fill();
    }
    if (t > R.inicio - .6) { c.fillStyle = CREMA; c.fillRect(X(Math.max(R.inicio, t)) - 1.5, y0 - B * .05, 3, B); }
  }
}
