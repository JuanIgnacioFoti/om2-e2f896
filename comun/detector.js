// Corre en segundo plano: recibe imágenes de la cámara y devuelve los puntos del cuerpo.
import { PoseLandmarker } from './lib/vision_bundle.js';

self.import = (u) => import(u);       // MediaPipe lo usa para cargar su parte en un worker de tipo módulo
let detector = null;

self.onmessage = async ({ data }) => {
  if (data.modelo) {
    const base = new URL('./lib/wasm/', import.meta.url).href;
    for (const delegate of ['GPU', 'CPU']) {
      try {
        detector = await PoseLandmarker.createFromOptions(
          { wasmLoaderPath: base + 'vision_wasm_module_internal.js', wasmBinaryPath: base + 'vision_wasm_module_internal.wasm' },
          {
            baseOptions: { modelAssetPath: new URL(`./modelos/pose_${data.modelo}.task`, import.meta.url).href, delegate },
            runningMode: 'VIDEO', numPoses: 2, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5,
          });
        // La primera vez tarda varios segundos en prepararse: mejor ahora, con una foto de los muñecos, que en pleno show.
        const foto = await createImageBitmap(await (await fetch(new URL('./modelos/calentar.jpg', import.meta.url))).blob());
        detector.detectForVideo(foto, performance.now());
        foto.close();
        self.postMessage({ listo: delegate });
        return;
      } catch (e) {
        if (delegate === 'CPU') self.postMessage({ error: String(e?.message || e) });
      }
    }
    return;
  }
  const antes = performance.now();
  let cuerpos = [];
  try { cuerpos = detector.detectForVideo(data.imagen, data.t).landmarks; } catch (e) { self.postMessage({ aviso: String(e?.message || e) }); }
  data.imagen.close();
  self.postMessage({ cuerpos, demora: performance.now() - antes });
};
