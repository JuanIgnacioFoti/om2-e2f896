// El grupo de chat donde pasa la historia: ellas no tienen voz, así que escriben.
const $ = (id) => document.getElementById(id);
const NOMBRES = { taylor: 'Taylor', olivia: 'Olivia', manager: 'El mánager', ustedes: 'Ustedes' };
const crear = (tag, clase, texto = '') => Object.assign(document.createElement(tag), { className: clase, textContent: texto });

/**
 * Muestra los mensajes de a uno y termina cuando tocan el botón del final.
 * mensajes: ver guion.js. { titulo, boton, foto (canvas o null), rapido, alLlegar(quien), alElegir() }
 */
export function chatear(mensajes, { titulo, boton = 'Seguir', foto = null, rapido = false, alLlegar = () => {}, alElegir = () => {} }) {
  const lista = $('mensajes'), pie = $('pie-chat');
  lista.replaceChildren();
  pie.replaceChildren();
  $('titulo-chat').textContent = titulo;
  let apuro = false, despertar = null, cortar = false, ultimo = null;

  const pausa = (s) => new Promise((ok) => {
    if (cortar) { ok(); return; }
    const r = setTimeout(listo, s * (rapido ? 80 : 1000));
    function listo() { clearTimeout(r); despertar = null; ok(); }
    despertar = listo;
    if (apuro) { apuro = false; listo(); }
  });
  const bajar = () => { lista.scrollTop = lista.scrollHeight; };
  const tocar = (ev) => { if (!ev.target.closest('button')) { if (despertar) despertar(); else apuro = true; } };
  $('chat').addEventListener('pointerdown', tocar);

  function globito(de, contenido, clase = '') {
    const d = crear('div', `msj ${de} ${clase}`);
    if (ultimo !== de && de !== 'ustedes') d.append(crear('b', '', NOMBRES[de]));
    d.append(contenido);
    ultimo = de;
    lista.append(d);
    bajar();
    return d;
  }

  async function uno([tipo, ...x]) {
    if (tipo === 'sistema') {
      const nuevo = /cambió el nombre del grupo a «(.+)»/.exec(x[0]);
      if (nuevo) $('titulo-chat').textContent = nuevo[1];
      ultimo = null; lista.append(crear('div', 'aviso', x[0])); bajar(); alLlegar(tipo); await pausa(.9); return; }
    if (tipo === 'diario') {
      ultimo = null;
      const d = crear('div', 'diario');
      d.append(crear('small', '', 'El Pandereta · Espectáculos'), crear('strong', '', x[0]), crear('span', '', x[1]));
      lista.append(d); bajar(); alLlegar(tipo); await pausa(2);
      return;
    }
    if (tipo === 'ustedes') {
      if (cortar) { globito('ustedes', x[0]); return; }
      await new Promise((ok) => {
        pie.replaceChildren(...x.map((texto) => {
          const b = crear('button', 'respuesta', texto);
          b.onclick = () => { pie.replaceChildren(); globito('ustedes', texto); alElegir(); ok(); };
          return b;
        }));
        bajar();
        if (rapido) setTimeout(() => pie.querySelector('button')?.click(), 300);
      });
      await pausa(.5);
      return;
    }
    const de = tipo === 'audio' || tipo === 'foto' ? x[0] : tipo;
    if (tipo === 'foto' && !foto) return;
    if (!cortar) {
      const escribe = globito(de, crear('i', 'puntitos', tipo === 'audio' ? 'grabando un audio…' : 'escribiendo…'));
      const conNombre = escribe.querySelector('b');
      await pausa(tipo === 'audio' ? 1.3 : Math.min(1.5, .45 + (x[0]?.length ?? 0) * .014));
      escribe.remove();
      if (conNombre) ultimo = null;
    }
    if (tipo === 'foto') { const marco = crear('div', 'foto'); marco.append(foto); globito(de, marco); } else if (tipo === 'audio') {
      const a = crear('div', 'audio');
      a.append(crear('span', 'boton-audio', '▶'), crear('span', 'onda'), crear('span', 'dura', x[1]));
      const d = globito(de, a);
      if (x[2]) d.append(crear('em', '', x[2]));
    } else globito(de, x[0]);
    alLlegar(de);
    await pausa(Math.min(2.2, .55 + (x[0]?.length ?? 0) * .02));
  }

  return (async () => {
    const saltear = crear('button', 'suave', 'Saltear');
    saltear.onclick = () => { cortar = true; despertar?.(); pie.querySelector('.respuesta')?.click(); };
    $('saltear-chat').replaceChildren(saltear);
    for (const m of mensajes) await uno(m);
    $('saltear-chat').replaceChildren();
    $('chat').removeEventListener('pointerdown', tocar);
    await new Promise((ok) => {
      const b = crear('button', 'seguir-chat', boton);
      b.onclick = () => { pie.replaceChildren(); ok(); };
      pie.replaceChildren(b);
      bajar();
    });
  })();
}
