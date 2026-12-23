import { Escenario } from '../comun/escenario.js';
import { Camara, ES_CELU } from '../comun/camara.js';
import { Microfono } from '../comun/microfono.js';
import { Musica } from '../comun/musica.js';
import { armarCoreo } from '../comun/coreo.js';
import { PuntajeCanto, PuntajeBaile, estrellas } from '../comun/puntaje.js';
import { P, POSES, POSES_CUERPO, POSES_COMBINADAS, pose, puntosPose, seguirReferencia, medirCuerpo, vePies, gestoDe, brazos, palabra } from '../comun/baile.js';
import { CamaraSimulada, vozSimulada } from './simulador.js';
import { Hud, COLOR } from './hud.js';
import { TEMAS } from './temas/todos.js';
import { listaDeCanciones, bajarCancion, completarCancion } from './canciones.js';
import { pintarCanciones, cancionesDePrueba } from './menu-canciones.js';
import { DECORADOS } from '../comun/decorados/todos.js';
import { FECHAS, DEDICATORIA } from './gira/guion.js';
import { mantenerDespierto } from './despierto.js';
import { progreso, proxima, terminada, abierta, lugares, anotar, puntosDeFecha } from './gira/progreso.js';
import { chatear } from './gira/chat.js';

const $ = (id) => document.getElementById(id);
const url = new URLSearchParams(location.search);
const AUTO = url.has('auto') ? Number(url.get('auto') || .9) : null;
const CANCIONES = [...TEMAS];                    // las de ellos se suman adelante si el link trae la clave
const cancionDe = (id) => CANCIONES.find((x) => x.id === id) ?? CANCIONES[0];
/** La canción de una fecha de la gira: la de ellos si está, o la libre. */
const cancionDeFecha = (f) => CANCIONES.find((x) => x.id === f.propia) ?? cancionDe(f.cancion);     // sirve igual para el bis de la fecha
const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);
const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
const esperar = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
const uno = (l) => l[Math.floor(Math.random() * l.length)];

const BIEN = ['¡Es el mejor show de mi vida!', '¡Taylooor, te amo!', '¡Oliviaaa!', '¡Cantan mejor que en el disco!', 'Estoy llorando', '¡Otra, otra!', '¡Qué peinados!', 'Le voy a contar a mis nietos', '¡Vale cada peso de la entrada!', '¿No era que se odiaban?', '¡Yo sabía que eran amigas!'];
const MAL = ['¡Buuu!', 'Estas no son Taylor y Olivia', '¿Esa peluca es de cotillón?', 'Quiero que me devuelvan la plata', '¡Que canten de verdad!', 'Olivia tiene barba, ¿o me parece?', 'Mi tía canta mejor en Navidad', '¿Y si llamamos a seguridad?', 'Ok mañana…', 'Justin, ¿qué hacés?'];
// En la última fecha van sin disfraz: ahí el público ya los quiere, salga como salga.
const BIEN_FINAL = ['¡Aguanten las suplentes!', '¡Son mejores que las de verdad!', '¡No se vayan nunca!', '¡Ese vestido lo quiero!', '¡Mirá esa barba, qué estrella!', '¡Feliz Navidad!', 'Estoy llorando otra vez'];
const MAL_FINAL = ['¡Vamos que se puede!', '¡No importa, sigan!', '¡Los queremos igual!', '¡Ánimo, suplentes!', '¡Respiren con la panza!', 'Justin, ¿qué hacés?'];
const TITULARES = ['Ok mañana: los sacaron a las risas', 'Seguridad los está buscando', 'La señora de la fila 3 sospecha algo',
  'Casi nadie se dio cuenta', '¡Convencieron a todo el estadio!', '¡Ni Taylor y Olivia lo hacían así!'];
const TITULARES_FINAL = ['El público los abrazó igual', 'Desafinaron con el corazón', 'Los aplaudieron de pie', '¡Se ganaron al estadio!', '¡Ya son titulares!', '¡Un show para contarles a los nietos!'];
const TITULARES_BIS = ['El bis fue… cortito', 'Al bis le faltó ensayo', 'Un bis con mucha onda', '¡Un bis bien puesto!', '¡El bis fue lo mejor del show!', '¡No los dejan ir!'];

// ---------- Lo que queda guardado en el aparato ----------

const leer = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) ?? x; } catch { return x; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado */ } };
const op = { modo: 'show', jugadores: 2, reparto: 'turnos', alReves: false, auriculares: false, cancion: CANCIONES[0].id, decorado: 'estadio', ...leer('opciones', {}) };
/** Cómo se reparten la voz en ese modo: 'turnos', 'juntas' (las dos a la vez) o, solo en el show, 'ella' o 'el' (canta siempre esa y la otra baila). */
const repartoDe = (modo) => (op.jugadores === 2 && (op.reparto === 'juntas' ? modo !== 'baile' : modo === 'show') ? op.reparto : 'turnos');
/** Quién canta toda la canción ('ella', 'el' o 'ambas'), o null si se van turnando. */
const cantaSiempre = (modo) => ({ turnos: null, juntas: 'ambas', ella: 'ella', el: 'el' })[repartoDe(modo)];
const canta = (quien, g) => quien === g || quien === 'ambas';
const claveRecord = ({ cancion, modo }) => `${cancion}|${modo}|${op.jugadores}${{ turnos: '', juntas: '|juntas', ella: '|fijo', el: '|fijo' }[repartoDe(modo)]}`;
/** Lo que se toca ahora: sale del menú (show libre) o de una fecha de la gira (con «hecho»: lo que ya lograron, para el chat de después). */
const planLibre = () => ({ fecha: null, cancion: op.cancion, modo: op.modo, decorado: op.decorado, viento: 0, sinDisfraz: false });
let plan = planLibre();
const nombre = (g) => (plan.sinDisfraz ? { ella: 'ella', el: 'él' } : { ella: 'Taylor', el: 'Olivia' })[g];

// ---------- Piezas ----------

const esc = new Escenario({ liviano: ES_CELU || url.has('liviano') });
$('mundo').append(esc.render.domElement);
const hud = new Hud($('hud'));
const cam = AUTO === null ? new Camara() : new CamaraSimulada(AUTO);
let audio = null, musica = null, mic = null;
esc.conectarCamara(cam.video);
let show = null, etapa = 'titulo', transmite = false, conDetector = false;
const bases = [null, null], refs = [null, null];

const PANTALLAS = ['girar', 'titulo', 'gira', 'chat', 'previa', 'elegir', 'final', 'dedicatoria', 'fin'];

