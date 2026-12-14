// Lo que se dibuja encima del show: la letra con las notas y los muñequitos de la coreo.
const CREMA = '#fff6e6', ORO = '#ffcf5a', VIOLETA = '#a97bf0';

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
    this.u = (this.W < this.H ? this.W * 1.55 : Math.min(this.W, this.H * 1.5)) / 100;     // unidad de tamaño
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
    for (const [s, [g1, g2]] of [[-1, pose.izq], [1, pose.der]]) {
      const h = [x + s * t * .10, hombro], codo = punta(h, g1, t * .17);
      linea(h, codo, punta(codo, g2, t * .17));
    }
  }

  /**
   * La fila de poses: corren hacia la izquierda y hay que estar en la pose cuando llegan al marco.
   * de: 'ella', 'el' o 'ambas' (color del marco).
   */
  coreo(pasos, t, { de, grande, abajo }) {
    const c = this.c, tam = this.u * (grande ? 17 : 12.5), y = this.H - abajo - tam * .62;
    const marco = this.W - tam * (this.W > this.H ? 2.25 : 2.1), seg = this.W > this.H ? 3.6 : 2.6;
    const color = de === 'ella' ? ORO : de === 'el' ? VIOLETA : CREMA;
    const proximos = pasos.filter((p) => p.t > t - .3 && p.t < t + seg);
    if (!proximos.length) return;
    c.save();
    c.beginPath(); c.roundRect(marco - tam * .58, y - tam * .62, this.W - marco + tam * 1.2, tam * 1.22, tam * .16);
    c.fillStyle = '#1a1436b8'; c.fill(); c.clip();
    for (const p of proximos.reverse()) {
      const f = (p.t - t) / seg, x = marco + f * tam * (grande ? 4.2 : 3.6), cerca = Math.max(0, 1 - Math.abs(p.t - t) / .35);
      c.globalAlpha = p.t < t ? Math.max(0, 1 - (t - p.t) / .3) : 1;
      this.palitos(p.pose, x, y, tam * (.82 + .22 * cerca), cerca > .1 ? color : '#d9d0f5');
    }
    c.restore();
    const pulso = Math.max(0, 1 - Math.abs(proximos.at(-1).t - t) / .3);
    c.strokeStyle = color;
    c.lineWidth = 3 + pulso * 5;
    c.beginPath(); c.roundRect(marco - tam * .54, y - tam * .56, tam * 1.08, tam * 1.1, tam * .14); c.stroke();
  }

  /** Letra y notas. nota = lo que se canta ahora. Devuelve el alto que ocupó. */
  letra(cancion, t, { nota, de }) {
    const { notas, renglones } = cancion, c = this.c, W = this.W, u = this.u;
    let r = renglones.findIndex((x) => t < x.fin - .05);
    if (r < 0) return 0;
    const R = renglones[r], alto = u * 17, y0 = this.H - alto - u * 1.5, color = de === 'ella' ? ORO : VIOLETA;
    const g = c.createLinearGradient(0, y0 - u * 5, 0, this.H);
    g.addColorStop(0, '#1a143600'); g.addColorStop(.28, '#1a1436d9'); g.addColorStop(1, '#1a1436f2');
    c.fillStyle = g; c.fillRect(0, y0 - u * 5, W, this.H);

    // Barras de notas del renglón
    const x0 = W * .09, ancho = W * .82, dur = R.fin - R.inicio, X = (s) => x0 + (s - R.inicio) / dur * ancho;
    const suyas = notas.slice(R.desde, R.hasta), min = Math.min(...suyas.map((n) => n.midi)), max = Math.max(...suyas.map((n) => n.midi));
    const centro = (min + max) / 2, paso = Math.min(u * .75, u * 6.5 / Math.max(6, max - min)), Y = (m) => y0 + u * 3.4 - (m - centro) * paso, gr = u * 1.15;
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
      c.beginPath(); c.arc(X(p.t), Y(p.m), u * .42, 0, 7); c.fill();
    }
    if (t > R.inicio - .6) { c.fillStyle = CREMA; c.fillRect(X(Math.max(R.inicio, t)) - 1.5, y0 - u * .6, 3, u * 8); }

    // Renglón actual y el que sigue
    const escribir = (q, y, t_, vivo) => {
      const sil = notas.slice(q.desde, q.hasta).map((n) => ({ n, s: n.silaba.endsWith('-') ? n.silaba.slice(0, -1) : n.silaba.endsWith('‑') ? n.silaba : n.silaba + ' ' }));
      c.font = `600 ${t_}px Fredoka, sans-serif`;
      let total = c.measureText(sil.map((x) => x.s).join('')).width;
      if (total > W * .94) { t_ *= W * .94 / total; c.font = `600 ${t_}px Fredoka, sans-serif`; total = W * .94; }
      let x = (W - total) / 2;
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      for (const { n, s } of sil) {
        c.fillStyle = !vivo ? '#9d91cf' : t >= n.fin ? '#d6ccf5' : t >= n.inicio ? color : CREMA;
        c.fillText(s, x, y);
        x += c.measureText(s).width;
      }
    };
    escribir(R, y0 + u * 11.4, u * 4.1, true);
    if (renglones[r + 1]) escribir(renglones[r + 1], y0 + u * 15.6, u * 2.5, false);
    return alto + u * 5;
  }
}
