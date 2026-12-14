// Corre en segundo plano: recibe imágenes de la cámara y devuelve los puntos del cuerpo.
// Con dos jugadores llegan dos pedazos de la imagen y cada uno tiene su propio detector (ver ventanas.js).
import { PoseLandmarker } from './lib/vision_bundle.js';

// MediaPipe lo usa para cargar su parte en un worker de tipo módulo. Después de cada detector borra ModuleFactory, y un módulo corre una sola vez.
self.import = async (u) => { self.ModuleFactory = (await import(u)).default ?? self.ModuleFactory; };
let detectores = [], poses = 1;

self.onmessage = async ({ data }) => {
  if (data.modelo) {
    const base = new URL('./lib/wasm/', import.meta.url).href;
    for (const delegate of ['GPU', 'CPU']) {
      try {
        const crear = (numPoses) => PoseLandmarker.createFromOptions(
          { wasmLoaderPath: base + 'vision_wasm_module_internal.js', wasmBinaryPath: base + 'vision_wasm_module_internal.wasm' },
          {
            baseOptions: { modelAssetPath: new URL(`./modelos/pose_${data.modelo}.task`, import.meta.url).href, delegate },
            runningMode: 'VIDEO', numPoses, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5,
          });
        detectores = [await crear(1)];
        // Si el aparato no se banca dos, sigue con uno solo que mira la imagen entera.
        if (data.dobles) try { detectores.push(await crear(1)); } catch (e) { self.postMessage({ nota: String(e?.message || e) }); }
        if (detectores.length < 2) { await detectores[0].setOptions({ numPoses: 2 }); poses = 2; }
        // La primera vez tarda varios segundos en prepararse: mejor ahora, con una foto de los muñecos, que en pleno show.
        const foto = await createImageBitmap(await (await fetch(new URL('./modelos/calentar.jpg', import.meta.url))).blob());
        for (const d of detectores) d.detectForVideo(foto, performance.now());
        foto.close();
        self.postMessage({ listo: delegate, dobles: detectores.length === 2 });
        return;
      } catch (e) {
        if (delegate === 'CPU') self.postMessage({ error: String(e?.message || e) });
      }
    }
    return;
  }
  const dobles = data.imagenes.length === 2, hacenFalta = dobles ? 1 : 2;
  let cuerpos = [], antes = performance.now();
  try {
    if (poses !== hacenFalta) { await detectores[0].setOptions({ numPoses: hacenFalta }); poses = hacenFalta; antes = performance.now(); }
    const vistos = data.imagenes.map((imagen, i) => detectores[i].detectForVideo(imagen, data.t).landmarks);
    cuerpos = dobles ? vistos.map((l) => l[0] ?? null) : vistos[0];
  } catch (e) { self.postMessage({ aviso: String(e?.message || e) }); }
  data.imagenes.forEach((i) => i.close());
  self.postMessage({ cuerpos, demora: performance.now() - antes });
};
