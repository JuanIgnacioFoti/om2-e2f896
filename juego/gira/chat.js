// Los retratos y los sonidos originales del chat se ofrecen bajo CC0 1.0 Universal.
// https://creativecommons.org/publicdomain/zero/1.0/legalcode.es
const $ = (id) => document.getElementById(id);
const NOMBRES = { taylor: 'Taylor', olivia: 'Olivia', manager: 'El mánager' };
const crear = (tag, clase, texto = '') => Object.assign(document.createElement(tag), { className: clase, textContent: texto });
const retrato = (de) => Object.assign(crear('img', 'avatar-chat'), {
  src: new URL(`../../personajes/avatares/${de}.svg`, import.meta.url).href, width: 35, height: 35, alt: '',
});
const ONDA = [5, 8, 13, 8, 16, 24, 19, 11, 7, 13, 21, 16, 26, 18, 12, 6, 10, 17, 23, 15, 10, 7, 13, 5];
const SILENCIO = [3, 4, 3, 3, 5, 3, 4, 4, 3, 3, 4, 3];
const DOS = Math.PI * 2;

function vozGrabada(ctx, de, duracion) {
  const [min, seg] = duracion.split(':').map(Number);
  const hz = 16000, buffer = ctx.createBuffer(1, (min * 60 + seg) * hz, hz);
  const muestras = buffer.getChannelData(0);
  if (de === 'olivia' && seg === 4) {
    let ruido = 137, grave = 0;
    for (let i = 0; i < muestras.length; i++) {
      const t = i / hz;
      ruido = (Math.imul(ruido, 1664525) + 1013904223) >>> 0;
      grave += (ruido / 2147483648 - 1 - grave) * .17;
      const tos = Math.exp(-((t - .65) ** 2) / .015) + .46 * Math.exp(-((t - .86) ** 2) / .008);
      const golpe = Math.max(0, t - 2.02);
      muestras[i] = grave * tos * .44 + Math.sin(DOS * 1480 * golpe) * Math.exp(-27 * golpe) * .13;
    }
  } else if (de === 'taylor' && seg === 2) {
    // «Hola»: dos vocales y el paso por la L, con una caída de tono al final.
    const vocal = (frecuencia, formantes) => formantes.reduce((total, [centro, ancho, volumen]) =>
      total + volumen * Math.exp(-(((frecuencia - centro) / ancho) ** 2)), 0);
    const armonicos = Array.from({ length: 14 }, (_, i) => {
      const f = 245 * (i + 1);
      return [vocal(f, [[430, 155, 1], [850, 230, .66], [2570, 400, .22]]),
        vocal(f, [[800, 265, 1], [1450, 310, .58], [2700, 440, .18]])];
    });
    let fase = 0;
    for (let i = .22 * hz; i < 1.01 * hz; i++) {
      const t = i / hz - .22, a = Math.min(1, Math.max(0, (t - .31) / .14));
      const l = Math.exp(-((t - .36) ** 2) / .002);
      fase += DOS * (245 + 16 * Math.sin(t * 5) - 70 * t * t) / hz;
      let muestra = 0;
      for (let j = 0; j < armonicos.length; j++) {
        const [o, abierta] = armonicos[j];
        muestra += (o + (abierta - o) * a) * Math.sin(fase * (j + 1)) / (1 + j * .36 + l * j);
      }
      muestras[i] = muestra * Math.min(1, t * 37, (.79 - t) * 12) * (1 - .75 * l) * .19;
    }
  }
  return buffer;
}

/**
 * Muestra los mensajes de a uno y termina cuando tocan el botón del final.
 * Los mensajes vienen de guion.js. En un chat privado, entre empieza por quien tiene el celu.
 */