/** Corre el escenario para que el chat, la letra o las poses no tapen a los personajes. */
function encuadrar(id = etapa) {
  encuadre = '';
  const c = id === 'chat' ? $('chat').getBoundingClientRect() : null;
  if (!c) esc.encuadrar(0, 0); else if (c.width > innerWidth * .8) esc.encuadrar(0, (innerHeight - c.top) / 2 - innerHeight * .04); else esc.encuadrar((innerWidth - c.left) / 2, 0);
}
let encuadre = '';
function encuadrarShow(x, y) {
  const k = `${Math.round(x)}|${Math.round(y)}`;
  if (k !== encuadre) { encuadre = k; esc.encuadrar(Math.round(x), Math.round(y)); }
}
addEventListener('resize', () => encuadrar());

function pantalla(id) {
  for (const x of PANTALLAS) $(x).hidden = x !== id;
  encuadrar(id);
  $('marcador').hidden = id !== null || !show;
  $('salir').hidden = id !== null;
  if (id) { etapa = id; pintarTurno(null); }
}
const cartel = (t, color = '') => { if ($('cartel').textContent !== t) { $('cartel').textContent = t; $('cartel').style.color = color; } };

/** El color de quien canta, en todos lados: las luces, el borde de la pantalla y su marcador. null = nadie en especial. */
function pintarTurno(quien) {
  esc.tenir(quien, COLOR[quien]);
  if (pintado === quien) return;
  pintado = quien;
  $('borde').className = quien ? 'prendido' : '';
  if (quien) $('borde').style.color = COLOR[quien];
  show?.gente.forEach((g, i) => { $(`puntos-${i}`).classList.toggle('canta', g === quien); });
}
let pintado = null;

function decir(i, texto, color) {
  const e = $(`palabra-${i}`);
  e.textContent = texto;
  e.style.color = color;
  e.classList.remove('sale');
  void e.offsetWidth;
  e.classList.add('sale');
}

let ladoGlobo = false;
function globo(texto, mal) {
  const g = Object.assign(document.createElement('div'), { className: mal ? 'globo mal' : 'globo', textContent: texto });
  ladoGlobo = !ladoGlobo;                         // uno arriba y otro abajo, para que no se pisen
  // Siempre a la izquierda: a la derecha van las poses. Y en Nochebuena, arriba del cartel de la fila 1.
  g.style.left = `${3 + Math.random() * 8}vw`;
  g.style.bottom = `${(show?.letraAlto ?? 120) + ((ladoGlobo ? .15 : .02) + Math.random() * .04 + (plan.decorado === 'nochebuena' ? .12 : 0)) * innerHeight}px`;
  $('globos').append(g);
  setTimeout(() => g.remove(), 3000);
}

// ---------- Menús ----------

const tranquilos = () => [esc.ella, esc.el].forEach((m) => { m.corrida = 0; m.viento = 0; m.conPeluca(true); m.animo(1); m.sonreir(); });
const sinDisfraz = (si) => [esc.ella, esc.el].forEach((m) => m.conPeluca(!si));
const quienes = (id) => $(id).querySelector('.hueco').append($('quienes'));

function inicio() {
  show = null;
  transmite = false;
  esc.cartel('TOUR EN', 'PROBLEMAS');
  esc.animo = .65;
  const p = progreso(), i = proxima(p);
  $('sub-gira').textContent = i === 0 ? 'Una mini historia en 4 fechas' : i < 0 ? 'Terminada. Se puede mejorar' : `Sigue en: ${FECHAS[i].lugar} (${i + 1} de ${FECHAS.length})`;
  esc.ponerDecorado('estadio');
  tranquilos();
  pantalla('titulo');
}

/** El primer toque habilita el sonido y va preparando el detector mientras eligen. */
function prender() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    musica = new Musica(audio);
    if (AUTO === null) cam.cargarDetector().catch((e) => console.warn(e));
  }
  audio.resume();
}

// ---------- Show libre ----------

function menu() {
  plan = planLibre();
  show = null;
  transmite = false;
  esc.cartel('SHOW', 'LIBRE');
  esc.animo = .65;
  tranquilos();
  quienes('elegir');
  const abiertos = lugares();
  if (!abiertos.includes(op.decorado)) op.decorado = 'estadio';
  $('decorado').replaceChildren(...Object.values(DECORADOS).map((d) => {
    const b = document.createElement('button'), si = abiertos.includes(d.id);
    b.dataset.v = d.id;
    b.disabled = !si;
    b.append(Object.assign(document.createElement('b'), { textContent: d.nombre }));
    if (!si) b.append(Object.assign(document.createElement('small'), { textContent: 'Se abre en la gira' }));
    return b;
  }));
  pantalla('elegir');
  pintarMenu();
}

// ---------- La gira ----------

function verGira() {
  show = null;
  transmite = false;
  esc.cartel('LA GIRA');
  esc.animo = .7;
  tranquilos();
  const p = progreso(), sigue = proxima(p);
  esc.ponerDecorado(FECHAS[sigue < 0 ? 3 : sigue].decorado);
  $('fechas').replaceChildren(...FECHAS.map((f, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), hecha = p[f.id], si = abierta(i, p);
    b.disabled = !si;
    b.className = i === sigue ? 'sigue' : '';
    const estado = Object.assign(document.createElement('span'), { innerHTML: hecha ? `${'★'.repeat(hecha.estrellas)}<i>${'★'.repeat(5 - hecha.estrellas)}</i>` : si ? '¡Hoy!' : '' });
    b.append(Object.assign(document.createElement('b'), { textContent: f.lugar }), Object.assign(document.createElement('small'), { textContent: si ? `${f.dia} · ${cancionDeFecha(f).titulo}${hecha?.bis ? ' + bis' : ''}` : f.dia }), estado);
    b.onclick = () => { musica.tic(true); antesDe(f); };
    li.append(b);
    return li;
  }));
  $('ver-fin').hidden = !terminada(p);
  pantalla('gira');
}

const reaccionar = (de) => {
  if (de === 'diario') { musica.logro(); return; }
  musica.tic(de === 'olivia');
  const m = de === 'taylor' ? esc.ella : de === 'olivia' ? esc.el : null;
  if (m) { gesto = { m, hasta: performance.now() + 900, pose: uno(GESTOS) }; }
};
const GESTOS = ['Jarra', 'Manos arriba', 'Cactus', 'Festejo'].map(pose);
let gesto = null;

