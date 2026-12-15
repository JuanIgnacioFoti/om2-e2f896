// El menú de canciones del show libre: buscador, filtros, favoritas, «Sorpresa» y el récord de cada una.
// El juego llama a pintarCanciones cada vez que cambia algo (canción, modo, jugadores): la primera vez arma todo y después
// solo actualiza la elegida y los récords, así no se pierden la búsqueda, el filtro ni el scroll.
// Cada canción es un <button data-v="<id>"> adentro del contenedor: el probador las toca así.

/** Los filtros, en el orden en que salen. Uno de grupo sin canciones no se muestra. */
export const FILTROS = [
  { id: 'todas', nombre: 'Todas', cumple: () => true },
  { id: 'amor', nombre: 'De amor', cumple: (c) => c.grupo === 'amor' },
  { id: 'saltar', nombre: 'Para saltar', cumple: (c) => c.grupo === 'saltar' },
  { id: 'tristes', nombre: 'Para cantar a los gritos', cumple: (c) => c.grupo === 'tristes' },
  { id: 'navidad', nombre: 'Navidad', cumple: (c) => !c.archivo || c.grupo === 'navidad' },
  { id: 'favoritas', nombre: 'Favoritas', cumple: (c, favoritas) => favoritas.has(c.id) },
];
const SIEMPRE = new Set(['todas', 'navidad', 'favoritas']);

/** Sin tildes ni mayúsculas: «Canción» y «cancion» son lo mismo. */
export const plano = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Si la canción entra con ese filtro y esa búsqueda (todas las palabras, en el título o en el artista). */
export function entra(c, { filtro = 'todas', busqueda = '', favoritas = new Set() } = {}) {
  const f = FILTROS.find((x) => x.id === filtro) ?? FILTROS[0];
  if (!f.cumple(c, favoritas)) return false;
  const donde = plano(`${c.titulo} ${c.de}`);
  return plano(busqueda).split(/\s+/).filter(Boolean).every((p) => donde.includes(p));
}

/** Los filtros que vale la pena mostrar para esta lista, con cuántas canciones tiene cada uno. */
export function filtrosPara(canciones, favoritas = new Set()) {
  return FILTROS.map((f) => ({ ...f, cuantas: canciones.filter((c) => f.cumple(c, favoritas)).length }))
    .filter((f) => SIEMPRE.has(f.id) || f.cuantas > 0);
}

// ---------- Favoritas (quedan en el aparato) ----------

const leerFavoritas = () => { try { return new Set(JSON.parse(localStorage.getItem('favoritas')) ?? []); } catch { return new Set(); } };
const guardarFavoritas = (s) => { try { localStorage.setItem('favoritas', JSON.stringify([...s])); } catch { /* modo privado */ } };

// ---------- El menú ----------

const menus = new WeakMap();
const crear = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; };
const CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.6-4.6-9.6-9.3C.9 7.7 3.1 4 6.8 4c2.2 0 3.7 1.3 5.2 3.2C13.5 5.3 15 4 17.2 4c3.7 0 5.9 3.7 4.4 7.2-2 4.7-9.6 9.3-9.6 9.3z"/></svg>';

/**
 * Pinta (o actualiza) el menú de canciones.
 * @param {HTMLElement} contenedor  #cancion
 * @param {{ id: string, titulo: string, de: string, grupo?: string, archivo?: string }[]} canciones
 * @param {{ elegida: string, recordDe: (id: string) => string | null, alElegir: (id: string) => void }} opciones
 */
export function pintarCanciones(contenedor, canciones, opciones) {
  let m = menus.get(contenedor);
  const firma = canciones.map((c) => c.id).join('\n');
  if (!m || m.firma !== firma) { m = armar(contenedor, canciones, m); m.firma = firma; menus.set(contenedor, m); }
  m.opciones = opciones;
  const antes = m.elegida;
  m.elegida = opciones.elegida;
  for (const [id, f] of m.filas) {
    const si = id === opciones.elegida, r = opciones.recordDe(id);
    f.boton.classList.toggle('elegido', si);
    f.boton.setAttribute('aria-pressed', si);
    if (f.textoRecord !== r) {
      f.textoRecord = r;
      f.record.className = r ? 'mc-record' : 'mc-record mc-nueva';
      f.record.replaceChildren(...(r ? [crear('small', { textContent: 'Récord' }), ' ', r] : ['Nueva']));
    }
  }
  if (antes !== m.elegida) m.ordenarFoco();
}

