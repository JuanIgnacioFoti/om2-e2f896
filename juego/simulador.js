// Jugadores de mentira para probar sin cámara ni micrófono: ?auto=0.9 (0 = pésimos, 1 = perfectos).
import { P, POSES, QUIETO, gestoDe } from '../comun/baile.js';

const azar = (s) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };

export class CamaraSimulada {
  constructor(nivel) {
    this.nivel = nivel;
    this.video = Object.assign(document.createElement('canvas'), { width: 640, height: 360 });
    this.ancho = 640; this.alto = 360;
    this.jugadores = 2;
    this.cuerpos = [null, null];
    this.donde = 'simulada';
    this.vistos = { total: 1, todos: 1 };
    this.porSegundo = 24;
    this.brazos = [0, 1].map(() => [270, 270, 270, 270]);
    this.gestos = [0, 1].map(() => ({ ...QUIETO }));
  }
  async abrir() {}
  async cargarDetector() {}
  async ajustarLuz() {}
  soltarExposicion() {}
  reiniciar(jugadores) { this.jugadores = jugadores; this.cuerpos = [null, null]; }

  /** pose(i) dice qué tendría que estar haciendo el jugador i; null = levantar los brazos. */
  mirar(ahora) {
    if (ahora - (this.anterior || 0) < 40) return;
    this.anterior = ahora;
    const c = this.video.getContext('2d');
    c.fillStyle = '#6d7f95'; c.fillRect(0, 0, 640, 360);
    for (let i = 0; i < this.jugadores; i++) {
      const g = this.guia?.(i) ?? { pose: POSES[7], k: 0 };
      const mal = g.k > 0 && azar(g.k * 7 + i * 3) > this.nivel, pose = mal ? POSES[(g.k * 5 + i) % POSES.length] : g.pose;
      const meta = [...(pose.izq ?? [260, 275]), ...(pose.der ?? [280, 265])], gesto = gestoDe(pose.cuerpo, g.falta), q = this.gestos[i];
      for (const x in q) q[x] += (gesto[x] - q[x]) * .4;
      this.brazos[i] = this.brazos[i].map((a, k) => { let d = (meta[k] - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return a + d * .28; });
      const cx = this.jugadores === 1 ? .5 : i ? .72 : .28, vaiven = Math.sin(ahora / 270 + i) * .012;
      this.cuerpos[i] = this.#cuerpo(cx + vaiven, this.brazos[i], q);
      c.fillStyle = i ? '#4c3a78' : '#b98a2e';
      c.fillRect((1 - cx - vaiven) * 640 - 24, 118, 48, 100);
      c.beginPath(); c.arc((1 - cx - vaiven) * 640, 92, 22, 0, 7); c.fill();
    }
    if (this.jugadores === 1) this.cuerpos[1] = null;
  }

  #cuerpo(cx, [a, b, d, e], q) {
    cx += q.lado * .45;
    const sube = q.alto * (q.alto > 0 ? .16 : .4), aire = Math.max(0, sube);       // en el salto sube todo; al agacharse, los pies se quedan
    const p = Array.from({ length: 33 }, () => ({ x: 1 - cx, y: .26, visibility: 1 }));
    const r = Math.PI / 180, desde = (q, g, l) => ({ x: q.x - Math.cos(g * r) * l / 640, y: q.y - Math.sin(g * r) * l / 360, visibility: 1 });
    p[P.hombroI] = { x: 1 - cx + .04, y: .36, visibility: 1 };
    p[P.hombroD] = { x: 1 - cx - .04, y: .36, visibility: 1 };
    p[P.codoI] = desde(p[P.hombroI], a, 45); p[P.manoI] = desde(p[P.codoI], b, 42);
    p[P.codoD] = desde(p[P.hombroD], d, 45); p[P.manoD] = desde(p[P.codoD], e, 42);
    for (const i of [P.hombroI, P.hombroD, P.codoI, P.manoI, P.codoD, P.manoD]) p[i].y -= sube;
    const cadera = q.cadera * .04;
    p[P.caderaI] = { x: 1 - cx - cadera + .028, y: .62 - sube, visibility: 1 };
    p[P.caderaD] = { x: 1 - cx - cadera - .028, y: .62 - sube, visibility: 1 };
    p[P.rodillaI] = { x: 1 - cx + .03, y: .78 - q.rodillaI * .14 - q.patadaI * .03 - aire, visibility: 1 };
    p[P.rodillaD] = { x: 1 - cx - .03, y: .78 - q.rodillaD * .14 - q.patadaD * .03 - aire, visibility: 1 };
    p[P.tobilloI] = { x: 1 - cx + .03 + (q.patadaI + q.puntaI) * .1 + q.abrir * .05, y: .95 - q.patadaI * .08 - aire, visibility: 1 };
    p[P.tobilloD] = { x: 1 - cx - .03 - (q.patadaD + q.puntaD) * .1 - q.abrir * .05, y: .95 - q.patadaD * .08 - aire, visibility: 1 };
    return p;
  }
}

/** Canta la melodía una octava abajo, con 0,12 s de atraso; según el nivel, a veces pifia. */
export function vozSimulada(nivel, notas, t) {
  const i = notas.findIndex((n) => t - .12 >= n.inicio && t - .12 < n.fin);
  if (i < 0) return { midi: null, volumen: .001 };
  return { midi: notas[i].midi - 12 + (azar(i * 13) > nivel ? 5 : .4 * Math.sin(t * 5)), volumen: .03 };
}