async function antesDe(f) {
  const suya = cancionDeFecha(f);
  plan = { fecha: f, cancion: suya.id, modo: f.modo, decorado: f.decorado, viento: f.viento ?? 0, sinDisfraz: !!f.sinDisfraz, bis: false, hecho: null };
  esc.ponerDecorado(f.decorado);
  esc.cartel(f.lugar.toUpperCase());
  [esc.ella, esc.el].forEach((m) => { m.viento = plan.viento; });
  pantalla('chat');
  if (f.previa) {                                 // la charla privada que cuenta cómo empezó todo
    await chatear(f.previa, { titulo: 'Taylor y Olivia', entre: ['taylor', 'olivia'], boton: 'Seguir', rapido: AUTO !== null, alLlegar: reaccionar });
    musica.tic(true);
  }
  await chatear(f.antes.map((m) => m.map((x) => x.replace('{cancion}', suya.titulo))), { titulo: 'S.O.S. gira 🎄', boton: '¡Vamos!', rapido: AUTO !== null, alLlegar: reaccionar, alElegir: () => musica.tic(true) });
  musica.logro();
  quienes('previa');
  sinDisfraz(plan.sinDisfraz);
  $('previa-titulo').textContent = `${f.lugar} · ${suya.titulo}`;
  pantalla('previa');
  pintarMenu();
}

async function despuesDe(f) {
  const { estrellas: n, foto, bis } = plan.hecho, ultima = f === FECHAS.at(-1), mensajes = [...(n >= 3 ? f.bien : f.mal)];
  if (bis) mensajes.splice(mensajes.findIndex((m) => m[0] === 'diario'), 0, ...f.bis.mensajes);
  transmite = false;
  hud.limpiar();
  esc.cartel(f.lugar.toUpperCase());
  pantalla('chat');
  await chatear(mensajes, { titulo: 'S.O.S. gira 🎄', boton: ultima ? 'Falta una cosita…' : 'Seguir la gira', foto: foto?.c ?? null, rapido: AUTO !== null, alLlegar: reaccionar });
  musica.logro();
  if (ultima) dedicar(); else verGira();
}

/** Después de la última fecha: los dos solos en el escenario y la dedicatoria en grande. Al rato aparece el botón del álbum. */
function dedicar() {
  show = null;
  esc.ponerDecorado('nochebuena');
  esc.cartel('');
  tranquilos();
  sinDisfraz(true);
  esc.animo = 1;
  esc.tirarConfeti();
  musica.cajita();
  const [a, b] = $('dedicatoria').querySelectorAll('p');
  [a.textContent, b.textContent] = DEDICATORIA;
  pantalla('dedicatoria');
  setTimeout(() => { if (etapa === 'dedicatoria') { esc.tirarConfeti(); musica.festejar(.6); } }, 3000);
}
$('ver-album').onclick = () => verFin();

function verFin() {
  show = null;
  transmite = false;
  const p = progreso();
  esc.ponerDecorado('nochebuena');
  esc.cartel('LAS TITULARES');
  tranquilos();
  sinDisfraz(true);
  esc.animo = 1;
  esc.tirarConfeti();
  musica.festejar(1);
  $('album').replaceChildren(...FECHAS.map((f) => {
    const x = document.createElement('figure'), q = p[f.id];
    x.append(q?.foto ? Object.assign(new Image(), { src: q.foto, alt: `Foto de ${f.lugar}` }) : Object.assign(document.createElement('div'), { className: 'sin-foto' }),
      f.lugar, Object.assign(document.createElement('span'), { textContent: '★'.repeat(q?.estrellas ?? 0) }));
    return x;
  }));
  $('total-gira').textContent = `${FECHAS.reduce((a, f) => a + puntosDeFecha(p[f.id]), 0).toLocaleString('es-UY')} puntos en toda la gira`;
  $('carta').textContent = `${DEDICATORIA.join('. ')}.`;
  pantalla('fin');
}

function pintarMenu() {
  menuCanciones();
  const modo = plan.fecha ? plan.modo : op.modo;
  $('reparto').hidden = modo === 'baile' || op.jugadores === 1;
  for (const b of $('reparto').children) {
    const una = ['ella', 'el'].includes(b.dataset.v);
    b.hidden = una && modo !== 'show';
    if (una) b.firstChild.textContent = `Canta ${nombre(b.dataset.v)}`;
    if (b.dataset.v === 'juntas') b.firstChild.textContent = plan.sinDisfraz ? 'Cantan juntos' : 'Cantan juntas';
  }
  for (const g of ['modo', 'jugadores', 'reparto', 'decorado']) {
    [...$(g).children].forEach((b) => { const si = b.dataset.v === String(g === 'reparto' ? repartoDe(modo) : op[g]); b.classList.toggle('elegido', si); b.setAttribute('aria-pressed', si); });
  }
  const izq = op.alReves ? 'el' : 'ella', der = op.alReves ? 'ella' : 'el';
  if (plan.fecha) $('previa-objetivo').textContent = (op.jugadores === 1 ? plan.fecha.solo : { juntas: plan.fecha.juntas, ella: plan.fecha.fijo, el: plan.fecha.fijo }[repartoDe(modo)]) || plan.fecha.objetivo;
  $('lados').textContent = op.jugadores === 2 ? `A la izquierda, ${nombre(izq)}. A la derecha, ${nombre(der)}.` : `${plan.sinDisfraz ? 'Canta' : 'Sos'} ${nombre(izq)}.`;
  $('con-auriculares').hidden = etapa === 'previa' && plan.modo === 'baile';
  $('auriculares').checked = op.auriculares;
  const top = leer('records', {})[claveRecord(op)] ?? [];
  $('records').textContent = top.length ? `Récord: ${top[0].puntos.toLocaleString('es-UY')} (${top[0].fecha})` : 'Todavía no hay récord.';
  esc.ubicar(op.alReves);
  if (etapa === 'elegir') { esc.ponerDecorado(op.decorado); }
  guardar('opciones', op);
}

function sumarCanciones(suyas) {
  // ?canciones=prueba suma 44 inventadas (suenan como las de Navidad) para probar el menú sin las de ellos.
  if (url.get('canciones') === 'prueba') {
    suyas = [...suyas, ...cancionesDePrueba().map((c, i) => ({ ...TEMAS[i % TEMAS.length], ...c }))].sort((a, b) => a.titulo.localeCompare(b.titulo));
  }
  CANCIONES.unshift(...suyas);
  if (suyas.length && !leer('opciones', {}).cancion) op.cancion = suyas[0].id;
  if (!CANCIONES.some((c) => c.id === op.cancion)) op.cancion = CANCIONES[0].id;
  menuCanciones();
}

/** El menú de canciones (menu-canciones.js), con el récord de cada una en el modo y con los jugadores de ahora. */
function menuCanciones() {
  const records = leer('records', {});
  pintarCanciones($('cancion'), CANCIONES, {
    elegida: op.cancion,
    recordDe: (id) => records[claveRecord({ cancion: id, modo: op.modo })]?.[0]?.puntos.toLocaleString('es-UY') ?? null,
    alElegir: (id) => { op.cancion = id; musica?.tic(true); pintarMenu(); },
  });
}

