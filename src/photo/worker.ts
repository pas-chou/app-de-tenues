/** Détourage, à part de l'écran pour ne rien figer. */
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import modelUrl from '../assets/u2netp.onnx?url';
import { finish, type Gray } from './mask';

const N = 320;
ort.env.wasm.numThreads = 1; // GitHub Pages ne permet pas plusieurs fils
ort.env.wasm.wasmPaths = { wasm: new URL(wasmUrl, self.location.href).href };

let session: Promise<ort.InferenceSession> | null = null;
function open(): Promise<ort.InferenceSession> {
  session ??= fetch(new URL(modelUrl, self.location.href)).then(async (r) => {
    if (!r.ok) throw new Error('Modèle introuvable');
    return ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  }).catch((e: unknown) => { session = null; throw e; });
  return session;
}
/** Préparation attendue par U²-Net : canaux séparés, moyenne et écart types d'ImageNet. */
async function run(rgba: Uint8ClampedArray): Promise<Gray> {
  const s = await open(), n = N * N, x = new Float32Array(3 * n);
  let max = 1; for (let i = 0; i < rgba.length; i++) if (i % 4 !== 3 && rgba[i]! > max) max = rgba[i]!;
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let p = 0; p < n; p++) for (let c = 0; c < 3; c++) x[c * n + p] = (rgba[p * 4 + c]! / max - mean[c]!) / std[c]!;
  const out = await s.run({ [s.inputNames[0]!]: new ort.Tensor('float32', x, [1, 3, N, N]) });
  return Float32Array.from(out[s.outputNames[0]!]!.data as Float32Array);
}

export interface Job { id: number; small: Uint8ClampedArray; work: Uint8ClampedArray; w: number; h: number; noModel?: boolean }
export interface Done { id: number; mask: Uint8Array; method: 'modele' | 'fond'; modelError: string | null; ms: number }
self.onmessage = async (e: MessageEvent<Job>) => {
  const { id, small, work, w, h, noModel } = e.data, t = performance.now();
  let raw: Gray | null = null, modelError: string | null = null;
  if (!noModel) try { raw = await run(small); } catch (err) { modelError = String(err); }
  const r = finish(raw, N, work, w, h), mask = Uint8Array.from(r.mask, (v) => Math.round(v * 255));
  const done: Done = { id, mask, method: r.method, modelError, ms: Math.round(performance.now() - t) };
  postMessage(done, { transfer: [mask.buffer] });
};
