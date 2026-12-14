import { Escenario } from '../comun/escenario.js';
import { Camara, ES_CELU } from '../comun/camara.js';
import { Microfono } from '../comun/microfono.js';
import { Musica } from '../comun/musica.js';
import { PuntajeCanto, PuntajeBaile, estrellas } from '../comun/puntaje.js';
import { P, POSES, pose, puntosPose, brazos, palabra } from '../comun/baile.js';
import { CamaraSimulada, vozSimulada } from './simulador.js';
import { Hud } from './hud.js';
import { jingle } from './jingle.js';

const $ = (id) => document.getElementById(id);
const url = new URLSearchParams(location.search);
const AUTO = url.has('auto') ? Number(url.get('auto') || .9) : null;
const NOMBRE = { ella: 'Taylor', el: 'Olivia' };
const CANCIONES = [jingle];
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const esperar = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
const uno = (l) => l[Math.floor(Math.random() * l.length)];

const BIEN = ['¡Es el mejor show de mi vida!', '¡Taylooor, te amo!', '¡Oliviaaa!', '¡Cantan mejor que en el disco!', 'Estoy llorando', '¡Otra, otra!', '¡Qué peinados!', 'Le voy a contar a mis nietos', '¡Vale cada peso de la entrada!'];
const MAL = ['¡Buuu!', 'Estas no son Taylor y Olivia', '¿Esa peluca es de cotillón?', 'Quiero que me devuelvan la plata', '¡Que canten de verdad!', 'Olivia tiene barba, ¿o me parece?', 'Mi tía canta mejor en Navidad', '¿Y si llamamos a seguridad?'];
const HISTORIA = [
  ['Nochebuena. El estadio está repleto: por primera vez, Taylor y Olivia van a cantar juntas.', 'SHOW DE NAVIDAD'],
  ['Una hora antes, prueban el pan dulce. Recién salido del horno. A lo bestia.', 'CAMARÍN'],
  ['Llagas. Las dos. No pueden decir ni «hola».', 'S.O.S.'],
  ['El mánager, desesperado, mira alrededor. Y los ve a ustedes.', '¿…USTEDES?'],
  ['Un vestido, una peluca y a rezar. Si el público no se da cuenta, salvan la Navidad.', 'LAS SUPLENTES'],
];

// ---------- Lo que queda guardado en el aparato ----------

const leer = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) ?? x; } catch { return x; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado */ } };
const op = { modo: 'show', jugadores: 2, alReves: false, auriculares: false, cancion: jingle.id, ...leer('opciones', {}) };
const claveRecord = () => `${op.cancion}|${op.modo}|${op.jugadores}`;

// ---------- Piezas ----------

const esc = new Escenario({ liviano: ES_CELU || url.has('liviano') });
$('mundo').append(esc.render.domElement);
const hud = new Hud($('hud'));
const cam = AUTO === null ? new Camara() : new CamaraSimulada(AUTO);
let audio = null, musica = null, mic = null;
esc.conectarCamara(cam.video);
let show = null, etapa = 'titulo', transmite = false, conDetector = false;
const bases = [null, null];

function pantalla(id) {
  for (const x of ['titulo', 'historia', 'elegir', 'final']) $(x).hidden = x !== id;
  $('marcador').hidden = id !== null || !show;
  $('salir').hidden = id !== null;
  if (id) etapa = id;
}
const cartel = (t) => { if ($('cartel').textContent !== t) $('cartel').textContent = t; };

function decir(i, texto, color) {
  const e = $(`palabra-${i}`);
  e.textContent = texto;
  e.style.color = color;
  e.classList.remove('sale');
  void e.offsetWidth;
  e.classList.add('sale');
}

function globo(texto, mal) {
  const g = Object.assign(document.createElement('div'), { className: mal ? 'globo mal' : 'globo', textContent: texto });
  g.style.left = `${4 + Math.random() * 52}vw`;
  g.style.bottom = `${(show?.letraAlto ?? 120) + Math.random() * innerHeight * .08}px`;
  $('globos').append(g);
  setTimeout(() => g.remove(), 3000);
}

// ---------- Menús ----------

