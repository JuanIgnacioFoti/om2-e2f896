// Lo que se dibuja encima del show: la letra con las notas y los muñequitos de la coreo.
// Acostado, las poses van en una columna a la derecha (abajo la de ahora, gigante; arriba la que sigue, más chica) y la letra usa el resto
// del ancho. Parado, las poses van arriba de la letra, a la derecha. Sin letra (modo baile), las poses son enormes.
import { filasDe } from '../comun/renglones.js';

const CREMA = '#fff6e6', TINTA = '#1a1436', CONTORNO = '#120d2a';
export const COLOR = { ella: '#ffcf5a', el: '#c39bff', ambas: '#ff9ecb' };       // Taylor, amarillo; Olivia, violeta; las dos a la vez, rosa

const ENTRA = 2.6;            // segundos antes de su momento: lo más temprano que una pose pasa al cuadro grande
const AVISA = 6;              // segundos antes: desde cuándo se ve en el cuadro chico
const PASA = .22;             // lo que tarda en pasar del cuadro chico al grande
const FIGURA = .88;           // lo que mide el muñequito, en partes del cuadro
const ANCHO = .86;            // el cuadro de las poses es un poco más alto que ancho, como el muñequito
const COSTADO = .47;          // lo mismo para los costados: un brazo estirado no se tiene que salir de la pantalla
const BORDE = .55;            // hasta dónde puede llegar algo del muñequito, desde su centro y en su alto (con FIGURA, queda adentro del cuadro)
/** Cuánto se queda en la pose después de su momento: lo mismo que el muñeco del escenario (aguante, en juego.js). */
const queda = (pasos, i) => Math.min(.45, ((pasos[i + 1]?.t ?? 1e9) - pasos[i].t) * .4);
const entre = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const suave = (x) => x * x * (3 - 2 * x);
const conAlfa = (color, a) => color + Math.round(entre(a) * 255).toString(16).padStart(2, '0');

// ---------- El muñequito ----------
// En unidades de su alto, con (0, 0) en el medio y la y para abajo: la cabeza llega a -0,48 y los pies apoyan en 0,42.

const PIERNA = .21, BRAZO = .155, HOMBRO = .1, CADERA = .06;
const LIBRES = [[258, 272], [282, 268]];        // los brazos que no hacen nada: colgando

/** La rodilla entre la cadera y el pie, doblada para el lado «lado» (-1 = la izquierda de la pantalla). */
function rodilla([hx, hy], [fx, fy], lado) {
  const dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 1e-6, h = Math.sqrt(Math.max(0, PIERNA ** 2 - (d / 2) ** 2));
  let px = -dy / d, py = dx / d;
  if (px * lado < 0) { px = -px; py = -py; }
  return [(hx + fx) / 2 + px * h, (hy + fy) / 2 + py * h];
}

/**
 * Dónde va cada parte según el movimiento del cuerpo (los de HACE en baile.js, en espejo). Devuelve la cadera, los hombros, cuánto se inclinan,
 * los pies, para dónde se doblan las rodillas (o dónde está la que sube), la flecha que muestra el movimiento y el pie que se apoya.
 */
