// Baja y descifra las canciones de ellos. La clave viene en el link (…/#clave) y queda guardada en el aparato.
// Las arma herramientas/canciones/preparar.py y las cifra herramientas/empaquetar-canciones.mjs.
import { armarCoreo } from '../comun/coreo.js';
import { acomodarRenglones } from '../comun/renglones.js';

let clave = null, indice = null, base = null;

const bytes = (t) => Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0));

async function abrir(archivo) {
  const r = await fetch(new URL(archivo, base));
  if (!r.ok) throw new Error(`No se pudo bajar ${archivo} (${r.status})`);
  const d = new Uint8Array(await r.arrayBuffer());
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.subarray(0, 12) }, clave, d.subarray(12));
}

/** Devuelve la lista de archivos, o null si el link no trae una clave que sirva. */
export async function abrirCanciones(carpeta, texto = location.hash.slice(1)) {
  base = carpeta;
  const guardada = (() => { try { return localStorage.getItem('clave'); } catch { return null; } })();
  for (const t of [texto, guardada]) {
    if (!t) continue;
    try {
      clave = await crypto.subtle.importKey('raw', bytes(t), 'AES-GCM', false, ['decrypt']);
      indice = JSON.parse(new TextDecoder().decode(await abrir('indice.bin')));
    } catch { continue; }
    try { localStorage.setItem('clave', t); } catch { /* modo privado: alcanza con el link */ }
    return indice.map((x) => x.archivo);
  }
  return null;
}

/**
 * Las canciones para el menú: { id, titulo, de, grupo, dura, archivo }. Lo demás (letra, notas, coreo) se baja al elegirla, con
 * completarCancion. Si el link no trae la clave, o no hay internet, una lista vacía.
 */
export async function listaDeCanciones(carpeta) {
  try {
    if (!await abrirCanciones(carpeta)) return [];
    const jsons = indice.filter((x) => x.archivo.endsWith('.json'));
    const lista = await Promise.all(jsons.map((x) => (x.datos ? { ...x.datos, archivo: x.archivo } : completarCancion({ archivo: x.archivo }))));
    return lista.sort((a, b) => a.titulo.localeCompare(b.titulo));
  } catch (e) { console.warn('Sin las canciones:', e); return []; }
}

/** Le suma a una canción del menú todo lo que hace falta para tocarla. Las de Navidad ya vienen completas. */
export async function completarCancion(c) {
  if (c.notas) return c;
  const d = JSON.parse(new TextDecoder().decode(await bajarCancion(c.archivo)));
  acomodarRenglones(d);
  d.pasos = armarCoreo(d);
  d.renglones.forEach((r, i) => { for (let k = r.desde; k < r.hasta; k++) d.notas[k].renglon = i; });   // al cerrar cada uno, el juego dice cómo salió
  return Object.assign(c, d);
}

/** Los datos de una canción, listos para decodeAudioData. */
export function bajarCancion(nombre) {
  const x = indice?.find((i) => i.archivo === nombre);
  if (!x) throw new Error(`No está la canción ${nombre}`);
  return abrir(x.en);
}