function contarHistoria() {
  let i = 0;
  const mostrar = () => {
    const [texto, cartelito] = HISTORIA[i];
    $('relato').textContent = texto;
    esc.cartel(cartelito);
    const mal = i === 1 || i === 2;
    [esc.ella, esc.el].forEach((m) => { m.animo(mal ? 0 : 1); if (!mal) m.sonreir(); m.corrida = i === 3 ? .8 : 0; });
    if (i === 4) esc.tirarConfeti();
    $('seguir').textContent = i === HISTORIA.length - 1 ? '¡Vamos!' : 'Seguir';
  };
  pantalla('historia');
  mostrar();
  $('seguir').onclick = () => { musica.tic(); if (++i < HISTORIA.length) mostrar(); else menu(); };
  $('saltear').onclick = menu;
}

function menu() {
  guardar('historiaVista', true);
  show = null;
  transmite = false;
  esc.cartel('LAS SUPLENTES');
  esc.animo = .65;
  [esc.ella, esc.el].forEach((m) => { m.corrida = 0; m.animo(1); m.sonreir(); });
  pantalla('elegir');
  pintarMenu();
}

function pintarMenu() {
  for (const g of ['modo', 'jugadores', 'cancion']) {
    [...$(g).children].forEach((b) => { const si = b.dataset.v === String(op[g]); b.classList.toggle('elegido', si); b.setAttribute('aria-pressed', si); });
  }
  const izq = op.alReves ? 'el' : 'ella', der = op.alReves ? 'ella' : 'el';
  $('lados').textContent = op.jugadores === 2 ? `A la izquierda, ${NOMBRE[izq]}. A la derecha, ${NOMBRE[der]}.` : `Sos ${NOMBRE[izq]}.`;
  $('auriculares').checked = op.auriculares;
  const top = leer('records', {})[claveRecord()] ?? [];
  $('records').textContent = top.length ? `Récord: ${top[0].puntos.toLocaleString('es-UY')} (${top[0].fecha})` : 'Todavía no hay récord.';
  esc.ubicar(op.alReves);
  guardar('opciones', op);
}

$('cancion').append(...CANCIONES.map((c) => {
  const b = document.createElement('button');
  b.dataset.v = c.id;
  b.append(Object.assign(document.createElement('b'), { textContent: c.titulo }), Object.assign(document.createElement('small'), { textContent: c.de }));
  return b;
}));
for (const g of ['modo', 'jugadores', 'cancion']) {
  $(g).addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    op[g] = g === 'jugadores' ? Number(b.dataset.v) : b.dataset.v;
    musica.tic(true);
    pintarMenu();
  });
}
$('cambiar').onclick = () => { op.alReves = !op.alReves; musica.tic(); pintarMenu(); };
$('auriculares').onchange = (ev) => { op.auriculares = ev.target.checked; guardar('opciones', op); };

// ---------- Subir al escenario ----------

async function preparar() {
  const boton = $('alescenario'), estado = $('estado');
  boton.disabled = true;
  try {
    const canta = op.modo !== 'baile', baila = op.modo !== 'canto';
    if (AUTO === null) {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('este navegador no deja usar la cámara. Abrilo en Safari o en Chrome');
      if (canta) {
        estado.textContent = 'Pidiendo permiso para el micrófono…';
        mic ??= new Microfono(audio);
        mic.auriculares = op.auriculares;
        await mic.abrir();
      }
      if (!cam.pista) {
        estado.textContent = 'Pidiendo permiso para la cámara…';
        // Para cantar solo no hace falta: si no dan permiso, sigue sin pantalla gigante.
        try { await cam.abrir(); } catch (e) { if (baila) throw e; }
      }
      if (baila && !conDetector) {
        estado.textContent = 'Preparando al público (la primera vez tarda un poco)…';
        await cam.cargarDetector();
        conDetector = true;
        await cam.ajustarLuz();
      }
    }
    transmite = AUTO !== null || !!cam.pista;
    navigator.wakeLock?.request('screen').catch(() => {});
    await audio.resume();
    estado.textContent = 'La cámara y el micrófono se usan solo acá: no se graba ni se manda nada.';
    await ubicarse(baila);
  } catch (e) {
    console.error(e);
    pantalla('elegir');
    estado.textContent = e.name === 'NotAllowedError' ? 'Falta el permiso de la cámara o del micrófono. Habilitalo en el navegador y probá de nuevo.'
      : e.name === 'NotFoundError' ? 'No encontré una cámara o un micrófono conectados.' : `No arrancó: ${e.message || e}.`;
  } finally {
    boton.disabled = false;
  }
}