let enMemoria = { id: null, audio: null };         // una sola: cada una ocupa unos 40 MB
/** Las canciones de ellos son un archivo: se baja y se descifra justo antes de tocarla. */
async function traerAudio(c) {
  if (!c.audio || enMemoria.id === c.id) return;
  enMemoria = { id: null, audio: null };
  const datos = (adelanto.id === c.id && await adelanto.datos) || await bajarCancion(c.audio);
  adelanto = { id: null, datos: null };
  enMemoria = { audio: await audio.decodeAudioData(datos), id: c.id };
}
let adelanto = { id: null, datos: null };
/** Baja el bis mientras miran el resultado, para que arranque enseguida. Si falla, se baja después como cualquiera. */
function adelantar(c) {
  if (c.archivo) adelanto = { id: c.id, datos: completarCancion(c).then(() => bajarCancion(c.audio)).catch(() => null) };
}
for (const g of ['modo', 'jugadores', 'reparto', 'decorado']) {
  $(g).addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    op[g] = g === 'jugadores' ? Number(b.dataset.v) : b.dataset.v;
    musica.tic(true);
    pintarMenu();
  });
}
$('cambiar').onclick = () => { op.alReves = !op.alReves; musica.tic(); pintarMenu(); };
$('auriculares').onchange = (ev) => { op.auriculares = ev.target.checked; guardar('opciones', op); };

// ---------- Subir al escenario ----------

let parado = false;                                // eligieron jugar con el celu parado
/** Con el celu parado la letra queda chica y no entran los dos: pide acostarlo. En Android gira solo; en iPhone lo tienen que girar. */
async function acostarCelu() {
  const acostado = matchMedia('(orientation: landscape)');
  if (!ES_CELU || parado || acostado.matches) return;
  try {
    await document.documentElement.requestFullscreen();
    await screen.orientation.lock('landscape');
    await esperar(.4);
  } catch { /* iPhone, o no dejó */ }
  if (acostado.matches) return;
  const antes = PANTALLAS.find((x) => !$(x).hidden);
  pantalla('girar');
  await new Promise((ok) => {
    acostado.addEventListener('change', ok, { once: true });
    $('seguir-parado').onclick = () => { parado = true; ok(); };
  });
  await esperar(.3);
  if (antes) pantalla(antes);
}

/** Devuelve true si llegaron al escenario. */
async function preparar() {
  const botones = ['alescenario', 'subir', 'otra', 'bis', 'menu'].map($), volver = plan.bis ? 'final' : plan.fecha ? 'previa' : 'elegir';
  const avisar = (t) => { $('estado').textContent = $('estado-final').textContent = t; };
  botones.forEach((b) => { b.disabled = true; });
  try {
    await acostarCelu();
    const canta = plan.modo !== 'baile', baila = plan.modo !== 'canto', c = cancionDe(plan.cancion);
    const bajando = completarCancion(c).then(traerAudio).then(() => null, (e) => e);
    if (AUTO === null) {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('este navegador no deja usar la cámara. Abrilo en Safari o en Chrome');
      if (canta) {
        avisar('Pidiendo permiso para el micrófono…');
        mic ??= new Microfono(audio);
        mic.auriculares = op.auriculares;
        await mic.abrir();
      }
      if (!cam.pista) {
        avisar('Pidiendo permiso para la cámara…');
        // Para cantar solo no hace falta: si no dan permiso, sigue sin pantalla gigante.
        try { await cam.abrir(); } catch (e) { if (baila) throw e; }
      }
      if (baila && !conDetector) {
        avisar('Preparando al público (la primera vez tarda un poco)…');
        await cam.cargarDetector();
        conDetector = true;
        await cam.ajustarLuz();
      }
    }
    if (c.audio && enMemoria.id !== c.id) avisar('Bajando la canción…');
    if (await bajando) throw new Error('no se pudo bajar la canción. Fijate que haya internet y probá de nuevo');
    transmite = AUTO !== null || !!cam.pista;
    await audio.resume();
    avisar('La cámara y el micrófono se usan solo acá: no se graba ni se manda nada.');
    await ubicarse(baila);
    return true;
  } catch (e) {
    console.error(e);
    if (volver !== 'final') quienes(volver);
    pantalla(volver);
    avisar(e.name === 'NotAllowedError' ? 'Falta el permiso de la cámara o del micrófono. Habilitalo en el navegador y probá de nuevo.'
      : e.name === 'NotFoundError' ? 'No encontré una cámara o un micrófono conectados.' : `No arrancó: ${e.message || e}.`);
    return false;
  } finally {
    botones.forEach((b) => { b.disabled = false; });
  }
}

/** La segunda canción de la fecha. Si no llega a arrancar, quedan en el resultado de la primera. */
async function tocarBis() {
  const primera = plan;
  plan = { ...plan, cancion: cancionDeFecha(plan.fecha.bis).id, bis: true };
  if (!await preparar()) plan = primera;
}
const faltaBis = () => !!plan.fecha && !plan.bis;

const brazosArriba = (c) => c && Math.max(puntosPose(c, pose('Manos arriba'), cam.ancho, cam.alto), puntosPose(c, pose('Festejo'), cam.ancho, cam.alto)) > .62;

/** Espera a que se acomoden y levanten los brazos. También se arranca tocando la pantalla. */
async function ubicarse(baila) {
  pantalla(null);
  etapa = 'ubicarse';
  cam.reiniciar(op.jugadores);
  cam.guia = null;
  bases.fill(null); refs.fill(null);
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
        const pies = vistos.every(vePies) ? '' : plural ? '\n(un poco más lejos, así se ven los pies)' : '\n(un poco más lejos, así se te ven los pies)';
        cartel((plural ? '¡Los veo! Levanten los brazos' : '¡Te veo! Levantá los brazos') + pies);
      }
    }
    $('mundo').removeEventListener('pointerdown', tocar);
    if (etapa !== 'ubicarse') return;
  }
  musica.logro();
  empezarShow();
}

// ---------- El show ----------

/** De a unos renglones: primero Taylor, después Olivia. Si eligieron que cante siempre la misma persona, es esa. */
const turno = (c, t) => {
  const siempre = cantaSiempre(plan.modo);
  if (siempre) return siempre;
  let r = c.renglones.findIndex((x) => t < x.fin);
  if (r < 0) r = c.renglones.length - 1;
  return deQuien(c, r);
};
const deQuien = (c, r) => cantaSiempre(plan.modo) ?? ((c.renglones[r].turno ?? Math.floor(r / c.turnos)) % 2 ? 'el' : 'ella');