export function esqueleto(cuerpo) {
  const e = { cad: [0, 0], hom: [0, -.3], tuerce: 0, pies: [[-.085, .42], [.085, .42]], doblan: [-1, 1], alzada: null, flecha: null, otra: null, apoya: null, sola: null };
  const s = cuerpo?.endsWith('I') ? -1 : 1;
  if (cuerpo === 'caderaI' || cuerpo === 'caderaD') {
    // La cadera sale para un lado y sube de ese lado; los hombros se quedan y se inclinan al revés.
    Object.assign(e, { cad: [s * .1, .025], hom: [-s * .014, -.29], tuerce: s * .028, pies: [[-.095, .42], [.095, .42]], doblan: [s, s] });
    e.flecha = [[s * .22, .02], [s * .43, .02]];
  } else if (cuerpo === 'pasoI' || cuerpo === 'pasoD') {
    // Todo el cuerpo se va para un lado: el pie de ese lado apoya lejos y el otro queda atrás.
    Object.assign(e, { cad: [s * .12, .035], hom: [s * .1, -.265], pies: s < 0 ? [[-.33, .42], [.02, .42]] : [[-.02, .42], [.33, .42]] });
    e.apoya = e.pies[s < 0 ? 0 : 1];
    e.flecha = [[-s * .04, .54], [s * .42, .54]];
  } else if (cuerpo === 'rodillaI' || cuerpo === 'rodillaD') {
    // Parada en una pierna y la otra rodilla arriba, a la altura de la cadera.
    Object.assign(e, { cad: [-s * .02, -.01], hom: [-s * .012, -.305] });
    const lado = s < 0 ? 0 : 1, cadera = [e.cad[0] + (lado ? CADERA : -CADERA), e.cad[1]], rod = [cadera[0] + s * .135, cadera[1] - .13];
    e.pies[1 - lado] = [-s * .065, .42];
    e.pies[lado] = [rod[0] + s * .012, rod[1] + .2];
    e.alzada = { lado, rodilla: rod };
    e.flecha = [[s * .37, .2], [s * .37, -.1]];
  } else if (cuerpo === 'agacharse') {
    // Todo más abajo, con las rodillas abiertas.
    Object.assign(e, { cad: [0, .15], hom: [0, -.13], pies: [[-.13, .42], [.13, .42]] });
    e.flecha = [[0, -.49], [0, -.335]];
  } else if (cuerpo === 'patadaI' || cuerpo === 'patadaD') {
    // Parada en una pierna, la otra estirada al costado, y el cuerpo se inclina para compensar.
    Object.assign(e, { cad: [-s * .04, 0], hom: [-s * .085, -.295], tuerce: -s * .012 });
    const lado = s < 0 ? 0 : 1;
    e.pies[1 - lado] = [-s * .1, .42];
    e.pies[lado] = [s * .38, .21];
    e.apoya = e.pies[1 - lado];
    e.flecha = [[s * .14, .46], [s * .4, .36]];
  } else if (cuerpo === 'abrir') {
    // Los dos pies bien separados.
    Object.assign(e, { cad: [0, .055], hom: [0, -.245], pies: [[-.27, .42], [.27, .42]] });
    e.flecha = [[.06, .52], [.38, .52]];
    e.otra = [[-.06, .52], [-.38, .52]];
  } else if (cuerpo === 'saltar') {
    // En el aire, con las rodillas un poco dobladas y la sombra abajo.
    Object.assign(e, { cad: [0, -.06], hom: [0, -.36], pies: [[-.085, .32], [.085, .32]], apoya: [0, .46] });
    e.flecha = [[.32, .3], [.32, .02]];
    e.otra = [[-.32, .3], [-.32, .02]];
  } else if (cuerpo === 'puntaI' || cuerpo === 'puntaD') {
    // El cuerpo queda en su lugar y un solo pie toca al costado: la otra pierna va apagada.
    Object.assign(e, { cad: [-s * .05, .05], hom: [-s * .05, -.25], pies: s < 0 ? [[-.25, .42], [.1, .42]] : [[-.1, .42], [.25, .42]], sola: s < 0 ? 0 : 1 });
    e.flecha = [[s * .08, .53], [s * .38, .53]];
  } else if (cuerpo === 'marchaI' || cuerpo === 'marchaD') {
    // Como la rodilla arriba, pero más bajita.
    Object.assign(e, { cad: [-s * .02, -.01], hom: [-s * .012, -.305], sola: s < 0 ? 0 : 1 });
    const lado = s < 0 ? 0 : 1, cadera = [e.cad[0] + (lado ? CADERA : -CADERA), e.cad[1]], rod = [cadera[0] + s * .15, cadera[1] + .1];
    e.pies[1 - lado] = [-s * .065, .42];
    e.pies[lado] = [rod[0] - s * .02, rod[1] + .2];
    e.alzada = { lado, rodilla: rod };
    e.flecha = [[s * .36, .34], [s * .36, .12]];
  } else if (cuerpo === 'sentadilla') {
    // Las piernas bien abiertas y la cadera abajo, con la espalda derecha.
    Object.assign(e, { cad: [0, .18], hom: [0, -.11], pies: [[-.25, .42], [.25, .42]] });
    e.flecha = [[0, -.48], [0, -.325]];
  } else if (cuerpo === 'estocadaI' || cuerpo === 'estocadaD') {
    // Todo el peso sobre una pierna doblada y la otra estirada para el otro lado.
    Object.assign(e, { cad: [s * .1, .13], hom: [s * .12, -.165], pies: s < 0 ? [[-.21, .42], [.265, .42]] : [[-.265, .42], [.21, .42]] });
    e.apoya = e.pies[s < 0 ? 0 : 1];
    e.flecha = [[-s * .02, .54], [s * .36, .54]];
  }
  return e;
}