const brazosArriba = (c) => c && Math.max(puntosPose(c, pose('Manos arriba'), cam.ancho, cam.alto), puntosPose(c, pose('Festejo'), cam.ancho, cam.alto)) > .62;

/** Espera a que se acomoden y levanten los brazos. También se arranca tocando la pantalla. */
async function ubicarse(baila) {
  pantalla(null);
  etapa = 'ubicarse';
  cam.jugadores = op.jugadores;
  cam.cuerpos = [null, null];
  bases.fill(null);
  let toco = false;
  const tocar = () => { toco = true; };
  if (baila) {
    $('mundo').addEventListener('pointerdown', tocar);
    let firme = 0, tiempo = 0;
    while (etapa === 'ubicarse' && !toco && firme < .7) {
      await esperar(.1);
      tiempo += .1;
      const vistos = cam.cuerpos.filter(Boolean), plural = op.jugadores === 2;
      if (vistos.length < op.jugadores) {
        firme = 0;
        cartel(tiempo > 20 ? (plural ? 'No los veo a los dos. ¿Más luz, más lejos, más separados?' : 'No te veo bien. ¿Más luz, más lejos?')
          : plural ? 'Aléjense hasta verse los dos en la pantalla' : 'Alejate hasta verte en la pantalla');
      } else {
        firme = vistos.every(brazosArriba) ? firme + .1 : 0;
        cartel(plural ? '¡Los veo! Levanten los brazos' : '¡Te veo! Levantá los brazos');
      }
    }
    $('mundo').removeEventListener('pointerdown', tocar);
    if (etapa !== 'ubicarse') return;
  }
  musica.logro();
  empezarShow();
}

// ---------- El show ----------

/** De a 4 renglones: primero Taylor, después Olivia. */
const turno = (c, t) => {
  let r = c.renglones.findIndex((x) => t < x.fin);
  if (r < 0) r = c.renglones.length - 1;
  return Math.floor(r / 4) % 2 ? 'el' : 'ella';
};

function empezarShow() {
  const c = CANCIONES.find((x) => x.id === op.cancion) ?? jingle, izq = op.alReves ? 'el' : 'ella', der = op.alReves ? 'ella' : 'el';
  const gente = op.jugadores === 2 ? [izq, der] : [izq];
  const solo = op.jugadores === 1;
  show = { c, gente, solo, disfraz: .62, proxima: 0, pulso: -1, canto: {}, baile: {}, fotos: [], alturas: [], letraAlto: 120, ultimoTurno: null, racha: 0 };
  for (const g of gente) {
    if (op.modo !== 'baile') show.canto[g] = new PuntajeCanto(c.notas.filter((n) => solo || turno(c, n.inicio) === g));
    if (op.modo !== 'canto') show.baile[g] = new PuntajeBaile(c.pasos.filter((p) => solo || op.modo === 'baile' || turno(c, p.t) !== g));
  }
  ['puntos-0', 'puntos-1'].forEach((id, i) => {
    const g = gente[i];
    $(id).style.visibility = g ? 'visible' : 'hidden';
    $(id).className = `puntos ${g ?? ''}`;
    if (g) $(id).querySelector('b').textContent = NOMBRE[g];
  });
  if (AUTO !== null) {
    cam.guia = (i) => {
      const suyos = show?.baile[gente[i]]?.pasos, t = musica.t;
      const k = suyos ? suyos.findIndex((p) => p.t > t - .5) : -1;
      return k >= 0 ? { pose: suyos[k].pose, k } : { pose: POSES[5], k: 0 };
    };
  }
  etapa = 'show';
  hud.traza = [];
  show.medida = [cuadros, performance.now()];
  pantalla(null);
  cartel('');
  musica.empezar(c, .5);
  mic?.empezarMedicion();
  show.midiendo = true;
}

