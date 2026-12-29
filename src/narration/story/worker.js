// Runs the storyteller voice away from the page, so reading never makes the
// screen stutter.

import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import helperUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import { phonemize } from 'phonemizer';
import { Speaker } from './speaker.js';

let speaker = null;

async function start(model) {
  ort.env.wasm.wasmPaths = { mjs: new URL(helperUrl, self.location.href).href };
  // Handing over the bytes, not the address, stops the browser from keeping a
  // compiled copy on the device.
  ort.env.wasm.wasmBinary = await (await fetch(wasmUrl, { cache: 'no-store' })).arrayBuffer();
  // Several threads are only allowed when the page is isolated from other sites.
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  const session = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });
  speaker = new Speaker({ ort, session, phonemize });
}

self.onmessage = async ({ data }) => {
  try {
    if (data.model) {
      await start(data.model);
      self.postMessage({ id: data.id });
      return;
    }
    const clips = await speaker.say(data.sentences, data);
    self.postMessage({ id: data.id, clips }, clips.map((clip) => clip.buffer));
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error?.message ?? error) });
  }
};
