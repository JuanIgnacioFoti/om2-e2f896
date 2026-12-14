// Baja y descifra las canciones. La clave viene en el link (…/#clave) y queda guardada en el aparato.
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

/** Los datos de una canción, listos para decodeAudioData. */
export function bajarCancion(nombre) {
  const x = indice?.find((i) => i.archivo === nombre);
  if (!x) throw new Error(`No está la canción ${nombre}`);
  return abrir(x.en);
}