export function chatear(mensajes, { titulo, boton = 'Seguir', foto = null, rapido = false, entre, alLlegar = () => {}, alElegir = () => {} }) {
  const lista = $('mensajes'), pie = $('pie-chat'), chat = $('chat');
  const privado = Boolean(entre?.length), propioDe = privado ? entre[0] : 'ustedes';
  chat.classList.toggle('privado', privado);
  lista.replaceChildren();
  lista.setAttribute('role', 'log');
  lista.setAttribute('aria-label', privado ? 'Mensajes del chat privado' : 'Mensajes del grupo');
  pie.replaceChildren();
  $('titulo-chat').textContent = titulo;
  const cabecera = chat.querySelector('header'), detalle = cabecera.querySelector('small');
  detalle.textContent = privado ? 'Chat privado' : [...Object.values(NOMBRES), 'ustedes'].join(', ');
  const grupo = cabecera.querySelector('.grupo-chat') ?? crear('span', 'grupo-chat');
  grupo.replaceChildren(...(privado ? entre : Object.keys(NOMBRES)).map(retrato));
  if (!grupo.parentNode) cabecera.prepend(grupo);
  let apuro = false, despertar = null, cortar = false, ultimo = null;
  let contexto, audioActual, cambioAudio = 0;

  const pausa = (s) => new Promise((ok) => {
    if (cortar) { ok(); return; }
    const r = setTimeout(listo, s * (rapido ? 80 : 1000));
    function listo() { clearTimeout(r); despertar = null; ok(); }
    despertar = listo;
    if (apuro) { apuro = false; listo(); }
  });
  const bajar = () => { lista.scrollTop = lista.scrollHeight; };
  const agregar = (nodo) => {
    const alPie = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 42;
    lista.append(nodo);
    if (alPie) bajar();
  };
  const tocar = (ev) => {
    if (ev.target.closest('button')) return;
    if (despertar) despertar(); else apuro = true;
  };
  chat.addEventListener('click', tocar);

  function globito(de, contenido, clase = '') {
    const propio = de === propioDe, inicia = ultimo !== de && !propio;
    const fila = crear('div', `fila-msj ${de}${inicia ? ' inicia' : ''}${propio ? ' propio' : ''}`);
    const d = crear('div', `msj ${clase}`);
    if (inicia) {
      fila.append(retrato(de));
      d.append(crear('b', '', NOMBRES[de]));
    }
    d.append(contenido);
    if (propio) {
      const visto = crear('span', 'visto-chat', '✓✓');
      visto.setAttribute('aria-label', 'Enviado');
      d.append(visto);
    }
    ultimo = de;
    fila.append(d);
    agregar(fila);
    return fila;
  }

  const terminarAudio = () => {
    cambioAudio++;
    if (!audioActual) return;
    const { fuente, control, forma, de } = audioActual;
    audioActual = null;
    fuente.onended = null;
    fuente.stop();
    fuente.disconnect();
    control.setAttribute('aria-label', `Reproducir audio de ${NOMBRES[de]}`);
    control.setAttribute('aria-pressed', 'false');
    forma.classList.remove('sonando');
  };

  function audio(de, duracion, nota) {
    const a = crear('div', 'audio'), forma = crear('span', 'onda');
    const control = crear('button', 'boton-audio');
    const etiqueta = `audio de ${NOMBRES[de]}`;
    const silencio = de === 'taylor' && duracion === '0:09';
    control.type = 'button';
    control.setAttribute('aria-label', `Reproducir ${etiqueta}`);
    control.setAttribute('aria-pressed', 'false');
    forma.setAttribute('aria-hidden', 'true');
    (silencio ? SILENCIO : ONDA).forEach((alto) => {
      const barra = crear('i', '');
      barra.style.height = `${alto}px`;
      forma.append(barra);
    });
    a.append(control, forma, crear('span', 'dura', duracion));
    const bloque = crear('div', 'audio-chat');
    bloque.append(a);
    if (nota) bloque.append(crear('em', '', nota));
    control.onclick = async () => {
      const apagar = audioActual?.control === control;
      terminarAudio();
      if (apagar) return;
      const cambio = cambioAudio;
      try {
        const AudioContexto = window.AudioContext || window.webkitAudioContext;
        contexto ??= new AudioContexto();
        await contexto.resume();
        if (cambio !== cambioAudio) return;
        const fuente = contexto.createBufferSource();
        fuente.buffer = vozGrabada(contexto, de, duracion);
        fuente.connect(contexto.destination);
        fuente.start();
        audioActual = { fuente, control, forma, de };
        control.setAttribute('aria-label', `Detener ${etiqueta}`);
        control.setAttribute('aria-pressed', 'true');
        forma.style.setProperty('--dura', `${fuente.buffer.duration}s`);
        forma.classList.add('sonando');
        fuente.onended = () => { if (audioActual?.fuente === fuente) terminarAudio(); };
      } catch {
        if (cambio === cambioAudio) terminarAudio();
      }
    };
    return bloque;
  }

  async function uno([tipo, ...x]) {
    if (tipo === 'sistema') {
      const nuevo = /cambió el nombre del grupo a «(.+)»/.exec(x[0]);
      if (nuevo && !privado) $('titulo-chat').textContent = nuevo[1];
      ultimo = null;
      agregar(crear('div', 'aviso', x[0]));
      alLlegar(tipo);
      await pausa(.9);
      return;
    }
    if (tipo === 'diario') {
      ultimo = null;
      const d = crear('article', 'diario');
      const sello = crear('div', 'sello-diario');
      sello.append(crear('b', '', 'El Pandereta'), crear('small', '', 'Espectáculos'));
      d.append(sello, crear('strong', '', x[0]), crear('p', '', x[1]));
      agregar(d);
      alLlegar(tipo);
      await pausa(2);
      return;
    }
    if (tipo === 'ustedes') {
      if (cortar) { globito('ustedes', x[0]); return; }
      await new Promise((ok) => {
        let autoelegir;
        pie.replaceChildren(...x.map((texto) => {
          const b = crear('button', 'respuesta', texto);
          b.onclick = () => {
            clearTimeout(autoelegir);
            pie.replaceChildren();
            globito('ustedes', texto);
            bajar();
            alElegir();
            ok();
          };
          return b;
        }));
        bajar();
        if (rapido) autoelegir = setTimeout(() => pie.querySelector('.respuesta')?.click(), 300);
      });
      await pausa(.5);
      return;
    }
    const de = tipo === 'audio' || tipo === 'foto' ? x[0] : tipo;
    if (tipo === 'foto' && !foto) return;
    if (!cortar) {
      const puntos = crear('span', 'puntitos');
      puntos.setAttribute('aria-hidden', 'true');
      puntos.append(...Array.from({ length: 3 }, () => crear('i', '')));
      if (tipo === 'audio') puntos.prepend(crear('span', 'grabando', 'Grabando'));
      const previo = ultimo;
      const escribe = globito(de, puntos, 'escribe');
      escribe.setAttribute('aria-hidden', 'true');
      await pausa(tipo === 'audio' ? 1.3 : Math.min(1.5, .45 + (x[0]?.length ?? 0) * .014));
      escribe.remove();
      ultimo = previo;
    }
    if (tipo === 'foto') {
      const marco = crear('div', 'foto');
      marco.append(foto);
      globito(de, marco);
    } else if (tipo === 'audio') globito(de, audio(de, x[1], x[2]));
    else globito(de, x[0]);
    alLlegar(de);
    await pausa(Math.min(2.2, .55 + (x[0]?.length ?? 0) * .02));
  }

  return (async () => {
    const saltear = crear('button', 'suave', 'Saltear');
    saltear.onclick = () => { cortar = true; despertar?.(); pie.querySelector('.respuesta')?.click(); };
    $('saltear-chat').replaceChildren(saltear);
    for (const m of mensajes) await uno(m);
    $('saltear-chat').replaceChildren();
    chat.removeEventListener('click', tocar);
    await new Promise((ok) => {
      const b = crear('button', 'seguir-chat', boton);
      b.onclick = () => {
        terminarAudio();
        if (contexto) void contexto.close().catch(() => {});
        pie.replaceChildren();
        ok();
      };
      pie.replaceChildren(b);
      bajar();
    });
  })();
}