// ---------- La pantalla ----------

export class Hud {
  constructor(lienzo) {
    this.lienzo = lienzo;
    this.c = lienzo.getContext('2d');
    this.traza = [];
    this.zona = null;
  }

  limpiar() {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    if (this.lienzo.width !== w || this.lienzo.height !== h) { this.lienzo.width = w; this.lienzo.height = h; }
    this.c.setTransform(d, 0, 0, d, 0, 0);
    this.c.clearRect(0, 0, innerWidth, innerHeight);
    const ahora = performance.now();
    if (this.W !== innerWidth || this.H !== innerHeight || ahora - (this.medido ?? 0) > 1000) {
      // Los bordes del iPhone (la isla y la rayita de abajo) cambian al girarlo, a veces un rato después.
      const antes = JSON.stringify([this.W, this.H, this.seguro]);
      this.W = innerWidth; this.H = innerHeight; this.medido = ahora;
      this.seguro = this.#bordes();
      if (JSON.stringify([this.W, this.H, this.seguro]) !== antes) this.zona = null;
    }
    this.acostado = this.W > this.H;
  }

  /** Lo que no se ve en el iPhone (la isla, las esquinas y la rayita de abajo), en pixeles. */
  #bordes() {
    if (typeof document === 'undefined') return { t: 0, r: 0, b: 0, l: 0 };
    if (!this.medidor) {
      this.medidor = document.createElement('div');
      this.medidor.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;'
        + 'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
      document.body.append(this.medidor);
    }
    const s = getComputedStyle(this.medidor), n = (x) => parseFloat(x) || 0;
    return { t: n(s.paddingTop), r: n(s.paddingRight), b: n(s.paddingBottom), l: n(s.paddingLeft) };
  }

  /**
   * Cómo se reparte la pantalla del show. letra y poses: si hay. grande: solo baile. Devuelve lo que ocupa la letra («abajo», para coreo) y cuánto se
   * corre el escenario para que los personajes queden en el lugar libre: «corre» a la izquierda y «sube».
   */
  lugar({ letra, poses, grande }) {
    if (!this.W) this.limpiar();
    const k = `${this.W}x${this.H}|${!!letra}|${!!poses}|${!!grande}`;
    if (this.zona?.k !== k) this.zona = this.#repartir(!!letra, !!poses, k);
    const { abajo, corre, sube } = this.zona;
    return { abajo, corre, sube };
  }

  #repartir(letra, poses, k) {
    const { W, H } = this, s = this.seguro ?? { t: 0, r: 0, b: 0, l: 0 }, acostado = W > H, chico = Math.min(W, H) < 500;
    const m = Math.max(6, Math.min(W, H) * .018), piso = Math.max(m * .8, s.b);
    const izq = Math.max(m, s.l), der = W - Math.max(m, s.r);
    const arriba = Math.max(acostado && chico ? 6 : 10, s.t) + (chico ? 48 : 72);     // el marcador
    // La letra: lo más grande que se pueda, para leerla de lejos. Con las poses al lado, un poco menos (nunca menos del 12 % del alto).
    const T = !acostado ? Math.min(W * .125, H * .06) : poses ? H * (chico ? .128 : .1) : Math.min(H * (chico ? .155 : .108), W * .07);
    const z = { k, acostado, x0: izq, x1: der, filas: acostado ? 2 : 3, T, T2: T * (acostado ? .78 : .8), B: T * (acostado ? .8 : .9), corre: 0, sube: 0 };
    z.alto = letra ? z.B + .92 * T + .33 * T + .75 * z.T2 + (z.filas - 2) * 1.08 * z.T2 + .28 * z.T2 + piso : 0;
    z.abajo = letra ? z.alto : 8;

    if (poses) {
      if (acostado && letra) {
        // Una columna a la derecha, a todo lo alto: abajo la de ahora y arriba, más chica, la que sigue.
        let b = Math.min((H - arriba - piso - m) / 1.36, W * .3 / ANCHO);
        if (!chico) b = Math.min(b, H * .46);
        z.grande = { x: der - b * ANCHO, y: H - piso - b, w: b * ANCHO, h: b };
        const n = Math.min(b * .42, z.grande.y - m - arriba);
        z.sigue = { x: der - (b * ANCHO + n) / 2, y: z.grande.y - m - n, w: n, h: n, hacia: 'abajo' };
        z.x1 = z.grande.x - m * 1.5;
      } else if (acostado) {
        // Sin letra: la de ahora, a todo lo alto, y la que sigue al lado.
        const b = Math.min(H - arriba - piso, W * .36 / ANCHO), n = b * .42;
        z.grande = { x: der - b * ANCHO, y: H - piso - b, w: b * ANCHO, h: b };
        z.sigue = { x: z.grande.x - m - n, y: H - piso - n, w: n, h: n, hacia: 'derecha' };
      } else {
        const base = letra ? H - z.alto - m : H - piso, b = Math.min(W * (letra ? .46 : .56) / ANCHO, (base - arriba) * .5), n = b * .44;
        z.grande = { x: der - b * ANCHO, y: base - b, w: b * ANCHO, h: b };
        z.sigue = { x: z.grande.x - m * 1.6 - n, y: base - n, w: n, h: n, hacia: 'derecha' };
      }
    }
    z.porFila = Math.max(10, Math.floor((z.x1 - z.x0) * .96 / (T * .53)));
    // Los personajes, en el lugar que queda libre.
    if (acostado && z.grande) z.corre = W / 2 - (izq + Math.min(z.grande.x, z.sigue.x)) / 2;
    z.sube = letra ? Math.min(z.alto * (acostado ? .4 : .34), H * .17) : acostado ? H * .05 : 0;
    return z;
  }

  /** Lo que ocupa abajo la letra, con las notas. */
  get altoLetra() { return (this.zona ?? this.#repartir(true, false, '')).alto; }

  // ---------- Coreo ----------

  /**
   * Las poses: la de ahora, gigante, se va llenando de color hasta su momento, y ahí se prende. La que sigue espera en el cuadro chico y,
   * cuando la de ahora termina, pasa al grande. de(t): a quién le toca la de ese momento, 'ella', 'el' o 'ambas' (color).
   */
  coreo(pasos, t, { de } = {}) {
    const z = this.zona;
    if (!z?.grande || !(z.sigue.h > 8) || !pasos?.length) return;           // (al girar el celu, la pantalla puede medir casi cero un instante)
    const c = this.c, G = z.grande, S = z.sigue, tinta = (p) => COLOR[de?.(p.t)] ?? CREMA;
    let i = pasos.findIndex((p, k) => p.t + queda(pasos, k) > t);
    if (i < 0) i = pasos.length;
    const p = pasos[i], ant = pasos[i - 1], sig = pasos[i + 1];
    const sale = ant ? ant.t + queda(pasos, i - 1) : -1e9, entra = p ? Math.max(sale, p.t - ENTRA) : 1e9;
    const visible = Math.max(p ? entre((AVISA - (p.t - t)) / .5) : 0, entre(1 - (t - sale) / .4));
    if (visible <= 0) return;
    const pasa = t >= entra ? suave(entre((t - entra) / Math.min(PASA, (p.t - entra) * .5))) : 0;    // 0 = en el chico, 1 = en el grande
    const ya = p && t >= p.t ? entre(1 - (t - p.t) / queda(pasos, i)) : 0;                            // 1 = justo en su momento
    const llena = t >= entra ? entre((t - entra) / (p.t - entra)) : 0;
    const chica = pasa > .5 ? (sig && sig.t - t < AVISA ? sig : null) : p && p.t - t < AVISA ? p : null;    // la que se ve en el cuadro chico
    const centro = (q) => [q.x + q.w / 2, q.y + q.h / 2];

    c.save();
    c.globalAlpha = visible;
    this.#cuadro(S, chica ? tinta(chica) : '#8a7cc8', { fondo: '#1a1436bb', ancho: Math.max(2, S.h * .025) });
    const enGrande = pasa > 0 ? p : null, color = tinta(enGrande ?? ant ?? p);
    this.#cuadro(G, color, { fondo: '#1a1436dd', llena: pasa * llena, prende: ya, ancho: Math.max(3, G.h * .016) + ya * G.h * .035 });
    if (chica) this.#flechita(z, tinta(chica));

    // La anterior se va del cuadro grande.
    const fuera = entre((t - sale) / PASA);
    if (ant && fuera < 1) {
      const [x, y] = centro(G);
      c.globalAlpha = visible * (1 - fuera);
      this.palitos(ant.pose, x, y + fuera * G.h * .08, G.h * FIGURA * (1 - .12 * fuera), tinta(ant));
    }
    // La de ahora: del chico al grande, y un saltito cuando llega su momento.
    if (p && p.t - t < AVISA) {
      const [x0, y0] = centro(S), [x1, y1] = centro(G), tam = (S.h + (G.h - S.h) * pasa) * FIGURA * (1 + .07 * ya * ya);
      c.globalAlpha = visible * (pasa > 0 ? 1 : entre((AVISA - (p.t - t)) / .5));
      this.palitos(p.pose, x0 + (x1 - x0) * pasa, y0 + (y1 - y0) * pasa, tam, tinta(p), { vaiven: pasa > .9 ? t : null });
    }
    // La que sigue aparece en el chico.
    if (sig && pasa > 0 && sig.t - t < AVISA) {
      const [x, y] = centro(S);
      c.globalAlpha = visible * pasa;
      this.palitos(sig.pose, x, y, S.h * FIGURA, tinta(sig));
    }
    c.restore();
  }

  /** Un cuadro de las poses. llena: cuánto subió el color (hasta su momento); prende: 1 justo en su momento. */
  #cuadro(q, color, { fondo, llena = 0, prende = 0, ancho }) {
    const c = this.c;
    if (!(q.w > 0 && q.h > 0)) return;
    c.beginPath(); c.roundRect(q.x, q.y, q.w, q.h, Math.min(q.w, q.h) * .1);
    c.fillStyle = fondo; c.fill();
    if (llena > 0) {
      c.save(); c.clip();
      const h = q.h * llena, y = q.y + q.h - h;
      c.fillStyle = conAlfa(color, prende > 0 ? .22 + .32 * prende : .3);
      c.fillRect(q.x, y, q.w, h);
      if (llena < 1) { c.fillStyle = color; c.fillRect(q.x, y, q.w, Math.max(3, q.h * .016)); }     // el borde de lo que sube
      c.restore();
    }
    c.strokeStyle = color; c.lineWidth = ancho; c.stroke();
  }

  /** La flechita del cuadro chico al grande. */
  #flechita(z, color) {
    const c = this.c, G = z.grande, S = z.sigue, l = G.h * .075, abajo = S.hacia === 'abajo';
    const [x, y] = abajo ? [S.x + S.w / 2, (S.y + S.h + G.y) / 2] : [(S.x + S.w + G.x) / 2, S.y + S.h / 2];
    c.beginPath();
    if (abajo) { c.moveTo(x - l, y - l * .45); c.lineTo(x + l, y - l * .45); c.lineTo(x, y + l * .6); } else { c.moveTo(x - l * .45, y - l); c.lineTo(x - l * .45, y + l); c.lineTo(x + l * .6, y); }
    c.closePath();
    c.lineJoin = 'round'; c.lineWidth = Math.max(3, l * .35); c.strokeStyle = CONTORNO; c.stroke();
    c.fillStyle = color; c.fill();
  }

  /**
   * Muñequito de cuerpo entero con la pose, centrado en (x, y) y de «alto» pixeles. Lo que hay que mover va grueso y con brillo; un brazo
   * libre (null), finito y apagado. vaiven: el tiempo, para que la flecha se mueva (null = quieta).
   */
  palitos(pose, x, y, alto, color, { vaiven = null } = {}) {
    const c = this.c, e = esqueleto(pose.cuerpo), alfa = c.globalAlpha, conCuerpo = !!pose.cuerpo, r = Math.PI / 180;
    const punta = (p, g, l) => [p[0] + Math.cos(g * r) * l, p[1] - Math.sin(g * r) * l];
    const [cx, cy] = e.cad, [hx, hy] = e.hom;
    const caderas = [[cx - CADERA, cy + e.tuerce], [cx + CADERA, cy - e.tuerce]];
    const hombros = [[hx - HOMBRO, hy - e.tuerce * .7], [hx + HOMBRO, hy + e.tuerce * .7]];
    const cabeza = [hx, hy - .118];

    // Las partes: líneas (con su ancho), círculos y el torso. fuerte = lo que hay que mover. Los brazos van aparte y arriba del torso:
    // si no, uno que cruza por delante se pierde (es del mismo color).
    const libres = [], brazos = [], cuerpo = [];
    [pose.izq, pose.der].forEach((b, k) => {
      const codo = punta(hombros[k], (b ?? LIBRES[k])[0], BRAZO), mano = punta(codo, (b ?? LIBRES[k])[1], BRAZO);
      (b ? brazos : libres).push({ linea: [hombros[k], codo, mano], ancho: b ? .07 : .042, fuerte: !!b }, { punto: mano, radio: b ? .036 : .024, fuerte: !!b });
    });
    caderas.forEach((h, k) => {
      const pie = e.pies[k], rod = e.alzada?.lado === k ? e.alzada.rodilla : rodilla(h, pie, e.doblan[k]), afuera = k ? 1 : -1;
      cuerpo.push({ linea: [h, rod, pie, [pie[0] + afuera * .045, pie[1] + .008]], ancho: conCuerpo && (e.sola ?? k) === k ? .072 : .058, fuerte: conCuerpo && (e.sola ?? k) === k });
    });
    const torso = [[hombros[0][0] - .012, hombros[0][1]], [hombros[1][0] + .012, hombros[1][1]], [caderas[1][0] + .014, caderas[1][1]], [caderas[0][0] - .014, caderas[0][1]]];
    cuerpo.push({ torso, fuerte: pose.cuerpo === 'caderaI' || pose.cuerpo === 'caderaD' || pose.cuerpo === 'agacharse' || pose.cuerpo === 'saltar' || pose.cuerpo === 'sentadilla' }, { punto: cabeza, radio: .068 });

    // Los pies quedan siempre en el mismo lugar, salvo que algo (las manos bien arriba) se salga del cuadro: ahí se baja, o se achica.
    let arriba = Infinity, abajo = -Infinity, izq = Infinity, der = -Infinity, k = 1, dy = .02;
    const mira = (q, m) => { arriba = Math.min(arriba, q[1] - m); abajo = Math.max(abajo, q[1] + m); izq = Math.min(izq, q[0] - m); der = Math.max(der, q[0] + m); };
    for (const f of [...libres, ...cuerpo, ...brazos]) {
      if (f.punto) mira(f.punto, f.radio + .02); else (f.linea ?? f.torso).forEach((q) => mira(q, (f.ancho ?? .02) / 2 + .02));
    }
    [...e.flecha ?? [], ...e.otra ?? []].forEach((q) => mira(q, .07));
    if (e.apoya) mira([e.apoya[0], e.apoya[1] + .03], .03);
    if (abajo - arriba > 2 * BORDE) { k = 2 * BORDE / (abajo - arriba); dy = -(arriba + abajo) / 2; } else if (arriba + dy < -BORDE) dy = -BORDE - arriba; else if (abajo + dy > BORDE) dy = BORDE - abajo;
    if ((der - izq) * k > 2 * COSTADO) k = 2 * COSTADO / (der - izq);          // no entra a lo ancho (los dos brazos y una pierna estirados): se achica
    const lugar = COSTADO / k, dx = Math.max(0, -lugar - izq) - Math.max(0, der - lugar);

    c.save();
    c.translate(x, y); c.scale(alto * k, alto * k); c.translate(dx, dy);
    c.lineCap = c.lineJoin = 'round';
    const camino = (f) => {
      c.beginPath();
      if (f.punto) c.arc(f.punto[0], f.punto[1], f.radio, 0, 7);
      else (f.linea ?? f.torso).forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q)));
      if (f.torso) c.closePath();
    };
    // Primero todos los brillos, después todos los contornos y arriba los colores: así las uniones no quedan marcadas.
    const capas = (lista, brillo) => {
      if (brillo) {
        c.strokeStyle = c.fillStyle = '#ffffff';
        c.globalAlpha = alfa * .3;
        for (const f of lista.filter((x) => x.fuerte)) { camino(f); c.lineWidth = (f.ancho ?? .03) + .075; c.stroke(); if (!f.linea) c.fill(); }
      }
      c.globalAlpha = alfa * (brillo ? 1 : .45);
      c.strokeStyle = c.fillStyle = CONTORNO;
      for (const f of lista) { camino(f); c.lineWidth = (f.ancho ?? 0) + .036; c.stroke(); if (!f.linea) c.fill(); }
      c.strokeStyle = c.fillStyle = color;
      for (const f of lista) { camino(f); c.lineWidth = f.ancho ?? .016; if (f.linea) c.stroke(); else { c.fill(); if (f.torso) c.stroke(); } }
    };
    if (e.apoya) {                                 // la sombrita del pie que apoya
      c.globalAlpha = alfa * .55; c.fillStyle = color;
      c.beginPath(); c.ellipse(e.apoya[0], e.apoya[1] + .03, .085, .02, 0, 0, 7); c.fill();
    }
    capas(libres, false);
    capas(cuerpo, true);
    capas(brazos, true);
    for (const f of [e.flecha, e.otra]) if (f) {
      const [[x0, y0], [x1, y1]] = f, d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d;
      const corre = vaiven === null ? 0 : (Math.sin(vaiven * 9) * .5 + .5) * .035;
      c.globalAlpha = alfa;
      this.#flecha([x0 + ux * corre, y0 + uy * corre], [x1 + ux * corre, y1 + uy * corre], .05);
    }
    c.restore();
  }

  /** Flecha gruesa, crema con borde oscuro, de «de» a «a» (en las unidades de lo que se esté dibujando). */
  #flecha([x0, y0], [x1, y1], ancho) {
    const c = this.c, d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, px = -uy, py = ux;
    const cabeza = ancho * 2.4, bx = x1 - ux * cabeza * .85, by = y1 - uy * cabeza * .85;
    const q = (x, y, k) => [x + px * k, y + py * k];
    c.beginPath();
    [q(x0, y0, ancho / 2), q(bx, by, ancho / 2), q(bx, by, cabeza / 2), [x1, y1], q(bx, by, -cabeza / 2), q(bx, by, -ancho / 2), q(x0, y0, -ancho / 2)]
      .forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.closePath();
    c.lineJoin = 'round'; c.lineWidth = .034; c.strokeStyle = CONTORNO; c.stroke();
    c.fillStyle = CREMA; c.fill();
  }

  // ---------- Letra ----------

  /**
   * Las filas de la letra para este tamaño de pantalla (se arman una sola vez). Las que empiezan un turno llevan el nombre adelante:
   * esas se cortan un poco más cortas, así no hay que achicar la letra.
   */
  #filasDe(cancion, de, nombre) {
    const z = this.zona, k = `${cancion.id}|${z.porFila}`;
    if (this.clave !== k) {
      this.clave = k;
      const todas = filasDe(cancion, z.porFila), cortas = filasDe(cancion, Math.max(8, z.porFila - 5));
      const conNombre = (r) => !!nombre(de(r)) && (r === 0 || de(r) !== de(r - 1));
      this.lista = cancion.renglones.flatMap((_, r) => (conNombre(r) ? cortas : todas).filter((f) => f.renglon === r));
      this.sube = { i: 0, t: -9 };
    }
    return this.lista;
  }

  /**
   * Letra y notas. nota = lo que se canta ahora; de(renglón) = quién lo canta; nombre(g) = cómo se llama. Devuelve el alto que ocupó.
   * Arriba, lo que se canta; abajo, más chico, lo que viene, del color de quien lo canta. Al terminar una fila, las de abajo suben y crecen.
   */
  letra(cancion, t, { nota, de, nombre }) {
    if (!this.zona) this.lugar({ letra: true, poses: false });
    const z = this.zona, { notas, renglones } = cancion, c = this.c, { T, T2, B } = z, filas = this.#filasDe(cancion, de, nombre);
    const i = filas.findIndex((x) => t < x.fin + .1);
    if (i < 0 || !(z.x1 - z.x0 > 40)) return 0;
    const r = filas[i].renglon, R = renglones[r], y0 = this.H - z.alto;
    const g = c.createLinearGradient(0, y0 - T * .7, 0, this.H);
    g.addColorStop(0, '#1a143600'); g.addColorStop(.22, '#1a1436d9'); g.addColorStop(1, '#1a1436f5');
    c.fillStyle = g; c.fillRect(0, y0 - T * .7, this.W, this.H);
    this.#notas(notas, R, t, nota, COLOR[de(r)], y0);
    if (this.sube.i !== i) this.sube = { i, t };
    const falta = Math.max(0, 1 - (t - this.sube.t) / .2) ** 2;       // 1 = recién empieza a subir
    // Dónde va la fila «j» (0 = la de ahora, 1 = la que sigue…) y de qué tamaño: entre una y otra, se interpola.
    const base0 = y0 + B + .92 * T, base1 = base0 + .33 * T + .75 * T2;
    const Y = (j) => (j <= 1 ? base0 + (base1 - base0) * j : base1 + (j - 1) * 1.08 * T2), tam = (j) => T + (T2 - T) * entre(j);
    for (let k = i; k < Math.min(filas.length, i + z.filas); k++) {
      const f = filas[k], q = de(f.renglon), antes = filas[k - 1], ultima = k === i + z.filas - 1, j = k - i + falta * (ultima ? .3 : 1);
      // Al empezar cada turno va el nombre, para que se sepa de quién es lo que viene.
      const nuevo = !antes || de(antes.renglon) !== q;
      this.#fila(f, t, Y(j), { tam: tam(j), color: COLOR[q], ahora: k === i, aparece: (k === i ? 1 : .8) * (ultima ? 1 - falta : 1), cartel: nuevo ? nombre(q) : null });
    }
    return z.alto;
  }

  #fila(f, t, y, { tam, color, ahora, aparece, cartel }) {
    const c = this.c, { x0, x1 } = this.zona;
    let T = tam;
    const letra = (x) => { c.font = `600 ${x}px Fredoka, sans-serif`; };
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    letra(T * .5);
    let chapa = cartel ? c.measureText(cartel).width + T * .5 : 0;
    letra(T);
    let total = c.measureText(f.texto).width;
    const sobra = Math.max(1, x1 - x0) * .97 / (total + chapa * 1.12);
    if (sobra < 1) { T *= sobra; total *= sobra; chapa *= sobra; letra(T); }
    let x = x0 + (x1 - x0 - total - chapa * 1.12) / 2;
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
    const c = this.c, { x0: a, x1: b, B } = this.zona, x0 = a + (b - a) * .02, ancho = (b - a) * .96, dur = R.fin - R.inicio, X = (s) => x0 + (s - R.inicio) / dur * ancho;
    const suyas = notas.slice(R.desde, R.hasta), min = Math.min(...suyas.map((n) => n.midi)), max = Math.max(...suyas.map((n) => n.midi));
    const gr = B * .2, paso = Math.min(B * .11, B * .62 / Math.max(1, max - min)), Y = (m) => y0 + B * .5 - (m - (min + max) / 2) * paso;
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
      c.beginPath(); c.arc(X(p.t), Math.max(y0 - B * .05, Math.min(y0 + B * 1.05, Y(p.m))), gr * .38, 0, 7); c.fill();
    }
    if (t > R.inicio - .6) { c.fillStyle = CREMA; c.fillRect(X(Math.max(R.inicio, t)) - 1.5, y0, 3, B); }
  }
}