/** Los cambios de turno: [{ t, de }]. «t» es cuando termina de cantar la persona anterior. */
const cambiosDe = (c) => c.renglones.flatMap((r, i) => (i && deQuien(c, i) !== deQuien(c, i - 1) ? [{ t: c.renglones[i - 1].fin, de: deQuien(c, i) }] : []));
const AVISO = 3.2;                                 // segundos antes del cambio: empiezan a alternarse los colores

const TODAS = [...POSES_CUERPO, ...POSES_COMBINADAS, ...POSES];       // ?todas: pasan todas las poses en orden, para probarlas

function empezarShow() {
  const c = { ...cancionDe(plan.cancion) };
  if (url.has('todas')) c.pasos = c.pasos.map((p, i) => ({ ...p, pose: TODAS[i % TODAS.length] }));
  else if (c.eventos) c.pasos = armarCoreo(c);         // las libres; las de ellos ya la traen armada (completarCancion)
  const izq = op.alReves ? 'el' : 'ella', der = op.alReves ? 'ella' : 'el';
  const gente = op.jugadores === 2 ? [izq, der] : [izq];
  const solo = op.jugadores === 1;
  show = { c, gente, solo, disfraz: .62, proxima: 0, pulso: -1, canto: {}, baile: {}, fotos: [], alturas: [], letraAlto: 120, ultimoTurno: null, racha: 0, cambios: solo || plan.modo === 'baile' ? [] : cambiosDe(c) };
  const siempre = cantaSiempre(plan.modo);
  for (const g of gente) {
    if (plan.modo !== 'baile' && (!siempre || canta(siempre, g))) show.canto[g] = new PuntajeCanto(c.notas.filter((n) => solo || canta(turno(c, n.inicio), g)));
    if (plan.modo !== 'canto' && siempre !== g) show.baile[g] = new PuntajeBaile(c.pasos.filter((p) => solo || plan.modo === 'baile' || turno(c, p.t) !== g));
  }
  ['puntos-0', 'puntos-1'].forEach((id, i) => {
    const g = gente[i];
    $(id).style.visibility = g ? 'visible' : 'hidden';
    $(id).className = `puntos ${g ?? ''}`;
    $(id).querySelector('b').dataset.hace = '';
    if (g) $(id).querySelector('b').textContent = mayuscula(nombre(g));
  });
  if (AUTO !== null) {
    cam.guia = (i) => {
      const suyos = show?.baile[gente[i]]?.pasos, t = musica.t;
      const k = suyos ? suyos.findIndex((p, j) => p.t + aguante(suyos, j) > t) : -1;
      return k >= 0 && suyos[k].t < t + 1.2 ? { pose: suyos[k].pose, k, falta: suyos[k].t - t } : { pose: { izq: null, der: null }, k: 0 };
    };
  }
  $('disfraz').querySelector('span').textContent = plan.sinDisfraz ? 'Público' : 'Disfraz';
  sinDisfraz(plan.sinDisfraz);
  esc.ponerDecorado(plan.decorado);
  esc.agachadoMeta = plan.modo === 'canto' ? 0 : .42;      // si se baila, que el público no tape las piernas
  etapa = 'show';
  hud.traza = [];
  hud.clave = pintado = null;
  show.medida = [cuadros, performance.now()];
  cam.vistos = { total: 0, todos: 0 };
  pantalla(null);
  cartel('');
  musica.empezar(c.audio ? { ...c, audio: enMemoria.audio } : c, .5);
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
  for (const p of [show.canto[g], show.baile[g]]) if (p) { n++; s += p.promedio * p.desde / (p.notas ?? p.pasos).length; }
  return Math.round(10000 * s / n);
};

const frases = (bien) => (plan.sinDisfraz ? (bien ? BIEN_FINAL : MAL_FINAL) : bien ? BIEN : MAL).filter((x) => plan.modo !== 'baile' || !/cant[ae]n?\b/i.test(x));      // si solo bailan, nada de cómo cantan

function sumar(g, puntos, peso) {
  const antes = show.disfraz, buu = plan.sinDisfraz ? () => musica.festejar(.4) : () => musica.abuchear(1);
  show.disfraz = limitar(show.disfraz + (puntos - .5) * peso, .04, 1);
  if (antes >= .34 && show.disfraz < .34) { buu(); globo(uno(frases(false)), !plan.sinDisfraz); }
  if (antes < .8 && show.disfraz >= .8) { musica.festejar(1); esc.tirarConfeti(); globo(uno(frases(true))); }
}

/** Cómo está parado cada uno, para que el muñeco se hamaque, se incline, salte y se agache. */
function postura(c, i) {
  const m = (a, b) => ({ x: 1 - (c[a].x + c[b].x) / 2, y: (c[a].y + c[b].y) / 2 });
  const h = m(P.hombroI, P.hombroD), k = m(P.caderaI, P.caderaD), torso = Math.hypot((h.x - k.x) * cam.ancho, (h.y - k.y) * cam.alto) / cam.alto || .2;
  const b = bases[i] ??= { x: k.x, y: h.y, torso };
  b.x += (k.x - b.x) * .02; b.y += (h.y - b.y) * .012; b.torso += (torso - b.torso) * .02;
  const q = medirCuerpo(c, cam.ancho, cam.alto, refs[i]) ?? {}, rodilla = (x) => limitar(((x ?? 0) - .06) / .4, 0, 1), salto = q.salto ?? 0;
  const pie = (x, alza) => { const va = limitar(((x ?? 0) - .1) / .5, 0, 1), aire = limitar((alza ?? 0) / .2, 0, 1); return [va * aire, va * (1 - aire)]; };      // en el aire es patada; apoyado, punta
  const [patadaI, puntaI] = pie(q.patadaI, q.alza), [patadaD, puntaD] = pie(q.patadaD, -(q.alza ?? 0));
  return {
    cadera: limitar((q.cadera ?? 0) / .22, -1, 1), rodillaI: rodilla(q.rodillaI), rodillaD: rodilla(q.rodillaD),
    lado: limitar((k.x - b.x) * cam.ancho / cam.alto / b.torso * .22, -.16, .16),
    inclina: limitar(-Math.atan2((h.x - k.x) * cam.ancho, (k.y - h.y) * cam.alto) * .55, -.4, .4),
    alto: salto > .06 ? Math.min(.25, .07 + salto * .8) : limitar((b.y - h.y) / b.torso * .30, -.22, .25),
    patadaI, patadaD, puntaI, puntaD, abrir: limitar(((q.abre ?? 0) - .5) / .6, 0, 1),
  };
}