function armar(contenedor, canciones, viejo) {
  viejo?.observador.disconnect();
  const m = { filtro: viejo?.filtro ?? 'todas', busqueda: viejo?.busqueda ?? '', favoritas: leerFavoritas(), filas: new Map(), visto: false };
  const pocas = canciones.every((c) => !c.archivo);           // solo las de Navidad: ni buscador ni filtros
  const elegir = (id) => m.opciones.alElegir(id);

  // La barra: buscador y sorpresa, y abajo los filtros.
  const buscar = crear('input', { type: 'search', className: 'mc-buscar', placeholder: 'Canción o artista', value: m.busqueda, enterKeyHint: 'search', autocomplete: 'off', spellcheck: false });
  buscar.setAttribute('aria-label', 'Buscar canción o artista');
  const sorpresa = crear('button', { type: 'button', className: 'mc-sorpresa', title: 'Una al azar entre las que se ven' }, crear('span', { textContent: '🎲', ariaHidden: 'true' }), ' Sorpresa');
  const filtros = crear('div', { className: 'mc-filtros' });
  filtros.setAttribute('role', 'group');
  filtros.setAttribute('aria-label', 'Filtrar canciones');
  const lista = crear('div', { className: 'mc-lista' });
  lista.setAttribute('role', 'list');
  lista.setAttribute('aria-label', 'Canciones');
  const vacio = crear('p', { className: 'mc-vacio', hidden: true });
  const raiz = crear('div', { className: pocas ? 'mc mc-pocas' : 'mc' });
  if (!pocas) raiz.append(crear('div', { className: 'mc-barra' }, buscar, sorpresa), filtros);
  raiz.append(lista, vacio);

  for (const c of canciones) {
    const boton = crear('button', { type: 'button', className: 'mc-cancion', tabIndex: -1 },
      crear('span', { className: 'mc-textos' }, crear('b', { textContent: c.titulo }), crear('small', { textContent: c.de })));
    boton.dataset.v = c.id;
    const record = crear('span', { className: 'mc-record' });
    boton.append(record);
    const fila = crear('div', { className: 'mc-fila' }, boton);
    fila.setAttribute('role', 'listitem');
    let corazon = null;
    if (!pocas) {
      corazon = crear('button', { type: 'button', className: 'mc-corazon', tabIndex: -1, innerHTML: CORAZON });
      corazon.dataset.favorita = c.id;
      corazon.setAttribute('aria-label', `Favorita: ${c.titulo}`);
      fila.append(corazon);
    }
    m.filas.set(c.id, { c, fila, boton, record, corazon, textoRecord: undefined });
    lista.append(fila);
  }

  const visibles = () => [...m.filas.values()].filter((f) => !f.fila.hidden);

  /** Solo una canción entra con Tab (la elegida, o la primera que se ve); las demás, con las flechas. */
  m.ordenarFoco = () => {
    const v = visibles(), destino = v.find((f) => f.c.id === m.elegida) ?? v[0];
    for (const f of m.filas.values()) f.boton.tabIndex = f === destino ? 0 : -1;
  };

  /** Deja la canción a la vista adentro de la lista, sin mover el resto de la pantalla. */
  m.centrar = (id, suave = false) => {
    const f = m.filas.get(id);
    if (!f || f.fila.hidden || !lista.clientHeight) return;
    const y = f.fila.offsetTop - (lista.clientHeight - f.fila.offsetHeight) / 2;
    lista.scrollTo({ top: Math.max(0, y), behavior: suave ? 'smooth' : 'auto' });
  };

  /** Si quedó tapada (arriba o abajo de lo que se ve), la trae al medio. */
  m.aLaVista = (id) => {
    const f = m.filas.get(id);
    if (f && (f.fila.offsetTop < lista.scrollTop || f.fila.offsetTop + f.fila.offsetHeight > lista.scrollTop + lista.clientHeight)) m.centrar(id, true);
  };

  const filtrar = () => {
    let n = 0;
    for (const f of m.filas.values()) { const si = entra(f.c, m); f.fila.hidden = !si; n += si; }
    vacio.hidden = n > 0;
    if (!n) {
      vacio.textContent = m.busqueda.trim() ? `No hay ninguna con «${m.busqueda.trim()}»${m.filtro === 'todas' ? '' : ' en este filtro'}.`
        : m.filtro === 'favoritas' ? 'Tocá el corazón de una canción y queda guardada acá.' : 'No hay canciones acá.';
    }
    sorpresa.disabled = n === 0;
    m.ordenarFoco();
  };

  const pintarFiltros = () => {
    const hay = filtrosPara(canciones, m.favoritas);
    if (!hay.some((f) => f.id === m.filtro)) m.filtro = 'todas';
    filtros.replaceChildren(...hay.map((f) => {
      const b = crear('button', { type: 'button', className: 'mc-filtro' }, f.nombre, crear('span', { textContent: f.cuantas }));
      b.dataset.filtro = f.id;
      b.setAttribute('aria-pressed', f.id === m.filtro);
      return b;
    }));
  };

  const favorita = (id) => {
    const f = m.filas.get(id), si = !m.favoritas.has(id);
    if (si) m.favoritas.add(id); else m.favoritas.delete(id);
    guardarFavoritas(m.favoritas);
    f.corazon.classList.toggle('si', si);
    f.corazon.setAttribute('aria-pressed', si);
    f.corazon.classList.remove('late');
    if (si) { void f.corazon.offsetWidth; f.corazon.classList.add('late'); }
    pintarFiltros();
    if (m.filtro === 'favoritas') filtrar();
  };

  for (const f of m.filas.values()) {
    if (!f.corazon) continue;
    const si = m.favoritas.has(f.c.id);
    f.corazon.classList.toggle('si', si);
    f.corazon.setAttribute('aria-pressed', si);
  }

  // Todos los toques se atienden acá y no siguen de largo: el juego solo se entera por alElegir.
  raiz.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.v) { elegir(b.dataset.v); m.aLaVista(b.dataset.v); return; }
    if (b.dataset.favorita) { favorita(b.dataset.favorita); return; }
    if (b.dataset.filtro) {
      m.filtro = b.dataset.filtro;
      for (const x of filtros.children) x.setAttribute('aria-pressed', x === b);
      filtrar();
      lista.scrollTop = 0;
      m.centrar(m.elegida);
      return;
    }
    if (b === sorpresa) {
      const v = visibles(), otras = v.length > 1 ? v.filter((f) => f.c.id !== m.elegida) : v;
      const f = otras[Math.floor(Math.random() * otras.length)];
      if (!f) return;
      elegir(f.c.id);
      m.centrar(f.c.id, true);
      f.fila.classList.remove('mc-salio');
      void f.fila.offsetWidth;
      f.fila.classList.add('mc-salio');
    }
  });

  buscar.addEventListener('input', () => { m.busqueda = buscar.value; filtrar(); lista.scrollTop = 0; });
  buscar.addEventListener('keydown', (ev) => {
    const primera = visibles()[0];
    if (ev.key === 'ArrowDown' && primera) { ev.preventDefault(); primera.boton.focus(); }
    else if (ev.key === 'Enter' && primera) { ev.preventDefault(); elegir(primera.c.id); buscar.blur(); }
    else if (ev.key === 'Escape' && buscar.value) { ev.preventDefault(); ev.stopPropagation(); buscar.value = ''; m.busqueda = ''; filtrar(); m.centrar(m.elegida); }
  });

  // Con teclado: flechas para moverse por la lista, derecha/izquierda para ir y volver del corazón.
  lista.addEventListener('keydown', (ev) => {
    const v = visibles(), aca = v.findIndex((f) => f.fila.contains(document.activeElement));
    if (aca < 0) return;
    const f = v[aca], enCorazon = document.activeElement === f.corazon, paso = Math.max(1, Math.floor(lista.clientHeight / f.fila.offsetHeight) - 1);
    const ir = { ArrowDown: aca + 1, ArrowUp: aca - 1, Home: 0, End: v.length - 1, PageDown: aca + paso, PageUp: aca - paso }[ev.key];
    if (ir !== undefined) {
      ev.preventDefault();
      if (ir < 0 && !pocas) { buscar.focus(); return; }
      const g = v[Math.max(0, Math.min(v.length - 1, ir))];
      (enCorazon && g.corazon ? g.corazon : g.boton).focus();
      g.fila.scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'ArrowRight' && f.corazon && !enCorazon) { ev.preventDefault(); f.corazon.focus(); }
    else if (ev.key === 'ArrowLeft' && enCorazon) { ev.preventDefault(); f.boton.focus(); }
  });

  // Al abrir el menú (la lista pasa de no verse a verse), arranca mostrando la elegida.
  m.observador = new ResizeObserver(([e]) => {
    const se_ve = e.contentRect.height > 0;
    if (se_ve && !m.visto) m.centrar(m.elegida);
    m.visto = se_ve;
  });
  m.observador.observe(lista);

  contenedor.replaceChildren(raiz);
  if (!pocas) pintarFiltros();
  filtrar();
  return m;
}