const puntosDe = (g) => {
  const x = [show.canto[g]?.promedio, show.baile[g]?.promedio].filter((v) => v !== undefined);
  return Math.round(10000 * x.reduce((a, b) => a + b, 0) / x.length);
};
/** En pantalla los puntos van sumando a lo largo del show. */
const puntosHasta = (g) => {
  let s = 0, n = 0;
  for (const p of [show.canto[g], show.baile[g]]) if (p) { n++; s += p.notas ? p.promedio * p.desde / p.notas.length : p.total / p.pasos.length; }
  return Math.round(10000 * s / n);
};

function sumar(g, puntos, peso) {
  const antes = show.disfraz;
  show.disfraz = limitar(show.disfraz + (puntos - .5) * peso, .04, 1);
  if (antes >= .34 && show.disfraz < .34) { musica.abuchear(1); globo(uno(MAL), true); }
  if (antes < .8 && show.disfraz >= .8) { musica.festejar(1); esc.tirarConfeti(); globo(uno(BIEN)); }
}

/** Cómo está parado cada uno, para que el muñeco se hamaque, se incline, salte y se agache. */
function postura(c, i) {
  const m = (a, b) => ({ x: 1 - (c[a].x + c[b].x) / 2, y: (c[a].y + c[b].y) / 2 });
  const h = m(P.hombroI, P.hombroD), k = m(P.caderaI, P.caderaD), torso = Math.hypot((h.x - k.x) * cam.ancho, (h.y - k.y) * cam.alto) / cam.alto || .2;
  const b = bases[i] ??= { x: k.x, y: h.y, torso };
  b.x += (k.x - b.x) * .02; b.y += (h.y - b.y) * .012; b.torso += (torso - b.torso) * .02;
  return {
    lado: limitar((k.x - b.x) * cam.ancho / cam.alto / b.torso * .22, -.16, .16),
    inclina: limitar(-Math.atan2((h.x - k.x) * cam.ancho, (k.y - h.y) * cam.alto) * .55, -.4, .4),
    alto: limitar((b.y - h.y) / b.torso * .30, -.22, .25),
  };
}

function poseActual(pasos, t) {
  const p = pasos.find((x) => x.t > t - .45);
  return p && p.t < t + 1.2 ? p.pose : null;
}

function moverMunecos(t, cantante, voz) {
  for (const g of ['ella', 'el']) {
    const m = esc[g], i = show.gente.indexOf(g), cuerpo = i >= 0 ? cam.cuerpos[i] : null, copia = cuerpo && op.modo !== 'canto';
    m.conMicrofono(cantante === g);
    if (copia) {
      const b = brazos(cuerpo, cam.ancho, cam.alto);
      if (b.izq) m.brazo('izq', b.izq);
      if (b.der) m.brazo('der', b.der);
      Object.assign(m.cuerpoMeta, postura(cuerpo, i));
      m.energia = .45; m.rapidez = 18;
    } else {
      const p = poseActual(show.c.pasos, t);
      if (p) m.pose(p); else m.descansar();
      Object.assign(m.cuerpoMeta, { inclina: 0, lado: 0, alto: 0 });
      m.energia = 1; m.rapidez = 11;
    }
    if (cantante === g) { m.cantar(); m.voz(voz); } else m.sonreir();
    m.animo(show.disfraz);
    m.corrida = limitar((.52 - show.disfraz) * 2.1, 0, 1);
  }
}

function sacarFoto(t) {
  if (!transmite) return null;
  const c = document.createElement('canvas');
  c.width = 420; c.height = 420;
  const x = c.getContext('2d'), e = Math.max(420 / cam.ancho, 420 / cam.alto);
  x.translate(420, 0); x.scale(-1, 1);
  x.drawImage(cam.video, (420 - cam.ancho * e) / 2, (420 - cam.alto * e) / 2, cam.ancho * e, cam.alto * e);
  return { c, t };
}

