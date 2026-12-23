// Que no se apague la pantalla mientras juegan: en el show nadie toca el celu.
// Safari solo lo acepta justo después de un toque, y lo suelta al salir de la página: por eso se pide en cada toque, hasta tenerlo.

const OCIO = 5 * 60 * 1000;                      // en los menús, después de este rato sin tocar nada, se puede apagar

/** ocupado(): si hay un show en marcha. Devuelve estado(): 'sí' si la pantalla queda prendida, o por qué no. */
export function mantenerDespierto(ocupado, { doc = document, nav = navigator, ahora = () => Date.now(), cada = setInterval } = {}) {
  let bloqueo = null, pidiendo = false, motivo = nav.wakeLock ? 'todavía no' : 'este navegador no puede', toque = ahora();
  const pedir = async () => {
    if (bloqueo || pidiendo || !nav.wakeLock || doc.hidden) return;
    pidiendo = true;
    try {
      const b = bloqueo = await nav.wakeLock.request('screen');
      b.addEventListener('release', () => { if (bloqueo === b) { bloqueo = null; motivo = 'la soltó el celu'; } });
    } catch (e) { motivo = e.name; } finally { pidiendo = false; }
  };
  for (const e of ['touchend', 'pointerup', 'click', 'keydown']) doc.addEventListener(e, () => { toque = ahora(); pedir(); }, { capture: true, passive: true });
  doc.addEventListener('visibilitychange', pedir);
  cada(() => { if (ocupado()) pedir(); else if (bloqueo && ahora() - toque > OCIO) bloqueo.release(); }, 5000);
  return () => (bloqueo ? 'sí' : motivo);
}