// ---------- Para probar sin las canciones de ellos (?canciones=prueba) ----------

const COSAS = ['Corazón', 'Verano', 'Canción', 'Lluvia', 'Mañana', 'Ruta', 'Bicicleta', 'Domingo', 'Ñandú', 'Galaxia', 'Tormenta'];
const COMO = ['de papel', 'sin frenos', 'en la terraza', 'al revés'];
const BANDAS = ['Los Paraguas Rotos', 'Dúo Pantufla', 'La Orquesta del Ómnibus', 'Mostaza Eléctrica', 'Las Medialunas', 'Trío Sobremesa',
  'Pingüino Fiel', 'Los del Ascensor', 'Banda Termo'];
const GRUPOS = ['amor', 'saltar', 'tristes', '', 'amor', 'saltar', 'tristes'];

/** 44 canciones inventadas, con grupos mezclados (algunas sin grupo). Solo { id, titulo, de, grupo, archivo }. */
export function cancionesDePrueba() {
  return Array.from({ length: 44 }, (_, i) => ({
    id: `prueba-${i + 1}`,
    titulo: `${COSAS[i % COSAS.length]} ${COMO[Math.floor(i / COSAS.length)]}`,
    de: BANDAS[(i * 4) % BANDAS.length],
    grupo: GRUPOS[i % GRUPOS.length],
    archivo: `prueba-${i + 1}.json`,
  }));
}