function cuadroShow(dt) {
  const s = show, c = s.c, t = musica.t, cantante = op.modo === 'baile' ? null : s.solo ? s.gente[0] : turno(c, t);
  s.pulso = t / (60 / c.bpm);
  if (s.midiendo && t > c.intro - .4) { s.midiendo = false; mic?.terminarMedicion(); }
  const nota = cantante === null ? null : AUTO === null ? mic.nota : vozSimulada(AUTO, c.notas, t);

  // Puntajes
  s.gente.forEach((g, i) => {
    const otro = s.gente.length === 1 ? 0 : i, color = g === 'ella' ? '#ffcf5a' : '#c39bff';
    for (const x of s.canto[g]?.cuadro(t, dt, nota?.midi ?? null) ?? []) {
      sumar(g, x.puntos, .034);
      const n = s.canto[g].notas[x.i], sigue = s.canto[g].notas[x.i + 1];
      (s.renglon ??= []).push(x.puntos);
      if (!sigue || sigue.renglon !== n.renglon) {        // fin del renglón: una palabra
        const p = s.renglon.reduce((a, b) => a + b, 0) / s.renglon.length;
        s.renglon = [];
        decir(otro, palabra(p), color);
        if (p > .8 && Math.random() < .5) musica.festejar(.45);
      }
    }
    const cuerpo = cam.cuerpos[i];
    for (const x of s.baile[g]?.cuadro(t, cuerpo && ((q) => puntosPose(cuerpo, q, cam.ancho, cam.alto))) ?? []) {
      sumar(g, x.puntos, .085);
      if (op.modo !== 'show' || !s.solo) decir(otro, palabra(x.puntos), color);
      const f = s.foto;
      if (f && x.puntos >= .5) {                            // se guarda la mejor de cada tercio del show
        const k = limitar(Math.floor((t - c.intro) / (c.dura - c.intro) * 3), 0, 2);
        if (!s.fotos[k] || x.puntos > s.fotos[k].puntos) s.fotos[k] = { ...f, puntos: x.puntos };
      }
    }
  });
  const paso = c.pasos.findIndex((p) => Math.abs(p.t + .08 - t) < .05);
  if (paso >= 0 && paso !== s.pasoFoto) {
    s.pasoFoto = paso;
    s.foto = sacarFoto(t);
    if (op.modo === 'canto' && paso % 10 === 5 && s.foto) s.fotos[Math.min(2, Math.floor(paso / c.pasos.length * 3))] ??= { ...s.foto, puntos: 1 };
  }

  // Público
  if (t > s.proxima && t > c.intro) {
    s.proxima = t + 4 + Math.random() * 4;
    if (s.disfraz < .42) { globo(uno(MAL), true); if (s.disfraz < .3) musica.abuchear(.6); } else if (s.disfraz > .6) globo(uno(BIEN));
  }
  esc.animo += (s.disfraz - esc.animo) * Math.min(1, dt * 2);

  // Carteles de turno
  if (t < c.intro) {
    const faltan = (c.intro - t) / (60 / c.bpm);
    const quien = op.modo === 'baile' ? (s.solo ? '¡A bailar!' : '¡A bailar las dos!') : s.solo ? (op.modo === 'show' ? '¡A cantar y bailar!' : '¡A cantar!')
      : op.modo === 'show' ? `Canta ${NOMBRE[cantante]}, baila ${NOMBRE[cantante === 'ella' ? 'el' : 'ella']}` : `Canta ${NOMBRE[cantante]}`;
    cartel(faltan > 4 ? quien : faltan > .2 ? String(Math.ceil(faltan)) : '');
    s.ultimoTurno = cantante;
  } else if (cantante !== s.ultimoTurno) {
    s.ultimoTurno = cantante;
    s.hastaCartel = t + 1.7;
    cartel(`¡Ahora canta ${NOMBRE[cantante]}!`);
    musica.festejar(.35);
  } else if (!s.hastaCartel || t > s.hastaCartel) cartel('');

  moverMunecos(t, t > c.renglones.at(-1).fin ? null : cantante, nota?.midi != null ? 1 : 0);
  s.gente.forEach((g, i) => { $(`puntos-${i}`).querySelector('span').textContent = puntosHasta(g).toLocaleString('es-UY'); });
  const barra = $('disfraz').querySelector('em');
  barra.style.transform = `scaleX(${s.disfraz})`;
  barra.style.backgroundColor = s.disfraz < .34 ? '#ff5f57' : s.disfraz < .58 ? '#ffc94d' : '#58d08a';

  // Letra y coreo
  let alto = 8;
  if (cantante !== null) alto = hud.letra(c, t, { nota: nota?.midi ?? null, de: cantante }) || 8;
  s.letraAlto = Math.max(90, alto);
  if (op.modo !== 'canto') {
    const de = op.modo === 'baile' || s.solo ? (s.solo ? s.gente[0] : 'ambas') : cantante === 'ella' ? 'el' : 'ella';
    hud.coreo(c.pasos, t, { de, grande: op.modo === 'baile', abajo: alto });
  }
  if (t > c.dura) terminar();
}