/** Cuánto se queda en una pose antes de salir para la que sigue: con los pasos rápidos, menos. */
const aguante = (pasos, i) => Math.min(.45, ((pasos[i + 1]?.t ?? 1e9) - pasos[i].t) * .4);

function pasoActual(pasos, t) {
  const p = pasos.find((x, i) => x.t + aguante(pasos, i) > t);
  return p && p.t < t + 1.2 ? p : null;
}

function moverMunecos(t, cantante, voz) {
  for (const g of ['ella', 'el']) {
    const m = esc[g], i = show.gente.indexOf(g), cuerpo = i >= 0 ? cam.cuerpos[i] : null, copia = cuerpo && plan.modo !== 'canto';
    m.conMicrofono(canta(cantante, g));
    if (copia) {
      const b = brazos(cuerpo, cam.ancho, cam.alto);
      if (b.izq) m.brazo('izq', b.izq);
      if (b.der) m.brazo('der', b.der);
      Object.assign(m.cuerpoMeta, postura(cuerpo, i));
      m.energia = .45; m.rapidez = 18;
    } else {
      const p = pasoActual(show.c.pasos, t);
      if (p) m.pose(p.pose); else m.descansar();
      Object.assign(m.cuerpoMeta, gestoDe(p?.pose.cuerpo, p ? p.t - t : 0));
      m.energia = 1; m.rapidez = 11;
    }
    if (canta(cantante, g)) { m.cantar(); m.voz(voz); } else m.sonreir();
    m.animo(plan.sinDisfraz ? Math.max(.6, show.disfraz) : show.disfraz);
    m.corrida = plan.sinDisfraz ? 0 : limitar((.52 - show.disfraz) * 2.1, 0, 1);
    m.viento = plan.viento;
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
  const s = show, c = s.c, t = musica.t, cantante = plan.modo === 'baile' ? null : s.solo ? s.gente[0] : turno(c, t);
  s.pulso = (t - (c.pulso0 ?? 0)) / (60 / c.bpm);
  if (s.midiendo && t > c.intro - .4) { s.midiendo = false; mic?.terminarMedicion(); }
  const juntas = cantante === 'ambas', dos = plan.sinDisfraz ? 'los dos' : 'las dos';      // juntas: las dos cantan y bailan todo, con un solo micrófono
  const nota = cantante === null ? null : AUTO === null ? mic.nota : vozSimulada(AUTO, c.notas, t);

  // Puntajes
  s.gente.forEach((g, i) => {
    const otro = s.gente.length === 1 ? 0 : i, color = g === 'ella' ? '#ffcf5a' : '#c39bff';
    for (const x of s.canto[g]?.cuadro(t, dt, nota?.midi ?? null) ?? []) {
      const n = s.canto[g].notas[x.i], sigue = s.canto[g].notas[x.i + 1];
      const suyas = (s.renglon ??= {})[g] ??= [];
      if (!n.libre) { sumar(g, x.puntos, juntas ? .017 : .034); suyas.push(x.puntos); }
      if (!sigue || sigue.renglon !== n.renglon) {        // fin del renglón: una palabra
        const p = suyas.reduce((a, b) => a + b, 0) / suyas.length;
        if (!suyas.length) continue;
        suyas.length = 0;
        if (!juntas || plan.modo === 'canto') decir(otro, palabra(p), juntas ? COLOR.ambas : color);      // si además bailan, las palabras son de cada baile
        if (p > .8 && (i === 0 || !juntas) && Math.random() < .5) musica.festejar(.45);
      }
    }
    const cuerpo = cam.cuerpos[i];
    refs[i] = seguirReferencia(refs[i], cuerpo, cam.ancho, cam.alto, dt);
    for (const x of s.baile[g]?.cuadro(t, cuerpo && ((q) => puntosPose(cuerpo, q, cam.ancho, cam.alto, refs[i]))) ?? []) {
      sumar(g, x.puntos, .085 * Math.min(1, 50 / c.pasos.length));       // con más pasos, cada uno mueve menos el Disfraz
      if (plan.modo !== 'show' || !s.solo) decir(otro, palabra(x.puntos), color);
      if (x.puntos < .12 && t > (s.justin ?? 0) && Math.random() < .3) { s.justin = t + 16; globo('Justin, ¿qué hacés?', !plan.sinDisfraz); }
      const f = s.foto;
      if (f && cuerpo) {                                    // se guarda la mejor de cada tercio del show (aunque sea un desastre)
        const k = limitar(Math.floor((t - c.intro) / (c.dura - c.intro) * 3), 0, 2);
        if (!s.fotos[k] || x.puntos > s.fotos[k].puntos) s.fotos[k] = { ...f, puntos: x.puntos };
      }
    }
  });
  const paso = c.pasos.findIndex((p) => Math.abs(p.t + .08 - t) < .05);
  if (paso >= 0 && paso !== s.pasoFoto) {
    s.pasoFoto = paso;
    if (!s.foto || t - s.foto.t > .8) s.foto = sacarFoto(t);
    if (plan.modo === 'canto' && paso % 10 === 5 && s.foto) s.fotos[Math.min(2, Math.floor(paso / c.pasos.length * 3))] ??= { ...s.foto, puntos: 1 };
  }

  // Público
  if (t > s.proxima && t > c.intro) {
    s.proxima = t + 4 + Math.random() * 4;
    if (s.disfraz < .42) { globo(uno(frases(false)), !plan.sinDisfraz); if (s.disfraz < .3 && !plan.sinDisfraz) musica.abuchear(.6); } else if (s.disfraz > .6) globo(uno(frases(true)));
  }
  esc.animo += ((plan.sinDisfraz ? Math.max(.75, s.disfraz) : s.disfraz) - esc.animo) * Math.min(1, dt * 2);

  // Carteles de turno
  const viene = s.cambios.find((x) => x.t > t && x.t - t < AVISO);
  if (t < c.intro) {
    const faltan = (c.intro - t) / (60 / c.bpm);
    const quien = plan.modo === 'baile' ? (s.solo ? '¡A bailar!' : `¡A bailar ${dos}!`) : s.solo ? (plan.modo === 'show' ? '¡A cantar y bailar!' : '¡A cantar!')
      : juntas ? `¡Cantan ${plan.modo === 'show' ? 'y bailan ' : ''}${dos}!`
      : plan.modo === 'show' ? `Canta ${nombre(cantante)}, baila ${nombre(cantante === 'ella' ? 'el' : 'ella')}` : `Canta ${nombre(cantante)}`;
    cartel(faltan > 4 ? quien : faltan > .2 ? String(Math.ceil(faltan)) : '', s.solo ? '' : COLOR[cantante]);
    s.ultimoTurno = cantante;
  } else if (cantante !== s.ultimoTurno) {
    s.ultimoTurno = cantante;
    s.hastaCartel = t + 1.5;
    cartel(`¡Canta ${nombre(cantante)}!${plan.modo === 'show' ? `\nBaila ${nombre(cantante === 'ella' ? 'el' : 'ella')}` : ''}`, COLOR[cantante]);
    musica.festejar(.35);
  } else if (viene && (!s.hastaCartel || t > s.hastaCartel)) cartel(`${nombre(viene.de)}, te toca en ${Math.ceil(viene.t - t)}`, COLOR[viene.de]);
  else if (!s.hastaCartel || t > s.hastaCartel) cartel('');

  // Los colores: todo del color de quien canta. Antes del cambio se van alternando con los de la otra persona, cada vez más seguido.
  if (cantante === null || s.solo) pintarTurno(null);
  else {
    const resta = viene ? viene.t - t : 0, alterna = viene && Math.floor(resta / (resta > 1.4 ? .42 : .22)) % 2 === 0;
    pintarTurno(t > c.renglones.at(-1).fin ? null : alterna ? viene.de : cantante);
    if (s.hace !== cantante) {
      s.hace = cantante;
      s.gente.forEach((g, i) => { $(`puntos-${i}`).querySelector('b').dataset.hace = juntas ? '' : g === cantante ? 'canta' : plan.modo === 'show' ? 'baila' : ''; });
    }
  }

  moverMunecos(t, t > c.renglones.at(-1).fin ? null : cantante, nota?.midi != null ? 1 : 0);
  s.gente.forEach((g, i) => { $(`puntos-${i}`).querySelector('span').textContent = puntosHasta(g).toLocaleString('es-UY'); });
  const barra = $('disfraz').querySelector('em');
  barra.style.transform = `scaleX(${s.disfraz})`;
  barra.style.backgroundColor = s.disfraz < .34 ? '#ff5f57' : s.disfraz < .58 ? '#ffc94d' : '#58d08a';

  // Letra y coreo
  const conLetra = cantante !== null, baile = plan.modo === 'baile', { abajo, corre, sube } = hud.lugar({ letra: conLetra, poses: plan.modo !== 'canto', grande: baile });
  if (conLetra) hud.letra(c, t, { nota: nota?.midi ?? null, de: (r) => (s.solo ? s.gente[0] : deQuien(c, r)), nombre: (g) => (s.solo || juntas ? null : nombre(g)) });
  s.letraAlto = Math.max(90, abajo);
  if (plan.modo !== 'canto') {
    const otra = (x) => ({ ella: 'el', el: 'ella' }[turno(c, x)] ?? 'ambas');
    hud.coreo(c.pasos, t, { de: s.solo ? () => s.gente[0] : baile ? () => 'ambas' : otra, grande: baile, abajo });
  }
  document.body.classList.toggle('con-poses', plan.modo !== 'canto');
  document.body.classList.toggle('con-letra', conLetra);
  // Los personajes, en el lugar que queda libre.
  encuadrarShow(corre, sube);
  if (t > (url.has('corto') ? c.intro + 12 : c.dura)) terminar();
}

// ---------- Resultado ----------

function terminar() {
  const s = show, c = s.c, por = s.gente.map((g) => ({ g, puntos: puntosDe(g), canto: s.canto[g]?.promedio, baile: s.baile[g]?.promedio }));
  const total = Math.round(por.reduce((a, b) => a + b.puntos, 0) / por.length), n = estrellas(total);
  const todos = leer('records', {}), k = claveRecord(plan), antes = todos[k] ?? [];
  const nuevo = total > (antes[0]?.puntos ?? 0);
  todos[k] = [...antes, { puntos: total, fecha: new Date().toLocaleDateString('es-UY', { day: 'numeric', month: 'short' }) }].sort((a, b) => b.puntos - a.puntos).slice(0, 5);
  guardar('records', todos);
  musica.parar(.8);
  esc.agachadoMeta = 0;
  hud.limpiar();
  $('globos').replaceChildren();
  cartel('');
  $('titular').textContent = (plan.bis ? TITULARES_BIS : plan.sinDisfraz ? TITULARES_FINAL : TITULARES)[n];
  $('estrellas').innerHTML = '★'.repeat(n) + (n < 5 ? `<span>${'★'.repeat(5 - n)}</span>` : '');
  $('total').innerHTML = `${total.toLocaleString('es-UY')} puntos${plan.bis ? ' extra' : ''}${nuevo ? ' <mark>¡Récord!</mark>' : ''}`;
  $('detalle').replaceChildren(...por.map((p) => {
    const d = document.createElement('div');
    d.append(Object.assign(document.createElement('b'), { textContent: mayuscula(nombre(p.g)) }));
    const r = [p.canto !== undefined && `Canto ${Math.round(p.canto * 100)} %`, p.baile !== undefined && `Baile ${Math.round(p.baile * 100)} %`].filter(Boolean);
    d.append(r.join(' · '));
    return d;
  }));
  s.fotos = s.fotos.filter(Boolean);
  $('fotos').replaceChildren(...s.fotos.map((f) => f.c));
  $('guardar').hidden = !s.fotos.length;
  $('top').textContent = `Mejores: ${todos[k].map((x) => x.puntos.toLocaleString('es-UY')).join(' · ')}`;
  $('datos').textContent = `Datos: ${Math.round((cuadros - s.medida[0]) / (performance.now() - s.medida[1]) * 1000)} cuadros · detector ${plan.modo === 'canto' ? 'apagado' : `${cam.porSegundo}/s, ${Math.round(cam.demora ?? 0)} ms, ${cam.donde}${op.jugadores === 2 ? `, los dos ${Math.round(cam.vistos.todos / (cam.vistos.total || 1) * 100)} %` : ''}`} · voz mínima ${mic ? mic.volumenMin.toFixed(4) : '-'}${mic?.cancelando ? ' con cancelación' : ''} · pantalla prendida: ${despierta()}`;
  esc.cartel(`${total.toLocaleString('es-UY')}`, '★'.repeat(n) || '…');
  transmite = false;
  esc.animo = plan.sinDisfraz ? 1 : n / 5;
  if (n >= 3) { esc.tirarConfeti(); musica.festejar(1); } else if (n < 2 && !plan.sinDisfraz) musica.abuchear(.8);
  window.__resultado = { total, estrellas: n, por, detector: cam.donde, porSegundo: cam.porSegundo, demora: cam.demora };
  const pide = faltaBis();
  if (plan.fecha) {
    const f = s.fotos.reduce((a, b) => (b.puntos > (a?.puntos ?? -1) ? b : a), null), antes = plan.bis ? plan.hecho : null;
    const p = anotar(plan.fecha.id, { puntos: total, estrellas: n, foto: f && achicar(f.c), bis: plan.bis });
    plan.hecho = { estrellas: Math.max(n, antes?.estrellas ?? 0), foto: antes?.foto ?? f, bis: plan.bis };     // lo que va al chat: el bis solo puede mejorarlo
    if (plan.bis) $('top').textContent = `Con el bis, esta fecha suma ${puntosDeFecha(p[plan.fecha.id]).toLocaleString('es-UY')} puntos.`;
  }
  $('pide-bis').hidden = $('bis').hidden = !pide;
  if (pide) {
    const b = cancionDeFecha(plan.fecha.bis), quieren = n >= 2 || plan.sinDisfraz;
    $('grito').textContent = quieren ? plan.fecha.bis.grito : 'Entre los silbidos, alguien grita: «¡Otra!»';
    $('bis').querySelector('small').textContent = `${b.titulo}${b.de ? ` · ${b.de}` : ''}`;
    if (quieren) musica.pedirOtra();
    adelantar(b);
  }
  $('estado-final').textContent = '';
  $('con-brazos').hidden = plan.modo === 'canto';
  $('con-brazos').textContent = `También ${op.jugadores === 1 ? 'podés' : 'pueden'} levantar los brazos dos segundos para ${pide ? 'tocar otra' : 'ir de nuevo'}.`;
  $('menu').textContent = pide ? 'Nos vamos' : plan.fecha ? 'Ver qué dicen' : 'Elegir otra';
  $('menu').className = plan.fecha && !pide ? '' : 'suave';
  $('otra').textContent = pide ? 'Repetir esta' : 'Otra vez';
  $('otra').className = plan.fecha ? 'suave' : '';
  s.fin = performance.now();
  s.firme = 0;
  pantalla('final');
}

/** La foto para el álbum, bien liviana. */
function achicar(lienzo) {
  const c = Object.assign(document.createElement('canvas'), { width: 260, height: 260 });
  c.getContext('2d').drawImage(lienzo, 0, 0, 260, 260);
  return c.toDataURL('image/jpeg', .8);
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
  x.fillText(`Tour en problemas · ${$('total').textContent.split(' puntos')[0]} puntos`, 540, 530);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92)), archivo = new File([blob], 'tour-en-problemas.jpg', { type: 'image/jpeg' });
  if (ES_CELU && navigator.canShare?.({ files: [archivo] })) { navigator.share({ files: [archivo] }).catch(() => {}); return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: archivo.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

$('ir-gira').onclick = () => { prender(); musica.logro(); verGira(); };
$('ir-libre').onclick = () => { prender(); musica.logro(); menu(); };
document.querySelectorAll('.volver').forEach((b) => { b.onclick = () => { musica.tic(); inicio(); }; });
$('ver-fin').onclick = verFin;
// ?borrar en el link: un botón para olvidar todo lo jugado en este aparato. Se borran estas claves y nada más: en la misma dirección vive el otro juego.
$('de-cero').hidden = !url.has('borrar');
$('de-cero').onclick = ({ target: b }) => {
  if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Seguro? Tocá otra vez'; return; }
  for (const k of ['gira', 'records', 'opciones', 'favoritas']) try { localStorage.removeItem(k); } catch { /* modo privado */ }
  b.textContent = '¡Listo! Quedó de cero';
  b.disabled = true;
  setTimeout(() => location.replace(location.pathname + location.hash), 1200);
};
$('fin-libre').onclick = menu;
$('fin-gira').onclick = verGira;
$('alescenario').onclick = () => {
  plan = planLibre();
  preparar();
};
$('subir').onclick = preparar;
$('otra').onclick = preparar;
$('bis').onclick = tocarBis;
$('menu').onclick = () => (plan.fecha ? despuesDe(plan.fecha) : menu());
$('guardar').onclick = guardarFotos;
$('salir').onclick = () => { musica.parar(.3); hud.limpiar(); $('globos').replaceChildren(); cartel(''); if (plan.bis) despuesDe(plan.fecha); else if (plan.fecha) verGira(); else menu(); };
const despierta = mantenerDespierto(() => etapa === 'show' || etapa === 'ubicarse');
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
  if (activo && (conDetector || AUTO !== null) && plan.modo !== 'canto') cam.mirar(ahora);
  if (etapa === 'show' && mic) mic.escuchar();
  esc.mostrarCamara(transmite);
  if (transmite) esc.dibujarCuerpos(plan.modo === 'canto' ? [null, null] : cam.cuerpos, colores(), cam.ancho, cam.alto);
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
      Object.assign(m.cuerpoMeta, gestoDe(null));
      if (etapa === 'dedicatoria') {                // un corazón gigante cada uno, arrimados
        const izq = (m === esc.ella) !== op.alReves ? 1 : -1;
        Object.assign(m.cuerpoMeta, { inclina: -.1 * izq, lado: .1 * izq });
        m.energia = .4;
        m.pose(pose('Corazón gigante'));
      } else if (etapa !== 'chat') m.pose(p); else if (gesto?.m === m && ahora < gesto.hasta) m.pose(gesto.pose); else m.descansar();
    }
    // En el resultado, los brazos en alto arrancan de nuevo.
    if (etapa === 'final' && plan.modo !== 'canto' && AUTO === null && ahora - show.fin > 4000) {
      const v = cam.cuerpos.filter(Boolean);
      show.firme = v.length === op.jugadores && v.every(brazosArriba) ? show.firme + dt : 0;
      if (show.firme > 2) { show.firme = -99; if (faltaBis()) tocarBis(); else preparar(); }
    }
  }
  esc.cuadro(dt, pulso);
  // Si el aparato no da abasto, baja la nitidez.
  if (dt > .04) lentos++; else lentos = Math.max(0, lentos - .5);
  if (lentos > 60 && esc.render.getPixelRatio() > .8) { esc.render.setPixelRatio(esc.render.getPixelRatio() * .8); lentos = 0; }
  window.__cuadros = cuadros;
}

try {
  const [suyas] = await Promise.all([listaDeCanciones(new URL('../canciones/', import.meta.url)), esc.cargar(), document.fonts.load('700 40px Fredoka')]);
  sumarCanciones(suyas);
  esc.ubicar(op.alReves);
  inicio();
  $('ir-gira').disabled = $('ir-libre').disabled = false;
  requestAnimationFrame(ciclo);
} catch (e) {
  console.error(e);
  $('sub-gira').textContent = 'No cargó. Recargá la página.';
}
window.__juego = { esc, cam, op, get plan() { return plan; }, get show() { return show; }, get musica() { return musica; }, get etapa() { return etapa; } };