// ---------- Resultado ----------

function terminar() {
  const s = show, c = s.c, por = s.gente.map((g) => ({ g, puntos: puntosDe(g), canto: s.canto[g]?.promedio, baile: s.baile[g]?.promedio }));
  const total = Math.round(por.reduce((a, b) => a + b.puntos, 0) / por.length), n = estrellas(total);
  const todos = leer('records', {}), k = claveRecord(), antes = todos[k] ?? [];
  const nuevo = total > (antes[0]?.puntos ?? 0);
  todos[k] = [...antes, { puntos: total, fecha: new Date().toLocaleDateString('es-UY', { day: 'numeric', month: 'short' }) }].sort((a, b) => b.puntos - a.puntos).slice(0, 5);
  guardar('records', todos);
  musica.parar(.8);
  hud.limpiar();
  $('globos').replaceChildren();
  cartel('');
  $('titular').textContent = [
    'Los sacaron del escenario a las risas', 'Seguridad los está buscando', 'La señora de la fila 3 sospecha algo',
    'Casi nadie se dio cuenta', '¡Convencieron a todo el estadio!', '¡Ni Taylor y Olivia lo hacían así!'][n];
  $('estrellas').innerHTML = '★'.repeat(n) + (n < 5 ? `<span>${'★'.repeat(5 - n)}</span>` : '');
  $('total').innerHTML = `${total.toLocaleString('es-UY')} puntos${nuevo ? ' <mark>¡Récord!</mark>' : ''}`;
  $('detalle').replaceChildren(...por.map((p) => {
    const d = document.createElement('div');
    d.append(Object.assign(document.createElement('b'), { textContent: NOMBRE[p.g] }));
    const r = [p.canto !== undefined && `Canto ${Math.round(p.canto * 100)} %`, p.baile !== undefined && `Baile ${Math.round(p.baile * 100)} %`].filter(Boolean);
    d.append(r.join(' · '));
    return d;
  }));
  s.fotos = s.fotos.filter(Boolean);
  $('fotos').replaceChildren(...s.fotos.map((f) => f.c));
  $('guardar').hidden = !s.fotos.length;
  $('top').textContent = `Mejores: ${todos[k].map((x) => x.puntos.toLocaleString('es-UY')).join(' · ')}`;
  $('datos').textContent = `Datos: ${Math.round((cuadros - s.medida[0]) / (performance.now() - s.medida[1]) * 1000)} cuadros · detector ${op.modo === 'canto' ? 'apagado' : `${cam.porSegundo}/s, ${Math.round(cam.demora ?? 0)} ms, ${cam.donde}`} · voz mínima ${mic ? mic.volumenMin.toFixed(4) : '-'}${mic?.cancelando ? ' con cancelación' : ''}`;
  esc.cartel(`${total.toLocaleString('es-UY')}`, '★'.repeat(n) || '…');
  transmite = false;
  esc.animo = n / 5;
  if (n >= 3) { esc.tirarConfeti(); musica.festejar(1); } else if (n < 2) musica.abuchear(.8);
  window.__resultado = { total, estrellas: n, por, detector: cam.donde, porSegundo: cam.porSegundo, demora: cam.demora };
  s.fin = performance.now();
  s.firme = 0;
  pantalla('final');
}

async function guardarFotos() {
  const f = show?.fotos ?? [];
  if (!f.length) return;
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 560;
  const x = c.getContext('2d');
  x.fillStyle = '#2a1f5c'; x.fillRect(0, 0, 1080, 560);
  f.forEach((q, i) => {
    x.save();
    x.translate(190 + i * 350, 250); x.rotate([-.05, .03, .06][i]);
    x.fillStyle = '#fff'; x.fillRect(-165, -175, 330, 380);
    x.drawImage(q.c, -150, -160, 300, 300);
    x.restore();
  });
  x.fillStyle = '#ffcf5a'; x.font = '700 40px Fredoka'; x.textAlign = 'center';
  x.fillText(`Las suplentes · ${$('total').textContent.split(' puntos')[0]} puntos`, 540, 530);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92)), archivo = new File([blob], 'las-suplentes.jpg', { type: 'image/jpeg' });
  if (ES_CELU && navigator.canShare?.({ files: [archivo] })) { navigator.share({ files: [archivo] }).catch(() => {}); return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: archivo.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

$('alescenario').onclick = preparar;
$('otra').onclick = preparar;
$('menu').onclick = menu;
$('guardar').onclick = guardarFotos;
$('salir').onclick = () => { musica.parar(.3); hud.limpiar(); cartel(''); menu(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && etapa === 'show') $('salir').click(); });

// ---------- Ciclo ----------

const colores = () => (op.alReves ? ['#c39bff', '#ffcf5a'] : ['#ffcf5a', '#c39bff']);

let antes = performance.now(), cuadros = 0, lentos = 0;
function ciclo(ahora) {
  requestAnimationFrame(ciclo);
  if (ahora - antes < 13) return;                 // en pantallas rápidas alcanza con 60 cuadros: lo demás es para el detector
  const dt = Math.min(.06, (ahora - antes) / 1000);
  antes = ahora;
  cuadros++;
  const activo = etapa === 'show' || etapa === 'ubicarse' || etapa === 'final';
  if (activo && (conDetector || AUTO !== null) && op.modo !== 'canto') cam.mirar(ahora);
  if (etapa === 'show' && mic) mic.escuchar();
  esc.mostrarCamara(transmite);
  if (transmite) esc.dibujarCuerpos(op.modo === 'canto' ? [null, null] : cam.cuerpos, colores(), cam.ancho, cam.alto);
  let pulso = ahora / 1000 * 1.8;
  if (etapa === 'show' && show) {
    hud.limpiar();
    cuadroShow(dt);
    if (show) pulso = show.pulso;
  } else {
    const p = POSES[Math.floor(pulso / 4) % POSES.length];
    for (const m of [esc.ella, esc.el]) {
      m.conMicrofono(false);
      m.energia = 1; m.rapidez = 11;
      Object.assign(m.cuerpoMeta, { inclina: 0, lado: 0, alto: 0 });
      if (etapa === 'historia') m.descansar(); else m.pose(p);
    }
    // En el resultado, los brazos en alto arrancan de nuevo.
    if (etapa === 'final' && op.modo !== 'canto' && AUTO === null && ahora - show.fin > 4000) {
      const v = cam.cuerpos.filter(Boolean);
      show.firme = v.length === op.jugadores && v.every(brazosArriba) ? show.firme + dt : 0;
      if (show.firme > 2) { show.firme = -99; preparar(); }
    }
  }
  esc.cuadro(dt, pulso);
  // Si el aparato no da abasto, baja la nitidez.
  if (dt > .04) lentos++; else lentos = Math.max(0, lentos - .5);
  if (lentos > 60 && esc.render.getPixelRatio() > .8) { esc.render.setPixelRatio(esc.render.getPixelRatio() * .8); lentos = 0; }
  window.__cuadros = cuadros;
}

try {
  await Promise.all([esc.cargar(), document.fonts.load('700 40px Fredoka')]);
  esc.cartel('LAS SUPLENTES');
  esc.ubicar(op.alReves);
  $('empezar').disabled = false;
  $('empezar').textContent = 'Empezar';
  $('empezar').onclick = () => {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    musica = new Musica(audio);
    musica.logro();
    // El detector se va preparando mientras eligen.
    if (AUTO === null && op.modo !== 'canto') cam.cargarDetector().catch((e) => console.warn(e));
    if (leer('historiaVista', false)) menu(); else contarHistoria();
  };
  requestAnimationFrame(ciclo);
} catch (e) {
  console.error(e);
  $('empezar').textContent = 'No cargó. Recargá la página.';
}
window.__juego = { esc, cam, op, get show() { return show; }, get musica() { return musica; }, get etapa() { return etapa; } };
